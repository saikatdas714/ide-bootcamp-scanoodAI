import { useRef, useState, useEffect } from 'react'
import { Camera, X, Check, Edit3, ShieldCheck, Zap } from 'lucide-react'
import { fetchFoodSearch, nameSimilarity } from '../lib/usda'

// ── Helpers ───────────────────────────────────────────────────────────────────
async function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const raw = String(reader.result || '')
      resolve(raw.includes(',') ? raw.split(',')[1] : raw)
    }
    reader.onerror = () => reject(new Error('Failed to read image file.'))
    reader.readAsDataURL(file)
  })
}

function extractFirstJsonObject(text) {
  const start = text.indexOf('{')
  const end   = text.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  return text.slice(start, end + 1)
}

// ── Groq vision ───────────────────────────────────────────────────────────────
async function analyzeMealImageWithGroq(file) {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY
  if (!apiKey) throw new Error('Missing VITE_GROQ_API_KEY in your .env file.')

  const base64       = await fileToBase64(file)
  const mimeType     = file.type || 'image/jpeg'
  const imageDataUrl = `data:${mimeType};base64,${base64}`

  const candidateModels = [
    String(import.meta.env.VITE_GROQ_MODEL || '').trim(),
    'meta-llama/llama-4-scout-17b-16e-instruct',
    'llama-3.2-90b-vision-preview',
  ].filter(Boolean)

  const prompt = [
    'You are a nutrition estimation engine.',
    'Analyze the meal image and return ONLY strict JSON with this exact shape:',
    '{ "name": "food name short string", "calories": number, "protein": number, "carbs": number, "fat": number }',
    'Rules:',
    '- Numeric values are totals for the full visible serving.',
    '- No markdown, no extra text, no code fences.',
    '- If uncertain, provide best estimate with realistic nutrition values.',
  ].join('\n')

  let data = null
  let lastErrorMessage = ''

  for (const model of candidateModels) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model, temperature: 0.2, max_tokens: 300,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageDataUrl } },
          ],
        }],
      }),
    })

    if (res.ok) { data = await res.json(); break }

    try {
      const errJson = await res.json()
      lastErrorMessage = errJson?.error?.message || `Groq request failed (${res.status})`
    } catch {
      lastErrorMessage = `Groq request failed (${res.status})`
    }

    const notFound = res.status === 400 || res.status === 404 ||
      /not found|not supported|does not support/i.test(lastErrorMessage)
    if (!notFound) break
  }

  if (!data) throw new Error(lastErrorMessage || 'Groq request failed.')

  const rawText = String(data?.choices?.[0]?.message?.content || '').trim()
  if (!rawText) throw new Error('Groq returned an empty response.')

  const jsonCandidate = extractFirstJsonObject(rawText)
  if (!jsonCandidate) throw new Error('Could not parse nutrition JSON from Groq response.')

  let parsed
  try { parsed = JSON.parse(jsonCandidate) }
  catch { throw new Error('Groq returned invalid JSON.') }

  const safe = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0 }
  return {
    name:     String(parsed?.name || 'Detected meal').trim(),
    calories: safe(parsed?.calories),
    protein:  safe(parsed?.protein),
    carbs:    safe(parsed?.carbs),
    fat:      safe(parsed?.fat),
  }
}

// ── USDA enrichment (additive, never overwrites Groq portion) ─────────────────
const SIMILARITY_THRESHOLD = 0.6

async function enrichWithUSDA(groqResult) {
  try {
    const foods = await fetchFoodSearch(groqResult.name, 5)
    if (!foods.length) return { result: groqResult, source: 'ai' }

    const best = foods[0]
    const sim  = nameSimilarity(groqResult.name, best.name)
    if (sim < SIMILARITY_THRESHOLD) return { result: groqResult, source: 'ai' }

    // Estimate serving grams from Groq calories to scale USDA per-100g data
    const gramsEstimate = best.calories > 0
      ? Math.round((groqResult.calories / best.calories) * 100)
      : 100
    const ratio = gramsEstimate / 100

    return {
      result: {
        name:     groqResult.name,            // keep Groq name (user-friendly)
        calories: groqResult.calories,        // keep Groq portion estimate
        protein:  Math.round(best.protein  * ratio),
        carbs:    Math.round(best.carbs    * ratio),
        fat:      Math.round(best.fat      * ratio),
      },
      source:     'usda',
      usdaName:   best.name,
      similarity: sim,
    }
  } catch {
    return { result: groqResult, source: 'ai' }
  }
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function ScanScreen({ onResult, onBack }) {
  const [phase,            setPhase]            = useState('camera')
  const [form,             setForm]             = useState({ name: '', meal: 'lunch', calories: '', protein: '', carbs: '', fat: '' })
  const [selectedImageUrl, setSelectedImageUrl] = useState('')
  const [analysisError,    setAnalysisError]    = useState('')
  const [dataSource,       setDataSource]       = useState('ai') // 'ai' | 'usda'
  const [usdaName,         setUsdaName]         = useState('')
  const fileInputRef = useRef(null)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [cameraActive, setCameraActive] = useState(false)
  const streamRef = useRef(null)

  useEffect(() => {
    let active = true
    if (phase === 'camera') {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
          .then(s => {
            if (!active) {
              s.getTracks().forEach(t => t.stop())
              return
            }
            streamRef.current = s
            if (videoRef.current) videoRef.current.srcObject = s
            setCameraActive(true)
          })
          .catch(err => {
            console.error("Camera access denied or unavailable", err)
            setCameraActive(false)
          })
      }
    }
    
    return () => {
      active = false
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
        streamRef.current = null
      }
      setCameraActive(false)
    }
  }, [phase])

  const takePhoto = () => {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (cameraActive && video && canvas && video.readyState >= 2) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      canvas.toBlob(blob => {
        if (!blob) return
        const file = new File([blob], "capture.jpg", { type: "image/jpeg" })
        handleCapture(file)
      }, 'image/jpeg', 0.8)
    }
  }

  const handleCapture = async (file) => {
    if (!file) return
    setAnalysisError('')
    setDataSource('ai')
    setUsdaName('')
    setSelectedImageUrl(URL.createObjectURL(file))
    setPhase('analyzing')

    try {
      // Step 1: Groq vision
      const groqResult = await analyzeMealImageWithGroq(file)

      // Step 2: USDA enrichment (additive only)
      const { result, source, usdaName: un } = await enrichWithUSDA(groqResult)

      setForm((prev) => ({
        ...prev,
        name:     result.name,
        calories: String(result.calories),
        protein:  String(result.protein),
        carbs:    String(result.carbs),
        fat:      String(result.fat),
      }))
      setDataSource(source)
      if (un) setUsdaName(un)
      setPhase('result')
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Image analysis failed.')
      setPhase('result')
    }
  }

  const openFilePicker = () => fileInputRef.current?.click()

  const handlePickFile = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    await handleCapture(file)
    event.target.value = ''
  }

  const handleConfirm = () => {
    if (!form.name || !form.calories) return
    onResult({
      name:     form.name,
      emoji:    '🍽️',
      meal:     form.meal,
      time:     new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      calories: Number(form.calories),
      protein:  Number(form.protein) || 0,
      carbs:    Number(form.carbs)   || 0,
      fat:      Number(form.fat)     || 0,
      source:   dataSource,
    })
    setPhase('camera')
    setForm({ name: '', meal: 'lunch', calories: '', protein: '', carbs: '', fat: '' })
    setSelectedImageUrl('')
    setAnalysisError('')
    onBack()
  }

  // ── Analyzing phase ────────────────────────────────────────────────────────
  if (phase === 'analyzing') {
    return (
      <div className="screen" style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: 40, height: '100%',
      }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%',
          border: '4px solid var(--bg-border)', borderTopColor: 'var(--text-primary)',
          animation: 'spin 1s linear infinite', marginBottom: 24,
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <p style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Analyzing…</p>
        <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Detecting foods · Verifying with USDA</p>
      </div>
    )
  }

  // ── Result phase ───────────────────────────────────────────────────────────
  if (phase === 'result') {
    const isUSDA = dataSource === 'usda'
    return (
      <div className="screen" style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-primary)' }}>
        {/* Image */}
        <div style={{
          flex: 1, background: 'var(--bg-card)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', position: 'relative',
        }}>
          {selectedImageUrl
            ? <img src={selectedImageUrl} alt="Selected meal" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <span style={{ fontSize: 72 }}>🍽️</span>
          }
          <button onClick={() => setPhase('camera')} style={{
            position: 'absolute', top: 16, right: 16, width: 40, height: 40,
            borderRadius: '50%', background: 'rgba(0,0,0,0.5)', border: 'none',
            color: '#fff', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)',
          }}>
            <X size={20} />
          </button>

          {/* Source badge */}
          <div style={{
            position: 'absolute', top: 16, left: 16,
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(12px)',
            border: '1px solid var(--bg-border)',
            borderRadius: 'var(--radius-pill)', padding: '6px 12px',
          }}>
            {isUSDA
              ? <><ShieldCheck size={14} color="var(--text-primary)" /><span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>USDA Verified</span></>
              : <><Zap         size={14} color="var(--text-primary)" /><span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>AI Estimated</span></>
            }
          </div>
        </div>

        {/* Bottom sheet */}
        <div style={{
          background: 'var(--bg-card)',
          borderTopLeftRadius: 'var(--radius-2xl)', borderTopRightRadius: 'var(--radius-2xl)',
          padding: '24px 20px 40px',
          animation: 'slideUp 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}>
          <div className="sheet-handle" />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h3 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                Add Scan Result
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {analysisError
                  ? 'Could not auto-fill. Please edit manually.'
                  : isUSDA
                    ? `Macros verified against "${usdaName.slice(0, 40)}"`
                    : 'Nutrition estimated by AI from image.'}
              </p>
            </div>
          </div>

          {analysisError && (
            <div style={{
              marginBottom: 14, background: 'var(--bg-elevated)',
              color: 'var(--text-primary)', borderRadius: 'var(--radius-md)',
              padding: '10px 12px', fontSize: 13,
            }}>
              {analysisError}
            </div>
          )}

          <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
            <input
              className="input"
              placeholder="Food name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input className="input" placeholder="Calories"    type="number" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} />
              <select className="input" value={form.meal} onChange={(e) => setForm({ ...form, meal: e.target.value })}>
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
              <input className="input" placeholder="Protein (g)" type="number" value={form.protein} onChange={(e) => setForm({ ...form, protein: e.target.value })} />
              <input className="input" placeholder="Carbs (g)"   type="number" value={form.carbs}   onChange={(e) => setForm({ ...form, carbs:   e.target.value })} />
              <input className="input" placeholder="Fat (g)"     type="number" value={form.fat}     onChange={(e) => setForm({ ...form, fat:     e.target.value })} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn-secondary" onClick={() => setPhase('camera')} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Edit3 size={18} /> Edit
            </button>
            <button className="btn-primary" onClick={handleConfirm} style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Check size={18} /> Confirm
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Camera phase ───────────────────────────────────────────────────────────
  return (
    <div className="screen" style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', height: '100%', position: 'relative',
      background: 'var(--bg-primary)',
    }}>
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePickFile} style={{ display: 'none' }} />
      <button onClick={onBack} style={{
        position: 'absolute', top: 16, left: 16, width: 40, height: 40,
        borderRadius: '50%', background: 'var(--bg-elevated)', border: 'none',
        color: 'var(--text-primary)', cursor: 'pointer', display: 'flex',
        alignItems: 'center', justifyContent: 'center', zIndex: 10,
      }}>
        <X size={20} />
      </button>

      <div style={{
        width: 280, height: 280, border: '2px dashed var(--text-primary)',
        borderRadius: 'var(--radius-2xl)', display: 'flex', alignItems: 'center',
        justifyContent: 'center', marginBottom: 40, background: 'var(--bg-elevated)',
        overflow: 'hidden', position: 'relative'
      }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover',
            display: cameraActive ? 'block' : 'none'
          }}
        />
        {!cameraActive && (
          <Camera size={56} color="var(--text-primary)" />
        )}
      </div>
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      <p style={{ fontSize: 22, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
        Point at your meal
      </p>
      <p style={{ fontSize: 15, color: 'var(--text-muted)', marginBottom: 12 }}>Works best in good lighting</p>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 36, fontWeight: 500 }}>
        ✦ AI + USDA nutrition verification
      </p>

      <button 
        className="btn-primary" 
        onClick={takePhoto} 
        disabled={!cameraActive}
        style={{
          width: 'calc(100% - 48px)', maxWidth: 340,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          opacity: cameraActive ? 1 : 0.5,
          cursor: cameraActive ? 'pointer' : 'not-allowed'
        }}
      >
        <Camera size={20} /> Capture
      </button>
      <button className="btn-secondary" onClick={openFilePicker} style={{
        width: 'calc(100% - 48px)', maxWidth: 340, marginTop: 10,
      }}>
        Upload Image
      </button>

      <p style={{ fontSize: 13, color: 'var(--text-faint)', marginTop: 24 }}>2 of 3 free scans remaining</p>
    </div>
  )
}
