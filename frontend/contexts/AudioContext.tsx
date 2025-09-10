import React, { createContext, useContext, useState, useRef, useCallback, ReactNode } from 'react';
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
  setVolume: (volume: number) => void; // Changed to sync for real-time
  seekTo: (position: number) => void; // Changed to sync for real-time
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

  // Create app directory if it doesn't exist
  const getOutputDirectory = useCallback(async (): Promise<string> => {
    const appDir = `${FileSystem.documentDirectory}Audio Acess/`;
    const dirInfo = await FileSystem.getInfoAsync(appDir);
    
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(appDir, { intermediates: true });
    }
    
    return appDir;
  }, []);

  const importAudio = useCallback(async (): Promise<void> => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const fileInfo = await FileSystem.getInfoAsync(asset.uri);
        
        // Get audio duration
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
  }, []);

  const playAudio = useCallback(async (audioFile: AudioFile): Promise<void> => {
    try {
      // Simple cleanup
      if (soundRef.current) {
        try {
          await soundRef.current.unloadAsync();
        } catch (e) {
          console.log('Cleanup error:', e);
        }
      }

      if (positionInterval.current) {
        clearInterval(positionInterval.current);
      }

      // Simple audio session setup
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });

      // Load and play
      const { sound } = await Audio.Sound.createAsync(
        { uri: audioFile.uri },
        { shouldPlay: true, volume: volume, isLooping: false }
      );
      
      soundRef.current = sound;
      setCurrentAudio(audioFile);
      setIsPlaying(true);

      // Get initial status
      const status = await sound.getStatusAsync();
      if (status.isLoaded) {
        setDuration(status.durationMillis || audioFile.duration);
      }

      // Simple position tracking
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
      }, 1000);

    } catch (error) {
      console.error('Error playing audio:', error);
      setIsPlaying(false);
      throw new Error('Erro ao reproduzir áudio.');
    }
  }, [volume]);

  const pauseAudio = useCallback(async (): Promise<void> => {
    try {
      if (soundRef.current) {
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
      }
    } catch (error) {
      console.error('Error pausing audio:', error);
    }
  }, []);

  const stopAudio = useCallback(async (): Promise<void> => {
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
  }, []);

  // Real-time volume control
  const setVolume = useCallback((newVolume: number): void => {
    const clampedVolume = Math.max(0.0, Math.min(1.0, newVolume));
    setVolumeState(clampedVolume);
    
    // Apply immediately if sound is playing
    if (soundRef.current) {
      soundRef.current.setVolumeAsync(clampedVolume).catch(() => {
        // Ignore errors for real-time updates
      });
    }
  }, []);

  // Real-time seek control
  const seekTo = useCallback((position: number): void => {
    setCurrentPosition(position);
    
    // Apply immediately if sound is loaded
    if (soundRef.current) {
      soundRef.current.setPositionAsync(position).catch(() => {
        // Ignore errors for real-time updates
      });
    }
  }, []);

  const removeAudio = useCallback((audioId: string): void => {
    setAudioFiles(prev => prev.filter(audio => audio.id !== audioId));
    if (currentAudio?.id === audioId) {
      stopAudio();
      setCurrentAudio(null);
    }
  }, [currentAudio, stopAudio]);

  const clearAllAudio = useCallback((): void => {
    stopAudio();
    setAudioFiles([]);
    setCurrentAudio(null);
  }, [stopAudio]);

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