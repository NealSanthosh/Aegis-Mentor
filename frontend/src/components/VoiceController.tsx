import { Mic, MicOff, Volume2, VolumeX, Sliders } from 'lucide-react';

interface VoiceControllerProps {
  isListening: boolean;
  startListening: () => void;
  stopListening: () => void;
  isSpeakingEnabled: boolean;
  setIsSpeakingEnabled: (enabled: boolean) => void;
  voices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  setSelectedVoice: (voice: SpeechSynthesisVoice | null) => void;
  rate: number;
  setRate: (rate: number) => void;
}

export function VoiceController({
  isListening,
  startListening,
  stopListening,
  isSpeakingEnabled,
  setIsSpeakingEnabled,
  voices,
  selectedVoice,
  setSelectedVoice,
  rate,
  setRate
}: VoiceControllerProps) {
  
  // Filter for English voices to prevent cluttering the UI
  const englishVoices = voices.filter(v => v.lang.startsWith('en') || v.lang.startsWith('en-'));
  const displayedVoices = englishVoices.length > 0 ? englishVoices : voices.slice(0, 10);

  return (
    <div className="voice-controls-bar">
      <div className="voice-status-group">
        {/* Mic toggle */}
        <button
          type="button"
          onClick={isListening ? stopListening : startListening}
          className={`action-icon-button ${isListening ? 'listening' : ''}`}
          title={isListening ? 'Stop Listening' : 'Start Voice Input'}
          style={{ border: '1px solid var(--border-main)' }}
        >
          {isListening ? <Mic size={18} /> : <MicOff size={18} />}
        </button>

        {/* Listening wave visualizer */}
        {isListening ? (
          <div className="wave-visualizer">
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <div className="wave-bar"></div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-accent-emerald)', fontWeight: 600, marginLeft: '0.25rem' }}>Listening...</span>
          </div>
        ) : (
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Mic is off</span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Speak Toggle */}
        <button
          type="button"
          onClick={() => setIsSpeakingEnabled(!isSpeakingEnabled)}
          className="action-icon-button"
          title={isSpeakingEnabled ? 'Mute AI Voice' : 'Enable AI Voice'}
          style={{
            border: '1px solid var(--border-main)',
            color: isSpeakingEnabled ? 'var(--primary)' : 'var(--text-muted)'
          }}
        >
          {isSpeakingEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>

        {isSpeakingEnabled && displayedVoices.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {/* Voice Dropdown */}
            <select
              className="accent-selector"
              value={selectedVoice?.name || ''}
              onChange={(e) => {
                const target = voices.find(v => v.name === e.target.value);
                if (target) setSelectedVoice(target);
              }}
            >
              {displayedVoices.map(v => (
                <option key={v.name} value={v.name}>
                  {v.name.replace('Microsoft', '').replace('Google', '').trim()} ({v.lang})
                </option>
              ))}
            </select>

            {/* Speed controller */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-muted)' }}>
              <Sliders size={14} />
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value))}
                style={{ width: '60px', height: '4px', accentColor: 'var(--primary)' }}
                title={`Speed: ${rate}x`}
              />
              <span style={{ fontSize: '0.7rem', width: '24px' }}>{rate}x</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
