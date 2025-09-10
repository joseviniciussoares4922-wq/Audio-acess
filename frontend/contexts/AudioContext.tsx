import React, { createContext, useContext, useState, useRef, ReactNode } from 'react';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';

interface AudioFile {
  id: string;
  name: string;
  uri: string;
  duration: number;
  size: number;
  format: string;
}

interface AudioContextType {
  currentAudio: AudioFile | null;
  audioFiles: AudioFile[];
  isPlaying: boolean;
  currentPosition: number;
  duration: number;
  volume: number;
  importAudio: () => Promise<void>;
  playAudio: (audioFile: AudioFile) => Promise<void>;
  pauseAudio: () => Promise<void>;
  stopAudio: () => Promise<void>;
  setVolume: (volume: number) => void;
  seekTo: (position: number) => void;
  removeAudio: (audioId: string) => void;
  clearAllAudio: () => void;
  getOutputDirectory: () => Promise<string>;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

interface AudioProviderProps {
  children: ReactNode;
}

export const AudioProvider: React.FC<AudioProviderProps> = ({ children }) => {
  const [currentAudio, setCurrentAudio] = useState<AudioFile | null>(null);
  const [audioFiles, setAudioFiles] = useState<AudioFile[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1.0);
  
  const soundRef = useRef<Audio.Sound | null>(null);
  const positionInterval = useRef<NodeJS.Timeout | null>(null);

  const getOutputDirectory = async (): Promise<string> => {
    const appDir = `${FileSystem.documentDirectory}Audio Acess/`;
    const dirInfo = await FileSystem.getInfoAsync(appDir);
    
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(appDir, { intermediates: true });
    }
    
    return appDir;
  };

  const importAudio = async (): Promise<void> => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const fileInfo = await FileSystem.getInfoAsync(asset.uri);
        
        const { sound } = await Audio.Sound.createAsync({ uri: asset.uri });
        const status = await sound.getStatusAsync();
        let audioDuration = 0;
        
        if (status.isLoaded) {
          audioDuration = status.durationMillis || 0;
        }
        
        await sound.unloadAsync();

        const audioFile: AudioFile = {
          id: Date.now().toString(),
          name: asset.name,
          uri: asset.uri,
          duration: audioDuration,
          size: fileInfo.size || 0,
          format: asset.name.split('.').pop() || 'unknown',
        };

        setAudioFiles(prev => [...prev, audioFile]);
      }
    } catch (error) {
      console.error('Error importing audio:', error);
      throw new Error('Erro ao importar áudio. Verifique se o arquivo é um formato válido.');
    }
  };

  const playAudio = async (audioFile: AudioFile): Promise<void> => {
    try {
      if (soundRef.current) {
        try {
          await soundRef.current.unloadAsync();
        } catch (e) {
          // Ignore cleanup errors
        }
      }

      if (positionInterval.current) {
        clearInterval(positionInterval.current);
      }

      // Enhanced audio configuration for headphones
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
        interruptionModeIOS: Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX,
        interruptionModeAndroid: Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX,
      });

      const { sound } = await Audio.Sound.createAsync(
        { uri: audioFile.uri },
        { 
          shouldPlay: true, 
          volume: volume,
          rate: 1.0,
          shouldCorrectPitch: true
        }
      );
      
      soundRef.current = sound;
      setCurrentAudio(audioFile);
      setIsPlaying(true);

      const status = await sound.getStatusAsync();
      if (status.isLoaded) {
        setDuration(status.durationMillis || audioFile.duration);
      }

      positionInterval.current = setInterval(async () => {
        if (soundRef.current) {
          try {
            const currentStatus = await soundRef.current.getStatusAsync();
            if (currentStatus.isLoaded && !currentStatus.didJustFinish) {
              setCurrentPosition(currentStatus.positionMillis || 0);
            } else if (currentStatus.didJustFinish) {
              setIsPlaying(false);
              setCurrentPosition(0);
              if (positionInterval.current) {
                clearInterval(positionInterval.current);
              }
            }
          } catch (e) {
            // Ignore status errors
          }
        }
      }, 500);

    } catch (error) {
      console.error('Error playing audio:', error);
      setIsPlaying(false);
      throw new Error('Erro ao reproduzir áudio.');
    }
  };

  const pauseAudio = async (): Promise<void> => {
    try {
      if (soundRef.current) {
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
      }
    } catch (error) {
      console.error('Error pausing audio:', error);
    }
  };

  const stopAudio = async (): Promise<void> => {
    try {
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        setIsPlaying(false);
        setCurrentPosition(0);
      }
      
      if (positionInterval.current) {
        clearInterval(positionInterval.current);
      }
    } catch (error) {
      console.error('Error stopping audio:', error);
    }
  };

  // SIMPLE volume control - no loops
  const setVolume = (newVolume: number): void => {
    const clampedVolume = Math.max(0.0, Math.min(1.0, newVolume));
    setVolumeState(clampedVolume);
    
    if (soundRef.current) {
      soundRef.current.setVolumeAsync(clampedVolume).catch(() => {
        // Ignore errors
      });
    }
  };

  // SIMPLE seek control - no loops
  const seekTo = (position: number): void => {
    setCurrentPosition(position);
    
    if (soundRef.current) {
      soundRef.current.setPositionAsync(position).catch(() => {
        // Ignore errors
      });
    }
  };

  const removeAudio = (audioId: string): void => {
    setAudioFiles(prev => prev.filter(audio => audio.id !== audioId));
    if (currentAudio?.id === audioId) {
      stopAudio();
      setCurrentAudio(null);
    }
  };

  const clearAllAudio = (): void => {
    stopAudio();
    setAudioFiles([]);
    setCurrentAudio(null);
  };

  const value: AudioContextType = {
    currentAudio,
    audioFiles,
    isPlaying,
    currentPosition,
    duration,
    volume,
    importAudio,
    playAudio,
    pauseAudio,
    stopAudio,
    setVolume,
    seekTo,
    removeAudio,
    clearAllAudio,
    getOutputDirectory,
  };

  return (
    <AudioContext.Provider value={value}>
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = (): AudioContextType => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};