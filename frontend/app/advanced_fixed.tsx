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

const AdvancedAudioScreen: React.FC = () => {
  const { isHighContrast, fontSize } = useAccessibility();
  const { audioFiles, currentAudio, isPlaying, playAudio, pauseAudio, stopAudio, seekTo, currentPosition, duration, volume, setVolume } = useAudio();
  
  const params = useLocalSearchParams();
  const [selectedAudioId] = useState(params.audioId as string);
  const [audioProcessor] = useState(new AudioProcessor());
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Simple states for UI only - no automatic application
  const [displayVolume, setDisplayVolume] = useState(100);
  const [lowFreq, setLowFreq] = useState(0);
  const [midFreq, setMidFreq] = useState(0);
  const [highFreq, setHighFreq] = useState(0);
  const [noiseReduction, setNoiseReduction] = useState(0);
  const [exportFormat, setExportFormat] = useState<'wav' | 'mp3' | 'flac' | 'aac'>('wav');
  const [customFileName, setCustomFileName] = useState('');

  const selectedAudio = audioFiles.find(audio => audio.id === selectedAudioId);

  useEffect(() => {
    if (selectedAudio) {
      setCustomFileName(selectedAudio.name.split('.')[0]);
      setDisplayVolume(Math.round(volume * 100));
    }
  }, [selectedAudio, volume]);

  const handlePlayPause = async () => {
    try {
      if (!selectedAudio) return;
      
      if (isPlaying && currentAudio?.id === selectedAudio.id) {
        await pauseAudio();
      } else {
        await playAudio(selectedAudio);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao reproduzir áudio: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
    }
  };

  const handleSeek = async (position: number) => {
    if (selectedAudio && !isNaN(position)) {
      await seekTo(position);
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    setDisplayVolume(newVolume);
  };

  const handleApplyVolume = async () => {
    try {
      const actualVolume = Math.min(1.0, displayVolume / 100);
      await setVolume(actualVolume);
      Alert.alert('Sucesso', `Volume aplicado: ${displayVolume}%`);
    } catch (error) {
      Alert.alert('Erro', 'Erro ao aplicar volume');
    }
  };

  const handleApplyEqualizer = async () => {
    if (!selectedAudio) return;
    
    try {
      setIsProcessing(true);
      const processedUri = await audioProcessor.adjustFrequency(
        selectedAudio.uri,
        lowFreq,
        midFreq,
        highFreq
      );
      
      Alert.alert(
        'Sucesso',
        'Equalização processada e salva!',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao aplicar equalização');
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
        'Redução de ruído processada e salva!',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao reduzir ruído');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportAudio = async () => {
    if (!selectedAudio) return;
    
    if (!customFileName.trim()) {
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
  };

  const formatTime = (milliseconds: number): string => {
    if (isNaN(milliseconds)) return '0:00';
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatFrequency = (value: number): string => {
    return value > 0 ? `+${value} dB` : `${value} dB`;
  };

  const applyPreset = (preset: string) => {
    switch (preset) {
      case 'voice':
        setLowFreq(-2);
        setMidFreq(3);
        setHighFreq(2);
        setNoiseReduction(60);
        break;
      case 'music':
        setLowFreq(2);
        setMidFreq(0);
        setHighFreq(1);
        setNoiseReduction(20);
        break;
      case 'podcast':
        setLowFreq(-3);
        setMidFreq(4);
        setHighFreq(1);
        setNoiseReduction(80);
        break;
      case 'reset':
        setLowFreq(0);
        setMidFreq(0);
        setHighFreq(0);
        setNoiseReduction(0);
        setDisplayVolume(100);
        break;
    }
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
          showsVerticalScrollScrollIndicator={false}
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
              {selectedAudio.format.toUpperCase()} • {formatTime(selectedAudio.duration)}
            </Text>
          </View>

          {/* Player Controls */}
          <View style={styles.playerSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Player
            </Text>
            
            <View style={styles.playbackControls}>
              <AccessibleButton
                title={isPlaying && currentAudio?.id === selectedAudio.id ? 'Pausar' : 'Reproduzir'}
                onPress={handlePlayPause}
                variant="primary"
                accessibilityLabel={`${isPlaying && currentAudio?.id === selectedAudio.id ? 'Pausar' : 'Reproduzir'} áudio`}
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
                accessibilityLabel="Posição do áudio"
              />
              
              <Text style={[styles.timeText, isHighContrast && styles.highContrastText]}>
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
              Volume: {displayVolume}%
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
                accessibilityLabel="Controle de volume"
              />
              <Ionicons name="volume-high" size={20} color={isHighContrast ? '#ffffff' : '#b8b8b8'} />
            </View>
            
            <AccessibleButton
              title="Aplicar Volume"
              onPress={handleApplyVolume}
              variant="primary"
              accessibilityLabel={`Aplicar volume de ${displayVolume}%`}
              icon={<Ionicons name="checkmark" size={20} color="#ffffff" />}
              style={styles.applyButton}
            />
          </View>

          {/* Equalizer */}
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
              Equalizador
            </Text>
            
            {/* Low Frequency */}
            <View style={styles.frequencyControl}>
              <Text style={[styles.frequencyLabel, isHighContrast && styles.highContrastText]}>
                Graves: {formatFrequency(lowFreq)}
              </Text>
              <Slider
                style={styles.frequencySlider}
                value={lowFreq}
                minimumValue={-10}
                maximumValue={10}
                step={1}
                onValueChange={setLowFreq}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de graves"
              />
            </View>

            {/* Mid Frequency */}
            <View style={styles.frequencyControl}>
              <Text style={[styles.frequencyLabel, isHighContrast && styles.highContrastText]}>
                Médios: {formatFrequency(midFreq)}
              </Text>
              <Slider
                style={styles.frequencySlider}
                value={midFreq}
                minimumValue={-10}
                maximumValue={10}
                step={1}
                onValueChange={setMidFreq}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de médios"
              />
            </View>

            {/* High Frequency */}
            <View style={styles.frequencyControl}>
              <Text style={[styles.frequencyLabel, isHighContrast && styles.highContrastText]}>
                Agudos: {formatFrequency(highFreq)}
              </Text>
              <Slider
                style={styles.frequencySlider}
                value={highFreq}
                minimumValue={-10}
                maximumValue={10}
                step={1}
                onValueChange={setHighFreq}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de agudos"
              />
            </View>

            <AccessibleButton
              title="Aplicar Equalização"
              onPress={handleApplyEqualizer}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Aplicar configurações do equalizador"
              icon={<Ionicons name="musical-notes" size={20} color="#ffffff" />}
              style={styles.applyButton}
            />
          </View>

          {/* Noise Reduction */}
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
              Redução de Ruído: {noiseReduction}%
            </Text>
            
            <Slider
              style={styles.noiseSlider}
              value={noiseReduction}
              minimumValue={0}
              maximumValue={100}
              step={5}
              onValueChange={setNoiseReduction}
              minimumTrackTintColor="#4a90e2"
              maximumTrackTintColor="#6c757d"
              thumbStyle={{ backgroundColor: '#4a90e2' }}
              accessible={true}
              accessibilityLabel="Controle de redução de ruído"
            />

            <AccessibleButton
              title="Aplicar Redução de Ruído"
              onPress={handleApplyNoiseReduction}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Aplicar redução de ruído"
              icon={<Ionicons name="remove-circle" size={20} color="#ffffff" />}
              style={styles.applyButton}
            />
          </View>

          {/* Presets */}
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
                onPress={() => applyPreset('voice')}
                variant="secondary"
                accessibilityLabel="Aplicar preset para voz clara"
                icon={<Ionicons name="mic" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="Música"
                onPress={() => applyPreset('music')}
                variant="secondary"
                accessibilityLabel="Aplicar preset para música"
                icon={<Ionicons name="musical-note" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
            </View>
            
            <View style={styles.presetsGrid}>
              <AccessibleButton
                title="Podcast"
                onPress={() => applyPreset('podcast')}
                variant="secondary"
                accessibilityLabel="Aplicar preset para podcast"
                icon={<Ionicons name="headset" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="Resetar"
                onPress={() => applyPreset('reset')}
                variant="danger"
                accessibilityLabel="Resetar todas as configurações"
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
              accessibilityLabel={`Exportar áudio como ${exportFormat.toUpperCase()}`}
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
  playerSection: {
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
    marginBottom: 16,
  },
  
  // Player controls
  playbackControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  playButton: {
    flex: 1,
    maxWidth: 120,
  },
  stopButton: {
    flex: 1,
    maxWidth: 120,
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
    marginBottom: 16,
  },
  volumeSlider: {
    flex: 1,
    height: 40,
  },
  
  // Equalizer
  frequencyControl: {
    marginBottom: 16,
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
  noiseSlider: {
    height: 40,
    marginBottom: 16,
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
  applyButton: {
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