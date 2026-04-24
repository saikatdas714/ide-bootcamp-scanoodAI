import { useState, useCallback } from 'react'
import { Plus, Trash2, Search, X, Loader } from 'lucide-react'
import { fetchFoodSearch, scaleMacros } from '../lib/usda'

const mealGroups = ['breakfast', 'lunch', 'dinner', 'snack']
const mealEmojis = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍪' }
const mealLabels = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack' }

const emptyForm = { name: '', calories: '', protein: '', carbs: '', fat: '' }

export default function Diary({ foodLogs, totals, profile, onAdd, onDelete }) {
  const [showAdd,   setShowAdd]   = useState(false)
  const [addMeal,   setAddMeal]   = useState('breakfast')
  const [form,      setForm]      = useState(emptyForm)

  // USDA search state
  const [query,        setQuery]        = useState('')
  const [results,      setResults]      = useState([])
  const [searching,    setSearching]    = useState(false)
  const [searchError,  setSearchError]  = useState('')
  const [selectedFood, setSelectedFood] = useState(null) // NutritionPer100g
  const [grams,        setGrams]        = useState('100')

  const safeGoal       = Number(profile?.calorieGoal) || 0
  const remaining      = Math.max(safeGoal - totals.calories, 0)
  const overBy         = Math.max(totals.calories - safeGoal, 0)
  const progressPercent = safeGoal > 0 ? Math.min((totals.calories / safeGoal) * 100, 100) : 0

  const totalsByMeal = mealGroups.reduce((acc, meal) => {
    const entries = foodLogs.filter((f) => f.meal === meal)
    acc[meal] = {
      count:    entries.length,
      calories: entries.reduce((s, f) => s + f.calories, 0),
    }
    return acc
  }, {})

  // ── USDA search ─────────────────────────────────────────────────────────────
  const handleSearch = useCallback(async () => {
    if (!query.trim()) return
    setSearching(true)
    setSearchError('')
    setResults([])
    setSelectedFood(null)
    try {
      const foods = await fetchFoodSearch(query, 10)
      if (foods.length === 0) setSearchError('No results found. Enter details manually.')
      else setResults(foods)
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Search failed.')
    } finally {
      setSearching(false)
    }
  }, [query])

  const handleSelectFood = (food) => {
    setSelectedFood(food)
    setResults([])
    setQuery(food.name)
    applyFoodToForm(food, Number(grams) || 100)
  }

  const applyFoodToForm = (food, g) => {
    const scaled = scaleMacros(food, g)
    setForm({
      name:     food.name,
      calories: String(scaled.calories),
      protein:  String(scaled.protein),
      carbs:    String(scaled.carbs),
      fat:      String(scaled.fat),
    })
  }

  const handleGramsChange = (e) => {
    const g = e.target.value
    setGrams(g)
    if (selectedFood && Number(g) > 0) applyFoodToForm(selectedFood, Number(g))
  }

  const handleAdd = () => {
    if (!form.name || !form.calories) return
    onAdd({
      name:     form.name,
      emoji:    '🍽️',
      meal:     addMeal,
      time:     new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      calories: Number(form.calories),
      protein:  Number(form.protein) || 0,
      carbs:    Number(form.carbs)   || 0,
      fat:      Number(form.fat)     || 0,
    })
    closeModal()
  }

  const closeModal = () => {
    setShowAdd(false)
    setForm(emptyForm)
    setQuery('')
    setResults([])
    setSearchError('')
    setSelectedFood(null)
    setGrams('100')
  }

  return (
    <div className="screen" style={{ paddingTop: 16, paddingLeft: 16, paddingRight: 16 }}>
      {/* Header */}
      <div className="fade-in-up" style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 2, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Today&apos;s Intake</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>Food Diary</h1>
          <div style={{ textAlign: 'right' }}>
             <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
              {totals.calories.toLocaleString()}
            </span>
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-faint)' }}>
              {' '} / {safeGoal.toLocaleString()} kcal
            </span>
          </div>
        </div>
      </div>

      {/* Calorie progress */}
      <div className="card fade-in-up stagger-1" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 }}>
          <div>
            <p className="section-title" style={{ margin: 0, fontSize: 15, color: 'var(--text-muted)' }}>Remaining</p>
            <p style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1, marginTop: 4 }}>
              {overBy > 0 ? overBy : remaining} <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-muted)' }}>{overBy > 0 ? 'over' : 'kcal'}</span>
            </p>
          </div>
        </div>
        
        <div className="progress-track" style={{ height: 12, marginBottom: 20, background: 'var(--bg-elevated)', borderRadius: 100 }}>
          <div className="progress-fill" style={{
            width: `${progressPercent}%`,
            background: 'var(--text-primary)',
            borderRadius: 100,
            boxShadow: 'none'
          }} />
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          {[
            { val: totals.protein, unit: 'g', label: 'Protein', color: 'var(--text-primary)' },
            { val: totals.carbs,   unit: 'g', label: 'Carbs',   color: 'var(--text-primary)' },
            { val: totals.fat,     unit: 'g', label: 'Fat',     color: 'var(--text-primary)' },
            { val: foodLogs.length,unit: '',  label: 'Entries', color: 'var(--text-primary)' },
          ].map(({ val, unit, label, color }) => (
            <div key={label} style={{ 
              background: 'var(--bg-primary)', 
              borderRadius: 'var(--radius-lg)', 
              padding: '12px 8px', 
              textAlign: 'center',
              border: '1px solid var(--bg-border)'
            }}>
              <p style={{ fontSize: 16, fontWeight: 800, color: color }}>{val}<span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginLeft: 2 }}>{unit}</span></p>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Meal tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 24, overflowX: 'auto', paddingBottom: 8, scrollbarWidth: 'none' }}>
        {mealGroups.map((meal) => {
          const mealTotal = totalsByMeal[meal]
          const active = addMeal === meal
          return (
            <button
              key={meal}
              onClick={() => { setAddMeal(meal); setShowAdd(true) }}
              style={{
                background: active ? 'var(--text-primary)' : 'var(--bg-card)',
                border: `1px solid ${active ? 'var(--text-primary)' : 'var(--bg-border)'}`,
                borderRadius: 'var(--radius-xl)', 
                padding: '14px 18px',
                cursor: 'pointer', whiteSpace: 'nowrap',
                display: 'flex', alignItems: 'center', gap: 12,
                boxShadow: active ? '0 8px 16px rgba(0,0,0,0.1)' : 'var(--shadow-card)',
                minWidth: 140,
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ 
                background: active ? 'rgba(255,255,255,0.15)' : 'var(--bg-elevated)', 
                width: 36, height: 36, borderRadius: '50%', 
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18 
              }}>
                {mealEmojis[meal]}
              </div>
              <div style={{ textAlign: 'left' }}>
                <p style={{ fontSize: 14, fontWeight: 700, color: active ? 'var(--text-inverse)' : 'var(--text-primary)' }}>{mealLabels[meal]}</p>
                <p style={{ fontSize: 12, fontWeight: 500, color: active ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)', marginTop: 2 }}>
                  {mealTotal.calories > 0 ? `${mealTotal.calories} kcal` : 'Add food'}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Log entries */}
      {foodLogs.length === 0 ? (
        <div className="card fade-in-up stagger-2" style={{ textAlign: 'center', padding: '40px 20px', borderStyle: 'dashed', background: 'transparent', boxShadow: 'none', border: '2px dashed var(--bg-border)' }}>
          <div style={{ width: 64, height: 64, background: 'var(--bg-card)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 32, boxShadow: 'var(--shadow-card)' }}>
            🍽️
          </div>
          <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>Your diary is empty</p>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.5 }}>
            Log your first meal to start tracking your macros for today.
          </p>
          <button className="btn-primary" onClick={() => setShowAdd(true)} style={{ maxWidth: 200, margin: '0 auto', padding: '14px 20px', fontSize: 15 }}>
            + Add First Meal
          </button>
        </div>
      ) : (
        mealGroups.map((meal, mealIdx) => {
          const entries = foodLogs.filter((f) => f.meal === meal)
          if (entries.length === 0) return null
          return (
            <div key={meal} className={`fade-in-up stagger-${Math.min(mealIdx + 2, 5)}`} style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid var(--bg-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 20 }}>{mealEmojis[meal]}</span>
                  <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
                    {mealLabels[meal]}
                  </p>
                </div>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>
                  {totalsByMeal[meal].calories} <span style={{ fontSize: 11, fontWeight: 500 }}>kcal</span>
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {entries.map((entry) => (
                  <div key={entry.id} style={{
                    background: 'var(--bg-card)', padding: '16px', borderRadius: 'var(--radius-xl)',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
                    boxShadow: '0 2px 10px rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.02)'
                  }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {entry.name}
                        </p>
                        {entry.source === 'usda' && (
                          <span style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 10, fontWeight: 800, padding: '2px 6px', borderRadius: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>USDA</span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>{entry.time}</p>
                        <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--bg-border)' }} />
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
                          P <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{entry.protein}g</span> · 
                          C <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{entry.carbs}g</span> · 
                          F <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{entry.fat}g</span>
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <p style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>{entry.calories}</p>
                      <button
                        onClick={() => onDelete(entry.id)}
                        style={{
                          width: 36, height: 36, borderRadius: '50%', border: 'none',
                          background: 'var(--bg-elevated)', color: 'var(--text-primary)',
                          display: 'grid', placeItems: 'center', cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })
      )}

      {/* FAB */}
      <button
        id="diary-add-fab"
        onClick={() => setShowAdd(true)}
        style={{
          position: 'fixed', bottom: 104,
          right: 'max(16px, calc((100vw - 430px) / 2 + 16px))',
          width: 58, height: 58, borderRadius: '50%',
          background: 'var(--text-primary)', border: 'none',
          cursor: 'pointer', boxShadow: 'var(--shadow-fab)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--text-inverse)', zIndex: 90,
        }}
        aria-label="Add food entry"
      >
        <Plus size={24} />
      </button>

      {/* Add modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="bottom-sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '85vh', overflowY: 'auto' }}>
            <div className="sheet-handle" />
            <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Add Food
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 18 }}>
              {mealEmojis[addMeal]} Logging for {mealLabels[addMeal]}
            </p>

            {/* Meal selector */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20, overflowX: 'auto', paddingBottom: 4, scrollbarWidth: 'none' }}>
              {mealGroups.map((m) => (
                <button
                  key={m}
                  onClick={() => setAddMeal(m)}
                  style={{
                    padding: '10px 16px', borderRadius: 'var(--radius-pill)',
                    fontSize: 13, fontWeight: 700,
                    background: addMeal === m ? 'var(--text-primary)' : 'var(--bg-elevated)',
                    border: '1px solid transparent',
                    color: addMeal === m ? 'var(--text-inverse)' : 'var(--text-muted)',
                    cursor: 'pointer', fontFamily: 'var(--font-body)', whiteSpace: 'nowrap',
                    transition: 'all 0.2s'
                  }}
                >
                  {mealEmojis[m]} {mealLabels[m]}
                </button>
              ))}
            </div>

            {/* USDA search */}
            <div style={{ position: 'relative', marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    id="usda-search-input"
                    className="input"
                    placeholder="Search USDA database…"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setSelectedFood(null) }}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    style={{ paddingLeft: 42, background: 'var(--bg-primary)', border: '1px solid var(--bg-border)' }}
                  />
                  {query && (
                    <button
                      onClick={() => { setQuery(''); setResults([]); setSearchError(''); setSelectedFood(null) }}
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'var(--bg-border)', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
                <button
                  onClick={handleSearch}
                  disabled={searching || !query.trim()}
                  style={{
                    padding: '0 20px', borderRadius: 'var(--radius-lg)',
                    background: 'var(--text-primary)', border: 'none',
                    color: 'var(--text-inverse)', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    opacity: searching || !query.trim() ? 0.5 : 1,
                    fontWeight: 600, fontSize: 14
                  }}
                >
                  {searching ? <Loader size={18} className="spin" /> : 'Search'}
                </button>
              </div>

              {/* Results dropdown */}
              {results.length > 0 && (
                <div style={{
                  position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, zIndex: 100,
                  background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)',
                  boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                  maxHeight: 280, overflowY: 'auto',
                  border: '1px solid var(--bg-border)',
                  padding: 8
                }}>
                  {results.map((food) => (
                    <button
                      key={food.fdcId}
                      onClick={() => handleSelectFood(food)}
                      style={{
                        width: '100%', padding: '12px 16px', background: 'transparent',
                        border: 'none', cursor: 'pointer', textAlign: 'left',
                        borderRadius: 'var(--radius-md)', fontFamily: 'var(--font-body)',
                        transition: 'background 0.2s', display: 'flex', flexDirection: 'column', gap: 4
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = 'var(--bg-elevated)'}
                      onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                        {food.name.length > 55 ? food.name.slice(0, 55) + '…' : food.name}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-primary)' }}>{food.calories} kcal</span>
                        <span style={{ color: 'var(--bg-border)' }}>|</span>
                        <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)' }}>P: {food.protein}g · C: {food.carbs}g · F: {food.fat}g (per 100g)</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {searchError && (
              <p style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 12, padding: '8px 12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', fontWeight: 500 }}>{searchError}</p>
            )}

            {/* Gram scaler */}
            {selectedFood && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, background: 'var(--bg-primary)', border: '1px solid var(--text-primary)', borderRadius: 'var(--radius-lg)', padding: '12px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--text-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✓</div>
                  <span style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 700 }}>USDA Verified</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    id="gram-input"
                    className="input"
                    type="number"
                    value={grams}
                    onChange={handleGramsChange}
                    style={{ width: 80, padding: '8px 12px', marginBottom: 0, textAlign: 'center', fontWeight: 700 }}
                  />
                  <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>grams</span>
                </div>
              </div>
            )}

            {/* Manual form */}
            <div style={{ background: 'var(--bg-elevated)', padding: 16, borderRadius: 'var(--radius-xl)', marginBottom: 20 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>Nutrition Details</p>
              <input
                className="input"
                placeholder="Food name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                style={{ marginBottom: 12, background: 'var(--bg-card)' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>kcal</span>
                  <input className="input" placeholder="Calories" type="number" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} style={{ background: 'var(--bg-card)' }} />
                </div>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>g</span>
                  <input className="input" placeholder="Protein" type="number" value={form.protein}  onChange={(e) => setForm({ ...form, protein:  e.target.value })} style={{ background: 'var(--bg-card)' }} />
                </div>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>g</span>
                  <input className="input" placeholder="Carbs"   type="number" value={form.carbs}    onChange={(e) => setForm({ ...form, carbs:    e.target.value })} style={{ background: 'var(--bg-card)' }} />
                </div>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>g</span>
                  <input className="input" placeholder="Fat"     type="number" value={form.fat}      onChange={(e) => setForm({ ...form, fat:      e.target.value })} style={{ background: 'var(--bg-card)' }} />
                </div>
              </div>
            </div>
            
            <button className="btn-primary" onClick={handleAdd} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Plus size={20} /> Save to Diary
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
