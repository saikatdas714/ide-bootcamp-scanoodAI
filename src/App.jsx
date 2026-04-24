import { useEffect, useMemo, useState } from 'react'
import './index.css'
import Splash from './screens/Splash'
import Onboarding from './screens/Onboarding'
import Dashboard from './screens/Dashboard'
import Diary from './screens/Diary'
import ScanScreen from './screens/ScanScreen'
import Progress from './screens/Progress'
import Profile from './screens/Profile'
import BottomNav from './components/BottomNav'
import { supabase, APP_STATE_TABLE, APP_STATE_ROW_ID } from './lib/supabaseClient'
import { syncStateToSupabase } from './lib/supabase-sync'

// ── TDEE helpers ──────────────────────────────────────────────────────────────
const ACTIVITY_MULTIPLIERS = {
  sedentary:  1.2,
  light:      1.375,
  moderate:   1.55,
  active:     1.725,
  very:       1.9,
}

const GOAL_MODIFIERS = { lose: -300, maintain: 0, gain: 300 }

function calculateGoals(data) {
  const weightKg = Number(data.weight) || 70
  const heightCm = Number(data.height) || 175
  const age      = Number(data.age)    || 25
  const gender   = data.gender === 'female' ? 'female' : 'male'
  const activity = data.activity || 'moderate'
  const goal     = data.goal     || 'maintain'

  // Mifflin-St Jeor BMR
  const bmr =
    gender === 'male'
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161

  const multiplier = ACTIVITY_MULTIPLIERS[activity] ?? 1.55
  const modifier   = GOAL_MODIFIERS[goal] ?? 0

  const calorieGoal = Math.round(bmr * multiplier + modifier)
  const proteinGoal = Math.round(weightKg * (goal === 'gain' ? 2.2 : 1.8))
  const carbsGoal   = Math.round((calorieGoal * 0.45) / 4)
  const fatGoal     = Math.round((calorieGoal * 0.25) / 9)

  return { calorieGoal, proteinGoal, carbsGoal, fatGoal }
}

// ── Streak helper ─────────────────────────────────────────────────────────────
function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function calcStreak(foodLogs) {
  if (!foodLogs || foodLogs.length === 0) return 0

  // Build a Set of unique day-keys that have at least 1 log
  const days = new Set()
  foodLogs.forEach((log) => {
    let d = null
    if (log?.createdAt) d = new Date(log.createdAt)
    else if (Number.isFinite(log?.id)) d = new Date(Number(log.id))
    if (d && !Number.isNaN(d.getTime())) days.add(dateKey(d))
  })

  const today     = new Date()
  const todayKey  = dateKey(today)
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const yestKey   = dateKey(yesterday)

  // If most recent logged day is neither today nor yesterday → streak = 0
  const sortedDays = [...days].sort().reverse()
  if (sortedDays[0] !== todayKey && sortedDays[0] !== yestKey) return 0

  // Walk backwards counting consecutive days
  let streak  = 0
  const check = new Date(sortedDays[0] === todayKey ? today : yesterday)
  check.setHours(0, 0, 0, 0)

  while (days.has(dateKey(check))) {
    streak++
    check.setDate(check.getDate() - 1)
  }
  return streak
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const STORAGE_KEY = 'scanood-app-state-v1'

  const [hasHydrated,     setHasHydrated]     = useState(false)
  const [currentScreen,   setCurrentScreen]   = useState('splash')
  const [activeTab,       setActiveTab]       = useState('home')
  const [userProfile,     setUserProfile]     = useState(null)
  const [foodLogs,        setFoodLogs]        = useState([])
  const [waterGlasses,    setWaterGlasses]    = useState(0)
  const [weightLog,       setWeightLog]       = useState([])
  const [isPremium,       setIsPremium]       = useState(false)
  const [monthlySnapshots,setMonthlySnapshots]= useState([])
  const [burnedCalories,  setBurnedCalories]  = useState(0)

  // Toast state for error feedback
  const [toast, setToast] = useState(null)

  const defaultProfile = {
    name: 'User',
    calorieGoal: 1900,
    proteinGoal: 140,
    carbsGoal: 220,
    fatGoal: 65,
    streak: 0,
    weight: 0,
    targetWeight: 68,
    height: 175,
    heightUnit: 'cm',
    age: 26,
    gender: 'male',
    activity: 'moderate',
    goal: 'lose',
    diet: 'none',
  }

  const showToast = (msg, type = 'error') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  // ── Hydrate ────────────────────────────────────────────────────────────────
  const applySavedState = (saved) => {
    if (!saved) return false
    if (saved.userProfile) setUserProfile(saved.userProfile)
    if (Array.isArray(saved.foodLogs)) setFoodLogs(saved.foodLogs)
    const rawWater = saved.waterGlasses ?? saved.water_glasses ?? saved.water ?? 0
    const parsedWater = Number(rawWater)
    if (Number.isFinite(parsedWater)) {
      setWaterGlasses(Math.max(0, Math.min(8, Math.round(parsedWater))))
    }
    if (Array.isArray(saved.weightLog))    setWeightLog(saved.weightLog)
    if (typeof saved.isPremium === 'boolean') setIsPremium(saved.isPremium)
    if (Array.isArray(saved.monthlySnapshots)) setMonthlySnapshots(saved.monthlySnapshots)
    if (Number.isFinite(Number(saved.burnedCalories))) setBurnedCalories(Number(saved.burnedCalories) || 0)
    if (['app', 'onboarding', 'splash'].includes(saved.currentScreen)) setCurrentScreen(saved.currentScreen)
    if (['home', 'diary', 'scan', 'progress', 'profile'].includes(saved.activeTab)) setActiveTab(saved.activeTab)
    return true
  }

  useEffect(() => {
    let isMounted = true
    const hydrate = async () => {
      // 1) Supabase as source of truth
      if (supabase) {
        const { data, error } = await supabase
          .from(APP_STATE_TABLE)
          .select('*')
          .eq('id', APP_STATE_ROW_ID)
          .single()
        if (!error && data && isMounted) {
          const remoteState =
            typeof data.state === 'object' && data.state !== null ? data.state : data
          applySavedState(remoteState)
          setHasHydrated(true)
          return
        }
      }
      // 2) localStorage fallback
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (raw && isMounted) applySavedState(JSON.parse(raw))
      } catch { /* ignore */ }
      finally { if (isMounted) setHasHydrated(true) }
    }
    hydrate()
    return () => { isMounted = false }
  }, [])

  // ── Streak recalculation on load + when foodLogs change ───────────────────
  useEffect(() => {
    if (!hasHydrated) return
    const streak = calcStreak(foodLogs)
    setUserProfile((prev) => {
      const base = prev || defaultProfile
      if (base.streak === streak) return prev
      return { ...base, streak }
    })
  }, [hasHydrated, foodLogs])

  // ── Persist ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!hasHydrated) return
    const payload = {
      currentScreen, activeTab, userProfile, foodLogs,
      waterGlasses, weightLog, isPremium, monthlySnapshots, burnedCalories,
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)) } catch { /* ignore */ }
    if (!supabase) return

    const timer = setTimeout(async () => {
      const { error } = await syncStateToSupabase(payload)
      if (error) showToast('Sync failed — changes saved locally.')
    }, 500)

    return () => clearTimeout(timer)
  }, [hasHydrated, currentScreen, activeTab, userProfile, foodLogs,
      waterGlasses, weightLog, isPremium, monthlySnapshots, burnedCalories])

  // ── Computed values ────────────────────────────────────────────────────────
  const profile = userProfile || defaultProfile

  const totals = useMemo(() =>
    foodLogs.reduce(
      (acc, log) => ({
        calories: acc.calories + (Number(log.calories) || 0),
        protein:  acc.protein  + (Number(log.protein)  || 0),
        carbs:    acc.carbs    + (Number(log.carbs)    || 0),
        fat:      acc.fat      + (Number(log.fat)      || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    ), [foodLogs])

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleOnboardingComplete = (data) => {
    const goals = calculateGoals(data)
    const nextProfile = {
      ...defaultProfile,
      ...data,
      age:          Number(data.age          ?? defaultProfile.age),
      height:       Number(data.height       ?? defaultProfile.height),
      weight:       Number(data.weight       ?? defaultProfile.weight),
      targetWeight: Number(data.targetWeight ?? defaultProfile.targetWeight),
      ...goals,
    }
    const startWeight = Number(nextProfile.weight) || 0
    setUserProfile(nextProfile)
    if (startWeight > 0) {
      const today = new Date()
      setWeightLog([{
        date:   today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        weight: startWeight,
      }])
    }
    setCurrentScreen('app')
    setActiveTab('home')
  }

  const addFoodLog = (food) => {
    const now = new Date()
    setFoodLogs((prev) => [...prev, { ...food, id: Date.now(), createdAt: now.toISOString() }])
  }

  const updateWaterGlasses = (valueOrUpdater) => {
    setWaterGlasses((prev) => {
      const prevSafe = Math.max(0, Math.min(8, Math.round(Number(prev) || 0)))
      const rawNext  = typeof valueOrUpdater === 'function' ? valueOrUpdater(prevSafe) : valueOrUpdater
      return Math.max(0, Math.min(8, Math.round(Number(rawNext) || 0)))
    })
  }

  const deleteFoodLog = (id) => {
    setFoodLogs((prev) => prev.filter((f) => f.id !== id))
  }

  const updateWeight = (delta) => {
    const currentWeight = Number(profile.weight) || 0
    const nextWeight    = Math.round((currentWeight + delta) * 10) / 10
    if (nextWeight < 30 || nextWeight > 300) return
    const today = new Date()
    setUserProfile((prev) => ({ ...(prev || defaultProfile), weight: nextWeight }))
    setWeightLog((prev) => {
      const nextEntry = {
        date:   today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        weight: nextWeight,
      }
      return [...prev.slice(-29), nextEntry]
    })
  }

  const updateBurnedCalories = (kcal) => {
    setBurnedCalories(Math.max(0, Math.round(kcal)))
  }

  const saveMonthlySnapshot = () => {
    if (!isPremium) return
    const month = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    const snapshot = {
      month,
      weight:   Number(profile.weight) || 0,
      calories: totals.calories,
      protein:  totals.protein,
      carbs:    totals.carbs,
      fat:      totals.fat,
    }
    setMonthlySnapshots((prev) => [...prev.filter((item) => item.month !== month), snapshot])
  }

  const resetAllData = async () => {
    const shouldReset = window.confirm(
      'This will permanently delete all app data, profile data, and progress. Continue?',
    )
    if (!shouldReset) return

    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore localStorage remove errors
    }

    if (supabase) {
      await supabase
        .from(APP_STATE_TABLE)
        .delete()
        .eq('id', APP_STATE_ROW_ID)
    }

    setUserProfile(null)
    setFoodLogs([])
    setWaterGlasses(0)
    setWeightLog([])
    setIsPremium(false)
    setMonthlySnapshots([])
    setActiveTab('home')
    setCurrentScreen('splash')
  }

  // ── Routing ────────────────────────────────────────────────────────────────
  if (currentScreen === 'splash') {
    return (
      <div className="app-shell">
        <Splash
          onGetStarted={() => setCurrentScreen('onboarding')}
          onLogin={() => { setCurrentScreen('app'); setActiveTab('home') }}
        />
      </div>
    )
  }

  if (currentScreen === 'onboarding') {
    return (
      <div className="app-shell">
        <Onboarding onComplete={handleOnboardingComplete} />
      </div>
    )
  }

  if (currentScreen === 'onboarding') {
    return (
      <div className="app-shell">
        <Onboarding onComplete={handleOnboardingComplete} />
      </div>
    )
  }

  const renderScreen = () => {
    switch (activeTab) {
      case 'home':
        return (
          <Dashboard
            profile={profile}
            totals={totals}
            waterGlasses={waterGlasses}
            setWaterGlasses={updateWaterGlasses}
            foodLogs={foodLogs}
            burnedCalories={burnedCalories}
            onUpdateBurned={updateBurnedCalories}
            onNavigate={setActiveTab}
          />
        )
      case 'diary':
        return (
          <Diary
            foodLogs={foodLogs}
            totals={totals}
            profile={profile}
            onAdd={addFoodLog}
            onDelete={deleteFoodLog}
          />
        )
      case 'scan':
        return <ScanScreen onResult={addFoodLog} onBack={() => setActiveTab('home')} />
      case 'progress':
        return (
          <Progress
            profile={profile}
            weightLog={weightLog}
            totals={totals}
            foodLogs={foodLogs}
            isPremium={isPremium}
            monthlySnapshots={monthlySnapshots}
            onSaveMonthlySnapshot={saveMonthlySnapshot}
            onUpdateWeight={updateWeight}
            onUpgrade={() => setIsPremium(true)}
          />
        )
      case 'profile':
        return (
          <Profile
            profile={profile}
            isPremium={isPremium}
            onUpgrade={() => setIsPremium(true)}
            onLogout={() => setCurrentScreen('splash')}
            onResetAllData={resetAllData}
          />
        )
      default:
        return (
          <Dashboard
            profile={profile}
            totals={totals}
            waterGlasses={waterGlasses}
            setWaterGlasses={updateWaterGlasses}
            foodLogs={foodLogs}
            burnedCalories={burnedCalories}
            onUpdateBurned={updateBurnedCalories}
            onNavigate={setActiveTab}
          />
        )
    }
  }

  return (
    <div className="app-shell">
      {renderScreen()}
      <BottomNav active={activeTab} onNavigate={setActiveTab} />

      {/* Global toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 90, left: '50%', transform: 'translateX(-50%)',
          background: toast.type === 'error' ? 'var(--danger)' : 'var(--accent-green)',
          color: '#fff', borderRadius: 'var(--radius-pill)', padding: '10px 20px',
          fontSize: 13, fontWeight: 600, zIndex: 999, whiteSpace: 'nowrap',
          boxShadow: 'var(--shadow-fab)', animation: 'fadeInUp 0.25s ease',
        }}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}
