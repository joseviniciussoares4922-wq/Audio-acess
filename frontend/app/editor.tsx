import React, { useState, useEffect } from 'react';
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
  const [selectedAudioId] = useState(params.audioId as string);
  const [editorVolume, setEditorVolume] = useState(1.0);
  const [displayVolume, setDisplayVolume] = useState(100); // For display purposes (0-200%)
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [audioProcessor] = useState(new AudioProcessor());
  const [isProcessing, setIsProcessing] = useState(false);
  const [exportFormat, setExportFormat] = useState<'wav' | 'mp3' | 'flac' | 'aac'>('wav');

  const selectedAudio = audioFiles.find(audio => audio.id === selectedAudioId);

  useEffect(() => {
    if (selectedAudio && selectedAudio.duration) {
      setTrimEnd(selectedAudio.duration);
    }
    // Initialize display volume
    setDisplayVolume(Math.round(editorVolume * 100));
  }, [selectedAudio, editorVolume]);

  const handlePlayPause = async () => {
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
  };

  const handleVolumeChange = (newVolumePercent: number) => {
    // Update display immediately for smooth UI
    setDisplayVolume(newVolumePercent);
    setEditorVolume(Math.min(1.0, newVolumePercent / 100));
  };

  const handleVolumeChangeComplete = async (finalVolumePercent: number) => {
    try {
      // Apply final volume change when user stops dragging - this prevents stuttering
      const actualVolume = Math.min(1.0, finalVolumePercent / 100);
      await setVolume(actualVolume);
      console.log(`Volume applied: ${finalVolumePercent}%`);
    } catch (error) {
      console.log('Error setting final volume in editor:', error);
    }
  };

  const handleSeek = async (position: number) => {
    if (selectedAudio) {
      // Don't restrict seek to trim bounds - let user navigate freely
      await seekTo(position);
    }
  };

  const handleTrimStartChange = (value: number) => {
    // Allow trim start from 0 and ensure it's less than trim end
    const newStart = Math.max(0, Math.min(value, trimEnd - 1000)); // Min 1 second difference, can start from 0
    setTrimStart(newStart);
    console.log(`Trim start set to: ${formatTime(newStart)}`);
  };

  const handleTrimEndChange = (value: number) => {
    // Ensure trim end is greater than trim start
    const newEnd = Math.max(trimStart + 1000, Math.min(value, selectedAudio?.duration || 0)); // Min 1 second difference
    setTrimEnd(newEnd);
    console.log(`Trim end set to: ${formatTime(newEnd)}`);
  };

  const handleApplyVolumeBoost = async () => {
    if (!selectedAudio) return;
    
    try {
      setIsProcessing(true);
      const processedUri = await audioProcessor.adjustVolume(selectedAudio.uri, editorVolume * 2);
      
      Alert.alert(
        'Sucesso',
        'Volume aumentado com sucesso!',
        [
          {
            text: 'OK',
            onPress: () => {
              // Update the audio file with processed version
              console.log('Volume boosted audio saved:', processedUri);
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao processar áudio: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApplyTrim = async () => {
    if (!selectedAudio) return;
    
    try {
      setIsProcessing(true);
      
      // Validate trim values
      if (trimStart >= trimEnd) {
        Alert.alert('Erro', 'O ponto inicial deve ser menor que o ponto final.');
        return;
      }
      
      if (trimEnd - trimStart < 1000) {
        Alert.alert('Erro', 'O áudio deve ter pelo menos 1 segundo de duração.');
        return;
      }
      
      console.log(`Applying trim: ${formatTime(trimStart)} to ${formatTime(trimEnd)}`);
      const processedUri = await audioProcessor.trimAudio(selectedAudio.uri, trimStart, trimEnd);
      
      Alert.alert(
        'Sucesso',
        `Áudio cortado com sucesso!\nDe ${formatTime(trimStart)} até ${formatTime(trimEnd)}`,
        [
          {
            text: 'OK',
            onPress: () => {
              console.log('Trimmed audio saved:', processedUri);
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao cortar áudio: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportAudio = async () => {
    if (!selectedAudio) return;
    
    // Request filename from user
    Alert.prompt(
      'Nome do Arquivo',
      'Digite o nome para o arquivo exportado:',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Exportar',
          onPress: async (filename) => {
            if (!filename || filename.trim() === '') {
              Alert.alert('Erro', 'Por favor, digite um nome válido para o arquivo.');
              return;
            }
            
            try {
              setIsProcessing(true);
              const exportedUri = await audioProcessor.exportAudio(selectedAudio.uri, exportFormat, filename.trim());
              
              Alert.alert(
                'Sucesso',
                `Áudio "${filename}" exportado em formato ${exportFormat.toUpperCase()}!`,
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      console.log('Exported audio saved:', exportedUri);
                    }
                  }
                ]
              );
            } catch (error) {
              Alert.alert('Erro', 'Erro ao exportar áudio: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
            } finally {
              setIsProcessing(false);
            }
          }
        }
      ],
      'plain-text',
      selectedAudio.name.split('.')[0] // Default to original filename without extension
    );
  };

  const formatTime = (milliseconds: number): string => {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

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
                fontSize === 'small' && styles.smallFontSize,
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
                fontSize === 'small' && styles.smallFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityLabel={`Editando: ${selectedAudio.name}`}
            >
              {selectedAudio.name}
            </Text>
            <Text
              style={[
                styles.audioDetails,
                fontSize === 'large' && styles.largeFontSize,
                fontSize === 'small' && styles.smallFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityLabel={`Duração: ${formatTime(selectedAudio.duration)}, Formato: ${selectedAudio.format}`}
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
              <Text
                style={[
                  styles.timeText,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityLabel={`Posição atual: ${formatTime(currentPosition)}`}
              >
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
              
              <Text
                style={[
                  styles.timeText,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityLabel={`Duração total: ${formatTime(duration || selectedAudio.duration)}`}
              >
                {formatTime(duration || selectedAudio.duration)}
              </Text>
            </View>
          </View>

          {/* Volume Control */}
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
              Controle de Volume
            </Text>
            
            <View style={styles.volumeContainer}>
              <Ionicons name="volume-low" size={20} color={isHighContrast ? '#ffffff' : '#b8b8b8'} />
              <Slider
                style={styles.volumeSlider}
                value={displayVolume}
                minimumValue={0}
                maximumValue={200}
                onValueChange={handleVolumeChange}
                onSlidingComplete={handleVolumeChangeComplete}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de volume"
                accessibilityHint="Deslize para ajustar o volume de 0 a 200%"
                accessibilityValue={{ text: `${Math.round(displayVolume)}%` }}
              />
              <Ionicons name="volume-high" size={20} color={isHighContrast ? '#ffffff' : '#b8b8b8'} />
            </View>
            
            <Text
              style={[
                styles.volumeText,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityLabel={`Volume atual: ${Math.round(displayVolume)}%`}
            >
              Volume: {Math.round(displayVolume)}% {displayVolume > 100 && '(Amplificado)'}
            </Text>
            
            <AccessibleButton
              title="Aplicar Aumento de Volume"
              onPress={handleApplyVolumeBoost}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Aplicar aumento permanente de volume ao áudio"
              accessibilityHint="Aumenta o volume do arquivo de áudio permanentemente"
              icon={<Ionicons name="trending-up" size={20} color="#ffffff" />}
              style={styles.actionButton}
            />
          </View>

          {/* Trim Controls */}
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
              Cortar Áudio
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
                  accessibilityLabel="Definir ponto de início do corte"
                  accessibilityHint="Deslize para definir onde o áudio deve começar"
                  accessibilityValue={{ text: formatTime(trimStart) }}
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
                  accessibilityValue={{ text: formatTime(trimEnd) }}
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

          {/* Export Section */}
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
              disabled={isProcessing}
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
  volumeText: {
    fontSize: 16,
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 16,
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
  smallFontSize: {
    fontSize: 14,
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