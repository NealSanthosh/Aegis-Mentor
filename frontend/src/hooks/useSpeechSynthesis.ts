import { useState, useEffect, useRef } from 'react';

interface UseSpeechSynthesisReturn {
  isSpeaking: boolean;
  voices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  setSelectedVoice: (voice: SpeechSynthesisVoice | null) => void;
  speak: (text: string) => void;
  cancel: () => void;
  rate: number;
  setRate: (rate: number) => void;
}

export function useSpeechSynthesis(): UseSpeechSynthesisReturn {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoiceState] = useState<SpeechSynthesisVoice | null>(null);
  const [rate, setRate] = useState(1.0);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
      
      const loadVoices = () => {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
        
        // Find default English voice if available, otherwise take the first voice
        const defaultVoice = 
          availableVoices.find((v) => v.lang.startsWith('en') && v.localService) ||
          availableVoices.find((v) => v.lang.startsWith('en')) ||
          availableVoices[0];
        
        setSelectedVoiceState(defaultVoice || null);
      };

      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }, []);

  const speak = (text: string) => {
    if (!synthRef.current) return;

    // Cancel any ongoing speaking
    synthRef.current.cancel();

    if (!text) return;

    // Clean up text for speech (e.g. remove markdown indicators)
    const cleanText = text
      .replace(/[\#\*\_`\[\]\(\)\-\+\d\.]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.rate = rate;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthRef.current.speak(utterance);
  };

  const cancel = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
  };

  const setSelectedVoice = (voice: SpeechSynthesisVoice | null) => {
    setSelectedVoiceState(voice);
    if (isSpeaking) {
      cancel();
    }
  };

  return {
    isSpeaking,
    voices,
    selectedVoice,
    setSelectedVoice,
    speak,
    cancel,
    rate,
    setRate
  };
}
