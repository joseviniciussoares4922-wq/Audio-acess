import React, { createContext, useContext, useState, ReactNode } from 'react';
import { useAudio } from './AudioContext';

interface AudioEffectsContextType {
  // Real-time effects settings
  realtimeVolume: number;
  realtimeLowFreq: number;
  realtimeMidFreq: number;
  realtimeHighFreq: number;
  realtimeNoiseReduction: number;
  
  // Effect application functions
  setRealtimeVolume: (volume: number) => Promise<void>;
  setRealtimeLowFreq: (freq: number) => void;
  setRealtimeMidFreq: (freq: number) => void;
  setRealtimeHighFreq: (freq: number) => void;
  setRealtimeNoiseReduction: (reduction: number) => void;
  
  // Reset functions
  resetAllEffects: () => Promise<void>;
}

const AudioEffectsContext = createContext<AudioEffectsContextType | undefined>(undefined);

interface AudioEffectsProviderProps {
  children: ReactNode;
}

export const AudioEffectsProvider: React.FC<AudioEffectsProviderProps> = ({ children }) => {
  const { setVolume } = useAudio();
  
  // Real-time effect states
  const [realtimeVolume, setRealtimeVolumeState] = useState(100); // 0-200%
  const [realtimeLowFreq, setRealtimeLowFreqState] = useState(0); // -10 to +10 dB
  const [realtimeMidFreq, setRealtimeMidFreqState] = useState(0);
  const [realtimeHighFreq, setRealtimeHighFreqState] = useState(0);
  const [realtimeNoiseReduction, setRealtimeNoiseReductionState] = useState(0); // 0-100%

  const setRealtimeVolume = async (volumePercent: number): Promise<void> => {
    try {
      setRealtimeVolumeState(volumePercent);
      
      // Apply immediately to current playback (convert to 0.0-1.0 range)
      const actualVolume = Math.min(1.0, volumePercent / 100);
      await setVolume(actualVolume);
    } catch (error) {
      console.log('Error applying realtime volume:', error);
    }
  };

  const setRealtimeLowFreq = (freq: number): void => {
    setRealtimeLowFreqState(freq);
    // In a real implementation, this would apply EQ effects to the audio
    console.log(`Real-time Low Frequency adjustment: ${freq} dB`);
  };

  const setRealtimeMidFreq = (freq: number): void => {
    setRealtimeMidFreqState(freq);
    console.log(`Real-time Mid Frequency adjustment: ${freq} dB`);
  };

  const setRealtimeHighFreq = (freq: number): void => {
    setRealtimeHighFreqState(freq);
    console.log(`Real-time High Frequency adjustment: ${freq} dB`);
  };

  const setRealtimeNoiseReduction = (reduction: number): void => {
    setRealtimeNoiseReductionState(reduction);
    console.log(`Real-time Noise Reduction: ${reduction}%`);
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
      
      console.log('All real-time effects reset');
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