import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'

const steps = [
  { title: 'What should we call you?', key: 'name', type: 'text', placeholder: 'Your name' },
  { title: "What's your goal?", key: 'goal', options: [
    { value: 'lose', label: '🔥 Lose Weight' },
    { value: 'maintain', label: '⚖️ Maintain Weight' },
    { value: 'gain', label: '💪 Gain Muscle' },
    { value: 'improve', label: '🥗 Improve Nutrition' },
  ]},
  { title: 'Biological sex', key: 'gender', options: [
    { value: 'male', label: '♂️ Male' },
    { value: 'female', label: '♀️ Female' },
    { value: 'other', label: '⚧ Other' },
  ]},
  { title: 'How old are you?', key: 'age', type: 'number', placeholder: '26' },
  { title: 'Your height', key: 'height', type: 'number', placeholder: '175' },
  { title: 'Current weight (kg)', key: 'weight', type: 'number', placeholder: '75' },
  { title: 'Target weight (kg)', key: 'targetWeight', type: 'number', placeholder: '68' },
  { title: 'Activity level', key: 'activity', options: [
    { value: 'sedentary', label: '🪑 Sedentary' },
    { value: 'light', label: '🚶 Lightly Active' },
    { value: 'moderate', label: '🏃 Moderately Active' },
    { value: 'active', label: '🏋️ Very Active' },
    { value: 'athlete', label: '🏆 Athlete' },
  ]},
  { title: 'Dietary preference', key: 'diet', options: [
    { value: 'none', label: '🍽️ No Preference' },
    { value: 'vegetarian', label: '🥬 Vegetarian' },
    { value: 'vegan', label: '🌱 Vegan' },
    { value: 'keto', label: '🥑 Keto' },
    { value: 'halal', label: '🕌 Halal' },
  ]},
]

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0)
  const [data, setData] = useState({ heightUnit: 'cm', weightUnit: 'kg', heightFt: '', heightIn: '' })
  const [error, setError] = useState('')
  const current = steps[step]
  const isLast = step === steps.length - 1

  const getStepTitle = () => {
    if (current.key !== 'height') return current.title
    return data.heightUnit === 'ft' ? 'Your height (ft + in)' : 'Your height (cm)'
  }

  const getHeightCmFromInputs = () => {
    if (data.heightUnit === 'ft') {
      const ft = Number(data.heightFt)
      const inches = Number(data.heightIn || 0)
      if (!Number.isFinite(ft) || !Number.isFinite(inches)) return null
      return Math.round((ft * 30.48 + inches * 2.54) * 10) / 10
    }
    const cm = Number(data.height)
    return Number.isFinite(cm) ? cm : null
  }

  const getWeightKgFromInput = (key) => {
    const value = Number(data[key])
    if (!Number.isFinite(value)) return null
    return data.weightUnit === 'lb' ? Math.round((value * 0.453592) * 10) / 10 : value
  }

  const validateCurrentStep = () => {
    if (current.options && !data[current.key]) {
      setError('Please select one option to continue.')
      return false
    }
    if (current.key === 'name') {
      const name = String(data.name || '').trim()
      if (name.length < 2) {
        setError('Please enter a valid name.')
        return false
      }
    }
    if (current.key === 'age') {
      const age = Number(data.age)
      if (!Number.isFinite(age) || age < 13 || age > 100) {
        setError('Age must be between 13 and 100.')
        return false
      }
    }
    if (current.key === 'height') {
      const heightCm = getHeightCmFromInputs()
      if (!Number.isFinite(heightCm) || heightCm < 120 || heightCm > 240) {
        setError('Height must be between 120 cm and 240 cm.')
        return false
      }
      if (data.heightUnit === 'ft') {
        const inches = Number(data.heightIn || 0)
        if (inches < 0 || inches > 11) {
          setError('Inches must be between 0 and 11.')
          return false
        }
      }
    }
    if (current.key === 'weight' || current.key === 'targetWeight') {
      const weight = getWeightKgFromInput(current.key)
      if (!Number.isFinite(weight) || weight < 30 || weight > 300) {
        setError('Weight must be between 30 kg and 300 kg.')
        return false
      }
    }
    setError('')
    return true
  }

  const setValue = (val) => {
    const updated = { ...data, [current.key]: val }
    setData(updated)
    setError('')
  }

  const handleNext = () => {
    if (!validateCurrentStep()) return
    const payload = { ...data }
    if (current.key === 'name') {
      payload.name = String(data.name || '').trim()
    }
    if (current.key === 'height') {
      payload.height = getHeightCmFromInputs()
    }
    if (current.key === 'weight' || current.key === 'targetWeight') {
      payload[current.key] = getWeightKgFromInput(current.key)
    }
    if (isLast) {
      onComplete(payload)
      return
    }
    setData(payload)
    setStep(s => s + 1)
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '20px 20px 0', background: 'var(--bg-primary)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 34 }}>
        {step > 0 ? (
          <button
            onClick={() => { setStep(s => s - 1); setError('') }}
            style={{
              width: 40, height: 40, borderRadius: '50%', border: 'none', cursor: 'pointer',
              display: 'grid', placeItems: 'center', background: '#ececef', color: 'var(--text-primary)',
            }}
          >
            <ArrowLeft size={18} />
          </button>
        ) : <div style={{ width: 40 }} />}
        <div style={{ flex: 1, height: 4, background: '#e1e1e7', borderRadius: '999px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${((step + 1) / steps.length) * 100}%`, background: 'var(--text-primary)', borderRadius: '999px', transition: 'width 0.25s ease' }} />
        </div>
      </div>

      <h2 style={{ fontSize: 50 > 40 ? 28 : 28, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 10, letterSpacing: '-0.02em' }}>
        {getStepTitle()}
      </h2>
      {(current.key === 'age' || current.key === 'height' || current.key === 'weight' || current.key === 'targetWeight' || current.key === 'name') && (
        <p style={{ fontSize: 16, color: 'var(--text-muted)', marginBottom: 26 }}>
          This will be used to personalize your nutrition goals.
        </p>
      )}

      {/* Options or Input */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 24 }}>
        {current.options ? (
          current.options.map(opt => (
            <button
              key={opt.value}
              onClick={() => setValue(opt.value)}
              style={{
                background: data[current.key] === opt.value ? '#ecebef' : 'var(--bg-card)',
                border: `1px solid ${data[current.key] === opt.value ? '#d0ced8' : '#ebeaf0'}`,
                borderRadius: 18, padding: '16px 20px',
                color: 'var(--text-primary)', fontSize: 17, fontWeight: 600,
                cursor: 'pointer', textAlign: 'left',
                transition: 'all 0.2s',
                fontFamily: 'var(--font-body)',
              }}
            >
              {opt.label}
            </button>
          ))
        ) : current.key === 'height' && data.heightUnit === 'ft' ? (
          <>
            <div style={{ width: '100%', display: 'grid', placeItems: 'center', marginTop: 10 }}>
              <div style={{ background: '#ececef', borderRadius: 14, padding: 4, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, width: 180 }}>
                <button
                  onClick={() => setData({ ...data, heightUnit: 'ft' })}
                  style={{
                    border: 'none', borderRadius: 11, padding: '10px 0',
                    background: data.heightUnit === 'ft' ? 'white' : 'transparent',
                    boxShadow: data.heightUnit === 'ft' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                    color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer',
                  }}
                >
                  feet
                </button>
                <button
                  onClick={() => setData({ ...data, heightUnit: 'cm' })}
                  style={{
                    border: 'none', borderRadius: 11, padding: '10px 0',
                    background: data.heightUnit === 'cm' ? 'white' : 'transparent',
                    boxShadow: data.heightUnit === 'cm' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                    color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer',
                  }}
                >
                  cm
                </button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <input
                className="input"
                type="number"
                placeholder="Feet"
                value={data.heightFt || ''}
                onChange={e => setData({ ...data, heightFt: e.target.value })}
                style={{ fontSize: 32, fontWeight: 800, textAlign: 'center', padding: '20px', background: '#f1f1f4', border: '1px solid #e3e2e8', borderRadius: 16, color: 'var(--text-primary)' }}
                autoFocus
              />
              <input
                className="input"
                type="number"
                placeholder="Inches"
                value={data.heightIn || ''}
                onChange={e => setData({ ...data, heightIn: e.target.value })}
                style={{ fontSize: 32, fontWeight: 800, textAlign: 'center', padding: '20px', background: '#f1f1f4', border: '1px solid #e3e2e8', borderRadius: 16, color: 'var(--text-primary)' }}
              />
            </div>
            {error ? <p style={{ fontSize: 13, color: 'var(--danger)' }}>{error}</p> : null}
          </>
        ) : (
          <>
            {current.key === 'height' && (
              <div style={{ width: '100%', display: 'grid', placeItems: 'center', marginTop: 10 }}>
                <div style={{ background: '#ececef', borderRadius: 14, padding: 4, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, width: 180 }}>
                  <button
                    onClick={() => setData({ ...data, heightUnit: 'ft' })}
                    style={{
                      border: 'none', borderRadius: 11, padding: '10px 0',
                      background: data.heightUnit === 'ft' ? 'white' : 'transparent',
                      boxShadow: data.heightUnit === 'ft' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                      color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    feet
                  </button>
                  <button
                    onClick={() => setData({ ...data, heightUnit: 'cm' })}
                    style={{
                      border: 'none', borderRadius: 11, padding: '10px 0',
                      background: data.heightUnit === 'cm' ? 'white' : 'transparent',
                      boxShadow: data.heightUnit === 'cm' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                      color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    cm
                  </button>
                </div>
              </div>
            )}
            {(current.key === 'weight' || current.key === 'targetWeight') && (
              <div style={{ width: '100%', display: 'grid', placeItems: 'center', marginTop: 10 }}>
                <div style={{ background: '#ececef', borderRadius: 14, padding: 4, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, width: 180 }}>
                  <button
                    onClick={() => setData({ ...data, weightUnit: 'lb' })}
                    style={{
                      border: 'none', borderRadius: 11, padding: '10px 0',
                      background: data.weightUnit === 'lb' ? 'white' : 'transparent',
                      boxShadow: data.weightUnit === 'lb' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                      color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    lbs
                  </button>
                  <button
                    onClick={() => setData({ ...data, weightUnit: 'kg' })}
                    style={{
                      border: 'none', borderRadius: 11, padding: '10px 0',
                      background: data.weightUnit === 'kg' ? 'white' : 'transparent',
                      boxShadow: data.weightUnit === 'kg' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                      color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    Kg
                  </button>
                </div>
              </div>
            )}
            <input
              className="input"
              type={current.key === 'name' ? 'text' : 'number'}
              placeholder={
                current.key === 'weight' || current.key === 'targetWeight'
                  ? `${current.placeholder} ${data.weightUnit === 'lb' ? 'lb' : 'kg'}`
                  : current.placeholder
              }
              value={data[current.key] || ''}
              onChange={e => { setData({ ...data, [current.key]: e.target.value }); setError('') }}
              style={{ fontSize: 40, fontWeight: 800, textAlign: 'center', padding: '28px 20px', background: '#f1f1f4', border: '1px solid #e3e2e8', borderRadius: 16, color: 'var(--text-primary)' }}
              autoFocus
            />
            {error ? <p style={{ fontSize: 13, color: 'var(--danger)' }}>{error}</p> : null}
          </>
        )}
      </div>

      <div style={{ padding: '14px 0 calc(18px + env(safe-area-inset-bottom))', background: 'var(--bg-primary)' }}>
        <button
          className="btn-primary"
          onClick={handleNext}
          disabled={current.options ? !data[current.key] : (current.key === 'height' && data.heightUnit === 'ft' ? !data.heightFt : !data[current.key])}
          style={{
            borderRadius: 28,
            padding: '18px 24px',
            opacity: (current.options ? !!data[current.key] : (current.key === 'height' && data.heightUnit === 'ft' ? !!data.heightFt : !!data[current.key])) ? 1 : 0.45,
          }}
        >
          {isLast ? 'Complete Setup' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
