import React, { createContext, useContext, useState, useRef, ReactNode } from 'react';
import { useAudio } from './AudioContext';

interface AudioEffectsContextType {
  // Real-time effects settings
  realtimeVolume: number;
  realtimeLowFreq: number;
  realtimeMidFreq: number;
  realtimeHighFreq: number;
  realtimeNoiseReduction: number;
  
  // Effect application functions
  setRealtimeVolume: (volume: number) => void;
  setRealtimeLowFreq: (freq: number) => void;
  setRealtimeMidFreq: (freq: number) => void;
  setRealtimeHighFreq: (freq: number) => void;
  setRealtimeNoiseReduction: (reduction: number) => void;
  
  // Apply changes manually to prevent audio stuttering
  applyVolumeChange: () => Promise<void>;
  
  // Reset functions
  resetAllEffects: () => Promise<void>;
}

const AudioEffectsContext = createContext<AudioEffectsContextType | undefined>(undefined);

interface AudioEffectsProviderProps {
  children: ReactNode;
}

export const AudioEffectsProvider: React.FC<AudioEffectsProviderProps> = ({ children }) => {
  const { setVolume } = useAudio();
  
  // Real-time effect states (UI only, not applied to audio immediately)
  const [realtimeVolume, setRealtimeVolumeState] = useState(100); // 0-200%
  const [realtimeLowFreq, setRealtimeLowFreqState] = useState(0); // -10 to +10 dB
  const [realtimeMidFreq, setRealtimeMidFreqState] = useState(0);
  const [realtimeHighFreq, setRealtimeHighFreqState] = useState(0);
  const [realtimeNoiseReduction, setRealtimeNoiseReductionState] = useState(0); // 0-100%

  // Simple setters that only update UI state
  const setRealtimeVolume = (volumePercent: number): void => {
    setRealtimeVolumeState(volumePercent);
    // Don't apply immediately to prevent stuttering
  };

  const applyVolumeChange = async (): Promise<void> => {
    try {
      const actualVolume = Math.min(1.0, realtimeVolume / 100);
      await setVolume(actualVolume);
      console.log(`Volume applied: ${realtimeVolume}%`);
    } catch (error) {
      console.log('Error applying volume change:', error);
    }
  };

  const setRealtimeLowFreq = (freq: number): void => {
    setRealtimeLowFreqState(freq);
    console.log(`Low Frequency set to: ${freq} dB (UI only)`);
  };

  const setRealtimeMidFreq = (freq: number): void => {
    setRealtimeMidFreqState(freq);
    console.log(`Mid Frequency set to: ${freq} dB (UI only)`);
  };

  const setRealtimeHighFreq = (freq: number): void => {
    setRealtimeHighFreqState(freq);
    console.log(`High Frequency set to: ${freq} dB (UI only)`);
  };

  const setRealtimeNoiseReduction = (reduction: number): void => {
    setRealtimeNoiseReductionState(reduction);
    console.log(`Noise Reduction set to: ${reduction}% (UI only)`);
  };

  const resetAllEffects = async (): Promise<void> => {
    try {
      setRealtimeVolumeState(100);
      setRealtimeLowFreqState(0);
      setRealtimeMidFreqState(0);
      setRealtimeHighFreqState(0);
      setRealtimeNoiseReductionState(0);
      
      // Reset volume to normal
      await setVolume(1.0);
      
      console.log('All effects reset to default');
    } catch (error) {
      console.log('Error resetting effects:', error);
    }
  };

  const value: AudioEffectsContextType = {
    realtimeVolume,
    realtimeLowFreq,
    realtimeMidFreq,
    realtimeHighFreq,
    realtimeNoiseReduction,
    setRealtimeVolume,
    setRealtimeLowFreq,
    setRealtimeMidFreq,
    setRealtimeHighFreq,
    setRealtimeNoiseReduction,
    applyVolumeChange,
    resetAllEffects,
  };

  return (
    <AudioEffectsContext.Provider value={value}>
      {children}
    </AudioEffectsContext.Provider>
  );
};

export const useAudioEffects = (): AudioEffectsContextType => {
  const context = useContext(AudioEffectsContext);
  if (!context) {
    throw new Error('useAudioEffects must be used within an AudioEffectsProvider');
  }
  return context;
};