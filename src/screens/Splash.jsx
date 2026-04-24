import { useState, useEffect } from 'react'

export default function Splash({ onGetStarted, onLogin }) {
  const [show, setShow] = useState(false)
  useEffect(() => { setTimeout(() => setShow(true), 100) }, [])

  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '40px 24px', background: 'var(--bg-primary)',
      opacity: show ? 1 : 0, transition: 'opacity 0.8s ease',
    }}>
      {/* Logo */}
      <div style={{
        width: 100, height: 100, borderRadius: 'var(--radius-2xl)',
        background: 'var(--bg-card)',
        boxShadow: 'var(--shadow-card)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 24,
      }}>
        <span style={{ fontSize: 48 }}>🥗</span>
      </div>

      <h1 style={{
        fontSize: 32, fontWeight: 800, color: 'var(--text-primary)',
        letterSpacing: '-0.03em', marginBottom: 8,
      }}>
        ScanoodAI
      </h1>

      <p style={{
        fontSize: 17, color: 'var(--text-muted)', marginBottom: 48,
        letterSpacing: '-0.01em',
      }}>
        Build sustainable results
      </p>

      {/* Feature pills */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 48, flexWrap: 'wrap', justifyContent: 'center' }}>
        {['📸 AI Food Scan', '📊 Macro Tracking', '🔥 Streaks'].map((f, i) => (
          <span key={i} style={{
            background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)',
            borderRadius: 'var(--radius-pill)', padding: '8px 16px',
            fontSize: 13, color: 'var(--text-primary)', fontWeight: 500,
            animation: `fadeInUp 0.5s ease forwards`,
            animationDelay: `${0.3 + i * 0.1}s`, opacity: 0,
          }}>
            {f}
          </span>
        ))}
      </div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <button className="btn-primary" onClick={onGetStarted}>Get Started</button>
        <button className="btn-secondary" onClick={onLogin}>I already have an account</button>
      </div>
    </div>
  )
}
