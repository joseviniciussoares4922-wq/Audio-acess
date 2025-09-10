import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAudio } from '../contexts/AudioContext';
import { AccessibleButton } from '../components/AccessibleButton';
import { Ionicons } from '@expo/vector-icons';
import { AudioProcessor } from '../utils/AudioProcessor';

const AudioEditorScreen: React.FC = () => {
  const { isHighContrast, fontSize } = useAccessibility();
  const { audioFiles, currentAudio, isPlaying, playAudio, pauseAudio, stopAudio, volume, setVolume, seekTo, currentPosition, duration } = useAudio();
  const params = useLocalSearchParams();
  
  // Stable state management
  const [selectedAudioId] = useState(params.audioId as string);
  const [displayVolume, setDisplayVolume] = useState(100);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [exportFormat, setExportFormat] = useState<'wav' | 'mp3' | 'flac' | 'aac'>('wav');
  const [customFileName, setCustomFileName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Stable audio processor instance
  const audioProcessor = useMemo(() => new AudioProcessor(), []);

  // Memoize selected audio to prevent re-renders
  const selectedAudio = useMemo(() => 
    audioFiles.find(audio => audio.id === selectedAudioId), 
    [audioFiles, selectedAudioId]
  );

  // Initialize values
  useEffect(() => {
    if (selectedAudio) {
      setTrimEnd(selectedAudio.duration);
      setCustomFileName(selectedAudio.name.split('.')[0]);
      setDisplayVolume(Math.round(volume * 100));
    }
  }, [selectedAudio, volume]);

  // Stable callbacks to prevent UI trembling
  const handlePlayPause = useCallback(async () => {
    try {
      if (!selectedAudio) return;
      
      if (isPlaying && currentAudio?.id === selectedAudio.id) {
        await pauseAudio();
      } else {
        await playAudio(selectedAudio);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao reproduzir áudio');
    }
  }, [selectedAudio, isPlaying, currentAudio, playAudio, pauseAudio]);

  // Real-time volume control without UI shake
  const handleVolumeChange = useCallback((newVolume: number) => {
    const actualVolume = Math.min(1.0, newVolume / 100);
    setDisplayVolume(newVolume);
    setVolume(actualVolume); // Apply immediately in real-time
  }, [setVolume]);

  // Real-time seek without UI shake  
  const handleSeek = useCallback((position: number) => {
    if (selectedAudio && position >= 0 && position <= (duration || selectedAudio.duration)) {
      seekTo(position); // Apply immediately in real-time
    }
  }, [selectedAudio, duration, seekTo]);

  // Stable trim controls
  const handleTrimStartChange = useCallback((value: number) => {
    const newStart = Math.max(0, Math.min(value, trimEnd - 1000));
    setTrimStart(newStart);
  }, [trimEnd]);

  const handleTrimEndChange = useCallback((value: number) => {
    const maxDuration = selectedAudio?.duration || 0;
    const newEnd = Math.max(trimStart + 1000, Math.min(value, maxDuration));
    setTrimEnd(newEnd);
  }, [trimStart, selectedAudio]);

  const handleApplyTrim = useCallback(async () => {
    if (!selectedAudio) return;
    
    if (trimStart >= trimEnd) {
      Alert.alert('Erro', 'O ponto inicial deve ser menor que o ponto final.');
      return;
    }
    
    if (trimEnd - trimStart < 1000) {
      Alert.alert('Erro', 'O áudio deve ter pelo menos 1 segundo de duração.');
      return;
    }
    
    try {
      setIsProcessing(true);
      const processedUri = await audioProcessor.trimAudio(selectedAudio.uri, trimStart, trimEnd);
      
      Alert.alert(
        'Sucesso',
        `Áudio cortado com sucesso!\nDe ${formatTime(trimStart)} até ${formatTime(trimEnd)}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao cortar áudio');
    } finally {
      setIsProcessing(false);
    }
  }, [selectedAudio, trimStart, trimEnd, audioProcessor]);

  const handleExportAudio = useCallback(async () => {
    if (!selectedAudio || !customFileName.trim()) {
      Alert.alert('Erro', 'Por favor, digite um nome válido para o arquivo.');
      return;
    }
    
    try {
      setIsProcessing(true);
      const exportedUri = await audioProcessor.exportAudio(selectedAudio.uri, exportFormat, customFileName.trim());
      
      Alert.alert(
        'Sucesso',
        `Áudio "${customFileName}" exportado como ${exportFormat.toUpperCase()}!`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao exportar áudio');
    } finally {
      setIsProcessing(false);
    }
  }, [selectedAudio, customFileName, exportFormat, audioProcessor]);

  // Stable time formatting
  const formatTime = useCallback((milliseconds: number): string => {
    if (isNaN(milliseconds) || milliseconds < 0) return '0:00';
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, []);

  if (!selectedAudio) {
    return (
      <SafeAreaView style={[styles.container, isHighContrast && styles.highContrastContainer]}>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, isHighContrast && styles.highContrastText]}>
            Áudio não encontrado
          </Text>
          <AccessibleButton
            title="Voltar"
            onPress={() => router.back()}
            variant="secondary"
            accessibilityLabel="Voltar para tela inicial"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, isHighContrast && styles.highContrastContainer]}>
      <StatusBar style={isHighContrast ? 'light' : 'auto'} />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <AccessibleButton
              title="Voltar"
              onPress={() => router.back()}
              variant="secondary"
              accessibilityLabel="Voltar para tela inicial"
              icon={<Ionicons name="arrow-back" size={20} color="#ffffff" />}
              style={styles.backButton}
            />
            
            <Text
              style={[
                styles.title,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Editor de Áudio
            </Text>
          </View>

          {/* Audio Info */}
          <View style={[styles.audioInfoSection, isHighContrast && styles.highContrastBorder]}>
            <Text
              style={[
                styles.audioName,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
            >
              {selectedAudio.name}
            </Text>
            <Text
              style={[
                styles.audioDetails,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
            >
              {formatTime(selectedAudio.duration)} • {selectedAudio.format.toUpperCase()}
            </Text>
          </View>

          {/* Playback Controls */}
          <View style={styles.playbackSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Controles de Reprodução
            </Text>
            
            <View style={styles.playbackControls}>
              <AccessibleButton
                title={isPlaying && currentAudio?.id === selectedAudio.id ? 'Pausar' : 'Reproduzir'}
                onPress={handlePlayPause}
                variant="primary"
                accessibilityLabel={`${isPlaying && currentAudio?.id === selectedAudio.id ? 'Pausar' : 'Reproduzir'} ${selectedAudio.name}`}
                icon={
                  <Ionicons
                    name={isPlaying && currentAudio?.id === selectedAudio.id ? 'pause' : 'play'}
                    size={20}
                    color="#ffffff"
                  />
                }
                style={styles.playButton}
              />
              
              <AccessibleButton
                title="Parar"
                onPress={stopAudio}
                variant="danger"
                accessibilityLabel="Parar reprodução"
                icon={<Ionicons name="stop" size={20} color="#ffffff" />}
                style={styles.stopButton}
              />
            </View>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <Text style={[styles.timeText, isHighContrast && styles.highContrastText]}>
                {formatTime(currentPosition)}
              </Text>
              
              <Slider
                style={styles.progressSlider}
                value={currentPosition}
                minimumValue={0}
                maximumValue={duration || selectedAudio.duration}
                onValueChange={handleSeek}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de posição do áudio"
                accessibilityHint="Deslize para navegar no áudio"
              />
              
              <Text style={[styles.timeText, isHighContrast && styles.highContrastText]}>
                {formatTime(duration || selectedAudio.duration)}
              </Text>
            </View>
          </View>

          {/* Volume Control - Real Time */}
          <View style={styles.volumeSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Volume em Tempo Real: {displayVolume}%
            </Text>
            
            <View style={styles.volumeContainer}>
              <Ionicons name="volume-low" size={20} color={isHighContrast ? '#ffffff' : '#b8b8b8'} />
              <Slider
                style={styles.volumeSlider}
                value={displayVolume}
                minimumValue={0}
                maximumValue={200}
                onValueChange={handleVolumeChange}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de volume em tempo real"
                accessibilityHint="Deslize para ajustar o volume instantaneamente"
              />
              <Ionicons name="volume-high" size={20} color={isHighContrast ? '#ffffff' : '#b8b8b8'} />
            </View>
            
            {displayVolume > 100 && (
              <Text style={[styles.amplifiedText, isHighContrast && styles.highContrastText]}>
                Volume Amplificado
              </Text>
            )}
          </View>

          {/* Trim Controls - Working from 0 */}
          <View style={styles.trimSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Cortar Áudio (Funciona do Zero)
            </Text>
            
            <View style={styles.trimContainer}>
              <View style={styles.trimControl}>
                <Text
                  style={[
                    styles.trimLabel,
                    fontSize === 'large' && styles.largeFontSize,
                    isHighContrast && styles.highContrastText,
                  ]}
                  accessible={true}
                >
                  Início: {formatTime(trimStart)}
                </Text>
                <Slider
                  style={styles.trimSlider}
                  value={trimStart}
                  minimumValue={0}
                  maximumValue={selectedAudio.duration}
                  onValueChange={handleTrimStartChange}
                  minimumTrackTintColor="#4a90e2"
                  maximumTrackTintColor="#6c757d"
                  thumbStyle={{ backgroundColor: '#4a90e2' }}
                  accessible={true}
                  accessibilityLabel="Definir ponto de início do corte (pode ser zero)"
                  accessibilityHint="Deslize para definir onde o áudio deve começar"
                />
              </View>
              
              <View style={styles.trimControl}>
                <Text
                  style={[
                    styles.trimLabel,
                    fontSize === 'large' && styles.largeFontSize,
                    isHighContrast && styles.highContrastText,
                  ]}
                  accessible={true}
                >
                  Fim: {formatTime(trimEnd)}
                </Text>
                <Slider
                  style={styles.trimSlider}
                  value={trimEnd}
                  minimumValue={0}
                  maximumValue={selectedAudio.duration}
                  onValueChange={handleTrimEndChange}
                  minimumTrackTintColor="#4a90e2"
                  maximumTrackTintColor="#6c757d"
                  thumbStyle={{ backgroundColor: '#4a90e2' }}
                  accessible={true}
                  accessibilityLabel="Definir ponto de fim do corte"
                  accessibilityHint="Deslize para definir onde o áudio deve terminar"
                />
              </View>
            </View>
            
            <AccessibleButton
              title="Aplicar Corte"
              onPress={handleApplyTrim}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Aplicar corte ao áudio"
              accessibilityHint={`Cortar áudio de ${formatTime(trimStart)} até ${formatTime(trimEnd)}`}
              icon={<Ionicons name="cut" size={20} color="#ffffff" />}
              style={styles.actionButton}
            />
          </View>

          {/* Export Section with Custom Name */}
          <View style={styles.exportSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Exportar Áudio
            </Text>
            
            <TextInput
              style={[
                styles.fileNameInput,
                isHighContrast && styles.highContrastBorder,
                isHighContrast && styles.highContrastText,
              ]}
              value={customFileName}
              onChangeText={setCustomFileName}
              placeholder="Nome do arquivo"
              placeholderTextColor={isHighContrast ? '#cccccc' : '#888888'}
              accessible={true}
              accessibilityLabel="Nome do arquivo para exportação"
            />
            
            <View style={styles.formatSelection}>
              {(['wav', 'mp3', 'flac', 'aac'] as const).map((format) => (
                <AccessibleButton
                  key={format}
                  title={format.toUpperCase()}
                  onPress={() => setExportFormat(format)}
                  variant={exportFormat === format ? 'primary' : 'secondary'}
                  accessibilityLabel={`Selecionar formato ${format.toUpperCase()}`}
                  accessibilityState={{ selected: exportFormat === format }}
                  style={styles.formatButton}
                />
              ))}
            </View>
            
            <AccessibleButton
              title={`Exportar como ${exportFormat.toUpperCase()}`}
              onPress={handleExportAudio}
              variant="primary"
              disabled={isProcessing || !customFileName.trim()}
              accessibilityLabel={`Exportar áudio no formato ${exportFormat.toUpperCase()}`}
              icon={<Ionicons name="download" size={20} color="#ffffff" />}
              style={styles.exportButton}
            />
          </View>

          {isProcessing && (
            <View style={styles.processingIndicator}>
              <Text
                style={[
                  styles.processingText,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityLabel="Processando áudio, aguarde"
              >
                Processando áudio...
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default AudioEditorScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  highContrastContainer: {
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  
  // Error state
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 20,
  },
  
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    marginRight: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 36,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  
  // Audio info
  audioInfoSection: {
    backgroundColor: '#2d2d44',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  audioName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  audioDetails: {
    fontSize: 14,
    color: '#b8b8b8',
  },
  
  // Sections
  playbackSection: {
    marginBottom: 32,
  },
  volumeSection: {
    marginBottom: 32,
  },
  trimSection: {
    marginBottom: 32,
  },
  exportSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  
  // Playback controls
  playbackControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  playButton: {
    flex: 1,
    maxWidth: 150,
  },
  stopButton: {
    flex: 1,
    maxWidth: 150,
  },
  
  // Progress
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressSlider: {
    flex: 1,
    height: 40,
  },
  timeText: {
    fontSize: 14,
    color: '#b8b8b8',
    minWidth: 50,
    textAlign: 'center',
  },
  
  // Volume
  volumeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  volumeSlider: {
    flex: 1,
    height: 40,
  },
  amplifiedText: {
    fontSize: 14,
    color: '#f39c12',
    textAlign: 'center',
    fontWeight: '600',
  },
  
  // Trim
  trimContainer: {
    marginBottom: 16,
  },
  trimControl: {
    marginBottom: 16,
  },
  trimLabel: {
    fontSize: 16,
    color: '#ffffff',
    marginBottom: 8,
  },
  trimSlider: {
    height: 40,
  },
  
  // Export
  fileNameInput: {
    backgroundColor: '#2d2d44',
    color: '#ffffff',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#444444',
  },
  formatSelection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  formatButton: {
    flex: 1,
    minWidth: 70,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
  },
  exportButton: {
    marginTop: 8,
  },
  
  // Actions
  actionButton: {
    marginTop: 8,
  },
  
  // Processing
  processingIndicator: {
    backgroundColor: '#2d2d44',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  processingText: {
    fontSize: 16,
    color: '#4a90e2',
    fontWeight: '500',
  },
  
  // Font sizes
  largeFontSize: {
    fontSize: 20,
  },
  
  // High contrast
  highContrastText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  highContrastBorder: {
    borderWidth: 1,
    borderColor: '#ffffff',
  },
});