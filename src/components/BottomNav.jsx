import { Zap, ClipboardList, Camera, TrendingUp, User } from 'lucide-react'

export default function BottomNav({ active, onNavigate }) {
  return (
    <nav className="bottom-nav">
      <button className={`nav-item ${active === 'home' ? 'active' : ''}`} onClick={() => onNavigate('home')}>
        <Zap size={24} strokeWidth={active === 'home' ? 2.5 : 2} />
        <span style={{ fontWeight: active === 'home' ? 600 : 500 }}>Home</span>
      </button>
      <button className={`nav-item ${active === 'diary' ? 'active' : ''}`} onClick={() => onNavigate('diary')}>
        <ClipboardList size={24} strokeWidth={active === 'diary' ? 2.5 : 2} />
        <span style={{ fontWeight: active === 'diary' ? 600 : 500 }}>Diary</span>
      </button>
      <button className="nav-scan-btn" onClick={() => onNavigate('scan')}>
        <Camera size={26} strokeWidth={2.5} />
      </button>
      <button className={`nav-item ${active === 'progress' ? 'active' : ''}`} onClick={() => onNavigate('progress')}>
        <TrendingUp size={24} strokeWidth={active === 'progress' ? 2.5 : 2} />
        <span style={{ fontWeight: active === 'progress' ? 600 : 500 }}>Progress</span>
      </button>
      <button className={`nav-item ${active === 'profile' ? 'active' : ''}`} onClick={() => onNavigate('profile')}>
        <User size={24} strokeWidth={active === 'profile' ? 2.5 : 2} />
        <span style={{ fontWeight: active === 'profile' ? 600 : 500 }}>Profile</span>
      </button>
    </nav>
  )
}
