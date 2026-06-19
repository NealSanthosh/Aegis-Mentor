import { MessageSquare, BarChart2, AlertCircle, User, Compass, HelpCircle } from 'lucide-react';
import type { MentorPersona } from '../../../backend/src/gemini';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  persona: MentorPersona;
  setPersona: (persona: MentorPersona) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export function Sidebar({
  currentView,
  setCurrentView,
  persona,
  setPersona,
  theme,
  toggleTheme
}: SidebarProps) {
  const views = [
    { id: 'chat', label: 'Mentor Chat', icon: MessageSquare },
    { id: 'decisions', label: 'Decision Matrix', icon: BarChart2 },
    { id: 'problems', label: 'Problem Solver', icon: AlertCircle },
    { id: 'profile', label: 'My Profile', icon: User }
  ];

  const personas = [
    { id: 'empathetic', label: 'Empathetic Listener', desc: 'Validates feelings and listens deeply' },
    { id: 'socratic', label: 'Socratic Challenger', desc: 'Asks probing questions to guide you' },
    { id: 'action', label: 'Action Coach', desc: 'Focuses on steps and accountability' },
    { id: 'stoic', label: 'Stoic Philosopher', desc: 'Builds resilience and mental control' }
  ];

  return (
    <aside className="sidebar">
      <div className="logo-area">
        <Compass className="logo-icon" />
        <span className="logo-title">Aegis Mentor</span>
      </div>

      <nav className="nav-group">
        {views.map((v) => {
          const Icon = v.icon;
          return (
            <button
              key={v.id}
              className={`nav-button ${currentView === v.id ? 'active' : ''}`}
              onClick={() => setCurrentView(v.id)}
            >
              <Icon size={20} />
              <span>{v.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="settings-section">
        <div>
          <h4 style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <HelpCircle size={14} /> MENTOR PERSONA
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {personas.map((p) => (
              <button
                key={p.id}
                onClick={() => setPersona(p.id as MentorPersona)}
                style={{
                  background: persona === p.id ? 'light-dark(rgba(0,0,0,0.06), rgba(255,255,255,0.08))' : 'transparent',
                  border: 'none',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: '0.85rem',
                  transition: 'background 0.2s',
                  display: 'flex',
                  flexDirection: 'column',
                  width: '100%',
                  color: persona === p.id ? 'var(--primary)' : 'var(--text-main)',
                  fontWeight: persona === p.id ? 600 : 400
                }}
              >
                <span>{p.label}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400 }}>{p.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={toggleTheme}
          style={{
            marginTop: '1rem',
            padding: '0.75rem',
            borderRadius: '12px',
            border: '1px solid var(--border-main)',
            background: 'light-dark(rgba(0,0,0,0.02), rgba(255,255,255,0.02))',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            width: '100%'
          }}
        >
          {theme === 'dark' ? '☀️ Switch to Light' : '🌙 Switch to Dark'}
        </button>
      </div>
    </aside>
  );
}
