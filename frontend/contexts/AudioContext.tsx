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
  setVolume: (volume: number) => Promise<void>;
  seekTo: (position: number) => Promise<void>;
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
  };

  const playAudio = async (audioFile: AudioFile): Promise<void> => {
    try {
      // Stop and cleanup current audio if playing
      if (soundRef.current) {
        try {
          await soundRef.current.unloadAsync();
        } catch (unloadError) {
          console.log('Error unloading previous sound:', unloadError);
        }
        soundRef.current = null;
      }

      if (positionInterval.current) {
        clearInterval(positionInterval.current);
        positionInterval.current = null;
      }

      // Reset states
      setIsPlaying(false);
      setCurrentPosition(0);
      setDuration(0);

      // Configure audio session
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false, // Changed to false to prevent conflicts
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false, // Changed to false to prevent conflicts
        playThroughEarpieceAndroid: false,
      });

      // Load the new audio
      console.log('Loading audio:', audioFile.name);
      const { sound } = await Audio.Sound.createAsync(
        { uri: audioFile.uri },
        { shouldPlay: false, volume: volume }
      );
      
      soundRef.current = sound;
      setCurrentAudio(audioFile);

      // Wait a moment for the sound to fully load
      await new Promise(resolve => setTimeout(resolve, 100));

      // Check if sound is loaded before playing
      const status = await sound.getStatusAsync();
      if (status.isLoaded) {
        setDuration(status.durationMillis || audioFile.duration);
        
        // Start playing
        await sound.playAsync();
        setIsPlaying(true);
        console.log('Audio started playing:', audioFile.name);

        // Update position every second
        positionInterval.current = setInterval(async () => {
          if (soundRef.current) {
            try {
              const currentStatus = await soundRef.current.getStatusAsync();
              if (currentStatus.isLoaded) {
                setCurrentPosition(currentStatus.positionMillis || 0);
                
                if (currentStatus.didJustFinish) {
                  setIsPlaying(false);
                  setCurrentPosition(0);
                  if (positionInterval.current) {
                    clearInterval(positionInterval.current);
                    positionInterval.current = null;
                  }
                  console.log('Audio finished playing');
                }
              }
            } catch (statusError) {
              console.log('Error getting audio status:', statusError);
            }
          }
        }, 500); // Reduced interval to 500ms for smoother updates

      } else {
        throw new Error('Audio failed to load properly');
      }

    } catch (error) {
      console.error('Error playing audio:', error);
      setIsPlaying(false);
      setCurrentAudio(null);
      throw new Error('Erro ao reproduzir áudio. Tente novamente.');
    }
  };

  const pauseAudio = async (): Promise<void> => {
    try {
      if (soundRef.current) {
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
        
        if (positionInterval.current) {
          clearInterval(positionInterval.current);
          positionInterval.current = null;
        }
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
        
        if (positionInterval.current) {
          clearInterval(positionInterval.current);
          positionInterval.current = null;
        }
      }
    } catch (error) {
      console.error('Error stopping audio:', error);
    }
  };

  const setVolume = async (newVolume: number): Promise<void> => {
    try {
      // Ensure volume is within valid range (0.0 - 1.0)
      const clampedVolume = Math.max(0.0, Math.min(1.0, newVolume));
      setVolumeState(clampedVolume);
      if (soundRef.current) {
        await soundRef.current.setVolumeAsync(clampedVolume);
      }
    } catch (error) {
      console.error('Error setting volume:', error);
    }
  };

  const seekTo = async (position: number): Promise<void> => {
    try {
      if (soundRef.current) {
        // Check if sound is loaded before seeking
        const status = await soundRef.current.getStatusAsync();
        if (status.isLoaded) {
          await soundRef.current.setPositionAsync(position);
          setCurrentPosition(position);
        } else {
          console.log('Cannot seek: audio not loaded');
        }
      }
    } catch (error) {
      console.error('Error seeking audio:', error);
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