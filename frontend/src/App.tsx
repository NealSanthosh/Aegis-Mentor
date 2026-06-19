import { useState, useEffect } from 'react';
import { api, type ChatMessage } from './services/api';
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { VoiceController } from './components/VoiceController';
import { DecisionMatrix } from './components/DecisionMatrix';
import { ProblemSolver } from './components/ProblemSolver';
import { useSpeechToText } from './hooks/useSpeechToText';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import type { MentorPersona } from '../../backend/src/gemini';
import { Send, User, Trash2, Target, Star, Compass, Loader2 } from 'lucide-react';

export function App() {
  const [currentView, setCurrentView] = useState<string>('chat');
  const [persona, setPersona] = useState<MentorPersona>('empathetic');
  
  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('color-scheme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // Profile data
  const [profile, setProfile] = useState<Record<string, string>>({
    name: 'Seeker',
    goals: 'Improve work-life balance, build focus, and make deliberate career moves.',
    background: 'Software Developer working in a fast-paced team environment.'
  });
  const [profileNameInput, setProfileNameInput] = useState('');
  const [profileGoalsInput, setProfileGoalsInput] = useState('');
  const [profileBgInput, setProfileBgInput] = useState('');
  
  // Active HUD overview lists
  const [activeDecisionsCount, setActiveDecisionsCount] = useState(0);
  const [activeProblemsCount, setActiveProblemsCount] = useState(0);

  // Chat conversation state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProfileSaving, setIsProfileSaving] = useState(false);
  const sessionId = 'default-session-id'; // Simple session for local use

  // Speech Hooks
  const {
    isListening,
    transcript,
    startListening,
    stopListening,
    clearTranscript
  } = useSpeechToText();

  const {
    voices,
    selectedVoice,
    setSelectedVoice,
    speak,
    cancel: cancelSpeech,
    rate,
    setRate
  } = useSpeechSynthesis();

  const [isSpeakingEnabled, setIsSpeakingEnabled] = useState(true);

  // Sync theme
  useEffect(() => {
    localStorage.setItem('color-scheme', theme);
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  // Load profile and chat history on mount
  useEffect(() => {
    loadProfile();
    loadChatHistory();
    loadHUDCounts();
  }, []);

  // Sync dictation transcript into the chat text input
  useEffect(() => {
    if (transcript) {
      setChatInput((prev) => prev + (prev ? ' ' : '') + transcript);
      clearTranscript();
    }
  }, [transcript]);

  async function loadProfile() {
    try {
      const data = await api.getProfile();
      if (Object.keys(data).length > 0) {
        setProfile(data);
        setProfileNameInput(data.name || '');
        setProfileGoalsInput(data.goals || '');
        setProfileBgInput(data.background || '');
      } else {
        // seed initial mock profile
        await api.saveProfile(profile);
        setProfileNameInput(profile.name);
        setProfileGoalsInput(profile.goals);
        setProfileBgInput(profile.background);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadChatHistory() {
    try {
      const history = await api.getChatHistory(sessionId);
      setMessages(history);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadHUDCounts() {
    try {
      const decs = await api.getDecisions();
      const probs = await api.getProblems();
      setActiveDecisionsCount(decs.filter(d => d.status === 'open').length);
      setActiveProblemsCount(probs.filter(p => p.status === 'open').length);
    } catch (err) {
      console.error(err);
    }
  }

  // Reload counts whenever switching views (to catch edits)
  useEffect(() => {
    loadHUDCounts();
  }, [currentView]);

  async function handleSendMessage() {
    const text = chatInput.trim();
    if (!text || isLoading) return;

    setChatInput('');
    setIsLoading(true);

    // Mute any ongoing speech
    cancelSpeech();

    // 1. Add user message locally for responsive feedback
    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString()
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      // 2. Fetch AI response
      const response = await api.sendChatMessage(sessionId, text, persona);
      
      // 3. Append model response
      setMessages((prev) => [...prev, response]);

      // 4. Voice response if enabled
      if (isSpeakingEnabled) {
        speak(response.content);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleClearChat() {
    if (!confirm('Are you sure you want to clear your chat history with the mentor?')) return;
    try {
      await api.clearChat(sessionId);
      setMessages([]);
      cancelSpeech();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setIsProfileSaving(true);
    try {
      const updated = {
        name: profileNameInput.trim() || 'Seeker',
        goals: profileGoalsInput.trim(),
        background: profileBgInput.trim()
      };
      await api.saveProfile(updated);
      setProfile(updated);
    } catch (err) {
      console.error(err);
    } finally {
      setIsProfileSaving(false);
    }
  }

  function handleKeyPress(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        persona={persona}
        setPersona={setPersona}
        theme={theme}
        toggleTheme={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
      />

      {/* Main Panel View */}
      <main className="main-content">
        
        {/* View Header */}
        <header className="view-header">
          <div className="view-title-group">
            {currentView === 'chat' && (
              <>
                <h2>Mentor Sounding Board</h2>
                <p>Talking style: <span style={{ color: 'var(--primary)', fontWeight: 600, textTransform: 'capitalize' }}>{persona}</span></p>
              </>
            )}
            {currentView === 'decisions' && (
              <>
                <h2>Weighted Choice matrix</h2>
                <p>Rank and analyze priorities mathematically</p>
              </>
            )}
            {currentView === 'problems' && (
              <>
                <h2>Structural Problem Solvers</h2>
                <p>Analyze systems and formulate action responses</p>
              </>
            )}
            {currentView === 'profile' && (
              <>
                <h2>Mentorship Space Settings</h2>
                <p>Define your background and core goals</p>
              </>
            )}
          </div>

          {currentView === 'chat' && messages.length > 0 && (
            <button className="btn btn-danger" style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem' }} onClick={handleClearChat}>
              <Trash2 size={14} /> Clear History
            </button>
          )}
        </header>

        {/* Center Panel Contents */}
        {currentView === 'chat' && (
          <>
            <ChatWindow messages={messages} isLoading={isLoading} />
            
            <div className="input-panel">
              <div className="input-container">
                <textarea
                  className="chat-textarea"
                  placeholder="Tell your mentor what is on your mind, ask for feedback, or toggle the mic..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={handleKeyPress}
                  disabled={isLoading}
                  rows={1}
                />
                <button
                  type="button"
                  className="action-icon-button primary-btn"
                  onClick={handleSendMessage}
                  disabled={isLoading || !chatInput.trim()}
                >
                  <Send size={18} />
                </button>
              </div>

              {/* Voice and TTS Controls */}
              <VoiceController
                isListening={isListening}
                startListening={startListening}
                stopListening={stopListening}
                isSpeakingEnabled={isSpeakingEnabled}
                setIsSpeakingEnabled={(val) => {
                  setIsSpeakingEnabled(val);
                  if (!val) cancelSpeech();
                }}
                voices={voices}
                selectedVoice={selectedVoice}
                setSelectedVoice={setSelectedVoice}
                rate={rate}
                setRate={setRate}
              />
            </div>
          </>
        )}

        {currentView === 'decisions' && <DecisionMatrix />}

        {currentView === 'problems' && <ProblemSolver />}

        {currentView === 'profile' && (
          <div style={{ padding: '2rem', overflowY: 'auto', flex: 1 }}>
            <form className="card" onSubmit={handleSaveProfile} style={{ maxWidth: '600px', margin: '0 auto' }}>
              <h3 className="card-title"><User size={18} style={{ color: 'var(--primary)' }} /> User Profile Details</h3>
              
              <div className="form-group">
                <label htmlFor="user-name">Your Name</label>
                <input
                  id="user-name"
                  type="text"
                  className="input-field"
                  value={profileNameInput}
                  onChange={(e) => setProfileNameInput(e.target.value)}
                  placeholder="e.g. Alex"
                />
              </div>

              <div className="form-group">
                <label htmlFor="user-goals">What are you working toward right now? (Goals)</label>
                <textarea
                  id="user-goals"
                  className="input-field"
                  style={{ minHeight: '100px', resize: 'vertical' }}
                  value={profileGoalsInput}
                  onChange={(e) => setProfileGoalsInput(e.target.value)}
                  placeholder="Summarize your career, development or personal goals..."
                />
              </div>

              <div className="form-group">
                <label htmlFor="user-bg">Provide some background context about yourself</label>
                <textarea
                  id="user-bg"
                  className="input-field"
                  style={{ minHeight: '100px', resize: 'vertical' }}
                  value={profileBgInput}
                  onChange={(e) => setProfileBgInput(e.target.value)}
                  placeholder="e.g. Experience levels, family context, work sector, or preferences..."
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isProfileSaving}>
                {isProfileSaving ? <Loader2 size={16} className="loading-spinner" /> : 'Save Profile Details'}
              </button>
            </form>
          </div>
        )}
      </main>

      {/* Right HUD overview Panel (Hidden on tablets/mobiles) */}
      <section className="hud-panel">
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, letterSpacing: '-0.5px' }}>Dashboard Overview</h2>
        
        {/* Profile Card */}
        <div className="hud-card">
          <h3><Target size={18} /> Focus Area</h3>
          <div className="hud-item">
            <span className="hud-label">User Name:</span>
            <span className="hud-val">{profile.name}</span>
          </div>
          <div className="hud-item">
            <span className="hud-label">Mentorship Tone:</span>
            <span className="hud-val" style={{ textTransform: 'capitalize' }}>{persona}</span>
          </div>
          <div className="hud-item" style={{ borderTop: '1px solid var(--border-main)', paddingTop: '0.75rem', marginTop: '0.75rem' }}>
            <span className="hud-label">Current Goals:</span>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{profile.goals}</p>
          </div>
        </div>

        {/* Action Counters Card */}
        <div className="hud-card">
          <h3><Star size={18} /> Active Sheets</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem' }}>Unresolved Decisions:</span>
              <span className={`badge ${activeDecisionsCount > 0 ? 'warning' : 'success'}`} style={{ fontSize: '0.8rem' }}>
                {activeDecisionsCount}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem' }}>Unresolved Problems:</span>
              <span className={`badge ${activeProblemsCount > 0 ? 'warning' : 'success'}`} style={{ fontSize: '0.8rem' }}>
                {activeProblemsCount}
              </span>
            </div>
          </div>
        </div>

        {/* Mentor guidelines */}
        <div className="hud-card" style={{ background: 'transparent', borderStyle: 'dashed' }}>
          <h3 style={{ color: 'var(--text-muted)' }}><Compass size={18} /> Guidelines</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Use the chat to discuss things colloquially. Turn on voice mode to speak your mind directly. 
            For structured planning, use the Decision and Problem modules to log weighted choices and run deep Socratic root-cause drills.
          </p>
        </div>
      </section>
    </div>
  );
}
export default App;
