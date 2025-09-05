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
} from 'react-native';
import Slider from '@react-native-community/slider';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAudio } from '../contexts/AudioContext';
import { useAudioEffects } from '../contexts/AudioEffectsContext';
import { AccessibleButton } from '../components/AccessibleButton';
import { Ionicons } from '@expo/vector-icons';
import { AudioProcessor } from '../utils/AudioProcessor';

const AdvancedAudioScreen: React.FC = () => {
  const { isHighContrast, fontSize } = useAccessibility();
  const { audioFiles, currentAudio, isPlaying, playAudio, pauseAudio, stopAudio, seekTo, currentPosition, duration } = useAudio();
  const { 
    realtimeVolume, realtimeLowFreq, realtimeMidFreq, realtimeHighFreq, realtimeNoiseReduction,
    setRealtimeVolume, setRealtimeLowFreq, setRealtimeMidFreq, setRealtimeHighFreq, setRealtimeNoiseReduction,
    resetAllEffects
  } = useAudioEffects();
  
  const params = useLocalSearchParams();
  const [selectedAudioId] = useState(params.audioId as string);
  const [audioProcessor] = useState(new AudioProcessor());
  const [isProcessing, setIsProcessing] = useState(false);
  const [exportFormat, setExportFormat] = useState<'wav' | 'mp3' | 'flac' | 'aac'>('wav');

  const selectedAudio = audioFiles.find(audio => audio.id === selectedAudioId);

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

  const handleSeek = async (position: number) => {
    if (selectedAudio) {
      await seekTo(position);
    }
  };

  const handleApplyEqualizer = async () => {
    if (!selectedAudio) return;
    
    try {
      setIsProcessing(true);
      const processedUri = await audioProcessor.adjustFrequency(
        selectedAudio.uri,
        realtimeLowFreq,
        realtimeMidFreq,
        realtimeHighFreq
      );
      
      Alert.alert(
        'Sucesso',
        'Equalização aplicada com sucesso!',
        [
          {
            text: 'OK',
            onPress: () => {
              console.log('Equalized audio saved:', processedUri);
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao aplicar equalização: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApplyNoiseReduction = async () => {
    if (!selectedAudio) return;
    
    try {
      setIsProcessing(true);
      const processedUri = await audioProcessor.reduceNoise(selectedAudio.uri);
      
      Alert.alert(
        'Sucesso',
        'Redução de ruído aplicada com sucesso!',
        [
          {
            text: 'OK',
            onPress: () => {
              console.log('Noise reduced audio saved:', processedUri);
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao reduzir ruído: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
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

  const handleApplyVolumeEffect = async () => {
    try {
      await applyVolumeChange();
      Alert.alert('Sucesso', `Volume aplicado: ${Math.round(realtimeVolume)}%`);
    } catch (error) {
      Alert.alert('Erro', 'Erro ao aplicar volume');
    }
  };

  const formatTime = (milliseconds: number): string => {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatFrequency = (value: number): string => {
    return value > 0 ? `+${value} dB` : `${value} dB`;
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
            accessibilityLabel="Voltar para tela anterior"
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
              accessibilityLabel="Voltar para tela anterior"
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
              Processamento Avançado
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
              accessibilityLabel={`Processando: ${selectedAudio.name}`}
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
              accessibilityLabel={`Formato: ${selectedAudio.format}`}
            >
              {selectedAudio.format.toUpperCase()}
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
              Volume em Tempo Real
            </Text>
            
            <View style={styles.volumeContainer}>
              <Ionicons name="volume-low" size={20} color={isHighContrast ? '#ffffff' : '#b8b8b8'} />
              <Slider
                style={styles.volumeSlider}
                value={realtimeVolume}
                minimumValue={0}
                maximumValue={200}
                onValueChange={setRealtimeVolume}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de volume em tempo real"
                accessibilityHint="Deslize para ajustar o volume de 0 a 200% em tempo real"
                accessibilityValue={{ text: `${Math.round(realtimeVolume)}%` }}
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
              accessibilityLabel={`Volume atual: ${Math.round(realtimeVolume)}%`}
            >
              Volume: {Math.round(realtimeVolume)}% {realtimeVolume > 100 && '(Amplificado)'}
            </Text>
            
            <AccessibleButton
              title="Aplicar Volume"
              onPress={handleApplyVolumeEffect}
              variant="primary"
              accessibilityLabel={`Aplicar volume de ${Math.round(realtimeVolume)}% ao áudio`}
              accessibilityHint="Aplica o volume configurado à reprodução atual"
              icon={<Ionicons name="volume-high" size={20} color="#ffffff" />}
              style={styles.applyVolumeButton}
            />
          </View>

          {/* Equalizer Section */}
          <View style={styles.equalizerSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Equalizador em Tempo Real
            </Text>
            
            <Text
              style={[
                styles.sectionDescription,
                fontSize === 'large' && styles.largeFontSize,
                fontSize === 'small' && styles.smallFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
            >
              Ajuste as frequências em tempo real enquanto o áudio toca.
            </Text>

            {/* Low Frequency */}
            <View style={styles.frequencyControl}>
              <Text
                style={[
                  styles.frequencyLabel,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                Graves (80-250 Hz): {formatFrequency(realtimeLowFreq)}
              </Text>
              <Slider
                style={styles.frequencySlider}
                value={realtimeLowFreq}
                minimumValue={-10}
                maximumValue={10}
                step={1}
                onValueChange={setRealtimeLowFreq}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de frequências graves em tempo real"
                accessibilityHint="Deslize para ajustar graves de -10 a +10 decibéis"
                accessibilityValue={{ text: formatFrequency(realtimeLowFreq) }}
              />
            </View>

            {/* Mid Frequency */}
            <View style={styles.frequencyControl}>
              <Text
                style={[
                  styles.frequencyLabel,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                Médios (250-4000 Hz): {formatFrequency(realtimeMidFreq)}
              </Text>
              <Slider
                style={styles.frequencySlider}
                value={realtimeMidFreq}
                minimumValue={-10}
                maximumValue={10}
                step={1}
                onValueChange={setRealtimeMidFreq}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de frequências médias em tempo real"
                accessibilityHint="Deslize para ajustar médios de -10 a +10 decibéis"
                accessibilityValue={{ text: formatFrequency(realtimeMidFreq) }}
              />
            </View>

            {/* High Frequency */}
            <View style={styles.frequencyControl}>
              <Text
                style={[
                  styles.frequencyLabel,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                Agudos (4000+ Hz): {formatFrequency(realtimeHighFreq)}
              </Text>
              <Slider
                style={styles.frequencySlider}
                value={realtimeHighFreq}
                minimumValue={-10}
                maximumValue={10}
                step={1}
                onValueChange={setRealtimeHighFreq}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de frequências agudas em tempo real"
                accessibilityHint="Deslize para ajustar agudos de -10 a +10 decibéis"
                accessibilityValue={{ text: formatFrequency(realtimeHighFreq) }}
              />
            </View>

            <AccessibleButton
              title="Aplicar Equalização"
              onPress={handleApplyEqualizer}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Aplicar configurações de equalização ao áudio"
              icon={<Ionicons name="musical-notes" size={20} color="#ffffff" />}
              style={styles.actionButton}
            />
          </View>

          {/* Noise Reduction Section */}
          <View style={styles.noiseSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Redução de Ruído em Tempo Real
            </Text>
            
            <Text
              style={[
                styles.sectionDescription,
                fontSize === 'large' && styles.largeFontSize,
                fontSize === 'small' && styles.smallFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
            >
              Ajuste a redução de ruído em tempo real durante a reprodução.
            </Text>

            <View style={styles.noiseControl}>
              <Text
                style={[
                  styles.noiseLabel,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                Intensidade: {Math.round(realtimeNoiseReduction)}%
              </Text>
              <Slider
                style={styles.noiseSlider}
                value={realtimeNoiseReduction}
                minimumValue={0}
                maximumValue={100}
                step={5}
                onValueChange={setRealtimeNoiseReduction}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de intensidade da redução de ruído em tempo real"
                accessibilityHint="Deslize para ajustar intensidade de 0 a 100 por cento"
                accessibilityValue={{ text: `${Math.round(realtimeNoiseReduction)} por cento` }}
              />
            </View>

            <AccessibleButton
              title="Aplicar Redução de Ruído"
              onPress={handleApplyNoiseReduction}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Aplicar redução de ruído ao áudio"
              accessibilityHint={`Redução com intensidade de ${Math.round(realtimeNoiseReduction)}%`}
              icon={<Ionicons name="remove-circle" size={20} color="#ffffff" />}
              style={styles.noiseButton}
            />
          </View>

          {/* Processing Presets */}
          <View style={styles.presetsSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Presets Rápidos
            </Text>
            
            <View style={styles.presetsGrid}>
              <AccessibleButton
                title="Voz Clara"
                onPress={() => {
                  setRealtimeLowFreq(-2);
                  setRealtimeMidFreq(3);
                  setRealtimeHighFreq(2);
                  setRealtimeNoiseReduction(60);
                }}
                variant="secondary"
                accessibilityLabel="Aplicar preset para voz clara"
                accessibilityHint="Otimiza para clareza de voz com aplicação em tempo real"
                icon={<Ionicons name="mic" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="Música"
                onPress={() => {
                  setRealtimeLowFreq(2);
                  setRealtimeMidFreq(0);
                  setRealtimeHighFreq(1);
                  setRealtimeNoiseReduction(20);
                }}
                variant="secondary"
                accessibilityLabel="Aplicar preset para música"
                accessibilityHint="Otimiza para reprodução musical com aplicação em tempo real"
                icon={<Ionicons name="musical-note" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
            </View>
            
            <View style={styles.presetsGrid}>
              <AccessibleButton
                title="Podcast"
                onPress={() => {
                  setRealtimeLowFreq(-3);
                  setRealtimeMidFreq(4);
                  setRealtimeHighFreq(1);
                  setRealtimeNoiseReduction(80);
                }}
                variant="secondary"
                accessibilityLabel="Aplicar preset para podcast"
                accessibilityHint="Otimiza para gravações de fala com aplicação em tempo real"
                icon={<Ionicons name="headset" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="Resetar Tudo"
                onPress={resetAllEffects}
                variant="danger"
                accessibilityLabel="Resetar todas as configurações"
                accessibilityHint="Restaura valores padrão e remove todos os efeitos"
                icon={<Ionicons name="refresh" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
            </View>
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
              Exportar Áudio Processado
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
              accessibilityLabel={`Exportar áudio processado no formato ${exportFormat.toUpperCase()}`}
              accessibilityHint="Salva o áudio com todas as modificações aplicadas"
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
                Processando áudio avançado...
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default AdvancedAudioScreen;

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
  equalizerSection: {
    marginBottom: 32,
  },
  noiseSection: {
    marginBottom: 32,
  },
  presetsSection: {
    marginBottom: 32,
  },
  exportSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#b8b8b8',
    marginBottom: 16,
    lineHeight: 20,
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
  applyVolumeButton: {
    marginTop: 8,
    marginBottom: 16,
  },
  
  // Equalizer
  frequencyControl: {
    marginBottom: 20,
  },
  frequencyLabel: {
    fontSize: 16,
    color: '#ffffff',
    marginBottom: 8,
  },
  frequencySlider: {
    height: 40,
  },
  
  // Noise reduction
  noiseControl: {
    marginBottom: 16,
  },
  noiseLabel: {
    fontSize: 16,
    color: '#ffffff',
    marginBottom: 8,
  },
  noiseSlider: {
    height: 40,
  },
  noiseButton: {
    marginTop: 8,
  },
  
  // Presets
  presetsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  presetButton: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 36,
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
    marginTop: 16,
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