import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';

interface AudioPlayerProps {
  text: string;
  autoPlay?: boolean;
  rate?: number; // Speed of speech
  onEnded?: () => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ 
  text, 
  autoPlay = false, 
  rate = 0.9,
  onEnded 
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [supported, setSupported] = useState(true);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!('speechSynthesis' in window)) {
      setSupported(false);
      return;
    }

    // Cancel any ongoing speech when component unmounts or text changes
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US'; // Default to US English
    utterance.rate = rate;
    utterance.pitch = 1;

    // Try to select a good voice
    const setVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        // Prefer Google US English or Microsoft Zira/David
        const preferredVoice = voices.find(v => v.name.includes("Google US English")) || 
                               voices.find(v => v.lang === 'en-US');
        if (preferredVoice) utterance.voice = preferredVoice;
    };

    if (window.speechSynthesis.getVoices().length > 0) {
        setVoice();
    } else {
        window.speechSynthesis.onvoiceschanged = setVoice;
    }

    utterance.onend = () => {
      setIsPlaying(false);
      if (onEnded) onEnded();
    };

    utterance.onstart = () => setIsPlaying(true);
    utterance.onerror = (e) => {
        console.error("Speech error", e);
        setIsPlaying(false);
    };

    utteranceRef.current = utterance;

    if (autoPlay) {
      window.speechSynthesis.speak(utterance);
    }

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [text, autoPlay, rate, onEnded]);

  const handlePlay = () => {
    if (utteranceRef.current) {
      window.speechSynthesis.cancel(); // Stop current
      window.speechSynthesis.speak(utteranceRef.current);
    }
  };

  const handleStop = () => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
  };

  if (!supported) return <div className="text-red-500 text-xs">Audio not supported</div>;

  return (
    <div className="flex items-center gap-4 bg-white p-3 rounded-full shadow-sm border border-slate-200 w-fit">
      <div className="bg-indigo-100 p-2 rounded-full text-indigo-600">
        <Volume2 size={20} />
      </div>
      
      {!isPlaying ? (
        <button 
          onClick={handlePlay}
          className="flex items-center gap-2 text-slate-700 hover:text-indigo-600 font-medium transition-colors"
        >
          <Play size={20} fill="currentColor" />
          <span className="text-sm">Listen</span>
        </button>
      ) : (
        <button 
          onClick={handleStop}
          className="flex items-center gap-2 text-red-500 hover:text-red-700 font-medium transition-colors"
        >
          <Square size={20} fill="currentColor" />
          <span className="text-sm">Stop</span>
        </button>
      )}
      
      {isPlaying && (
        <div className="flex gap-1 h-3 items-end">
          <div className="w-1 bg-indigo-500 animate-[bounce_1s_infinite] h-2"></div>
          <div className="w-1 bg-indigo-500 animate-[bounce_1.2s_infinite] h-3"></div>
          <div className="w-1 bg-indigo-500 animate-[bounce_0.8s_infinite] h-1"></div>
        </div>
      )}
    </div>
  );
};