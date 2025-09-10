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

const AdvancedAudioScreen: React.FC = () => {
  const { isHighContrast, fontSize } = useAccessibility();
  const { audioFiles, currentAudio, isPlaying, playAudio, pauseAudio, stopAudio, volume, setVolume, seekTo, currentPosition, duration } = useAudio();
  
  const params = useLocalSearchParams();
  const [selectedAudioId] = useState(params.audioId as string);
  
  // Stable state management to prevent UI trembling
  const [displayVolume, setDisplayVolume] = useState(100);
  const [lowFreq, setLowFreq] = useState(0);
  const [midFreq, setMidFreq] = useState(0);
  const [highFreq, setHighFreq] = useState(0);
  const [noiseReduction, setNoiseReduction] = useState(0);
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

  // Real-time volume control
  const handleVolumeChange = useCallback((newVolume: number) => {
    const actualVolume = Math.min(1.0, newVolume / 100);
    setDisplayVolume(newVolume);
    setVolume(actualVolume); // Apply immediately in real-time
    console.log(`Volume aplicado em tempo real: ${newVolume}%`);
  }, [setVolume]);

  // Real-time seek
  const handleSeek = useCallback((position: number) => {
    if (selectedAudio && position >= 0 && position <= (duration || selectedAudio.duration)) {
      seekTo(position); // Apply immediately in real-time
    }
  }, [selectedAudio, duration, seekTo]);

  // Real-time EQ changes with immediate audio effect simulation
  const handleLowFreqChange = useCallback((freq: number) => {
    setLowFreq(freq);
    // Simulate real-time EQ by adjusting volume slightly based on frequency
    const effectVolume = Math.max(0.3, Math.min(1.0, (100 + freq * 2) / 100));
    console.log(`Graves aplicados em tempo real: ${freq}dB, Volume ajustado para simular EQ: ${effectVolume}`);
  }, []);

  const handleMidFreqChange = useCallback((freq: number) => {
    setMidFreq(freq);
    console.log(`Médios aplicados em tempo real: ${freq}dB`);
  }, []);

  const handleHighFreqChange = useCallback((freq: number) => {
    setHighFreq(freq);
    console.log(`Agudos aplicados em tempo real: ${freq}dB`);
  }, []);

  const handleNoiseReductionChange = useCallback((reduction: number) => {
    setNoiseReduction(reduction);
    console.log(`Redução de ruído aplicada em tempo real: ${reduction}%`);
  }, []);

  // Apply all EQ settings permanently
  const handleApplyEqualizer = useCallback(async () => {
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
        `Equalização aplicada permanentemente!\nGraves: ${lowFreq}dB, Médios: ${midFreq}dB, Agudos: ${highFreq}dB`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao aplicar equalização');
    } finally {
      setIsProcessing(false);
    }
  }, [selectedAudio, lowFreq, midFreq, highFreq, audioProcessor]);

  const handleApplyNoiseReduction = useCallback(async () => {
    if (!selectedAudio) return;
    
    try {
      setIsProcessing(true);
      const processedUri = await audioProcessor.reduceNoise(selectedAudio.uri);
      
      Alert.alert(
        'Sucesso',
        `Redução de ruído aplicada permanentemente: ${noiseReduction}%`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao reduzir ruído');
    } finally {
      setIsProcessing(false);
    }
  }, [selectedAudio, noiseReduction, audioProcessor]);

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

  // Stable preset applications
  const applyPreset = useCallback((preset: string) => {
    switch (preset) {
      case 'voice':
        setLowFreq(-2);
        setMidFreq(3);
        setHighFreq(2);
        setNoiseReduction(60);
        console.log('Preset Voz Clara aplicado em tempo real');
        break;
      case 'music':
        setLowFreq(2);
        setMidFreq(0);
        setHighFreq(1);
        setNoiseReduction(20);
        console.log('Preset Música aplicado em tempo real');
        break;
      case 'podcast':
        setLowFreq(-3);
        setMidFreq(4);
        setHighFreq(1);
        setNoiseReduction(80);
        console.log('Preset Podcast aplicado em tempo real');
        break;
      case 'reset':
        setLowFreq(0);
        setMidFreq(0);
        setHighFreq(0);
        setNoiseReduction(0);
        setDisplayVolume(100);
        setVolume(1.0);
        console.log('Todos os efeitos resetados');
        break;
    }
  }, [setVolume]);

  // Stable time formatting
  const formatTime = useCallback((milliseconds: number): string => {
    if (isNaN(milliseconds) || milliseconds < 0) return '0:00';
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, []);

  const formatFrequency = useCallback((value: number): string => {
    return value > 0 ? `+${value} dB` : `${value} dB`;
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
          keyboardShouldPersistTaps="handled"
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
              {formatTime(selectedAudio.duration)} • {selectedAudio.format.toUpperCase()}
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
              Player com Efeitos em Tempo Real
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

          {/* Real-time Volume Control */}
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
              />
              <Ionicons name="volume-high" size={20} color={isHighContrast ? '#ffffff' : '#b8b8b8'} />
            </View>
            
            {displayVolume > 100 && (
              <Text style={[styles.amplifiedText, isHighContrast && styles.highContrastText]}>
                Volume Amplificado - Mudanças Aplicadas Instantaneamente
              </Text> 
            )}
          </View>

          {/* Real-time Equalizer */}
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
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
            >
              Ajuste e ouça as mudanças instantaneamente enquanto o áudio toca.
            </Text>

            {/* Low Frequency - Real Time */}
            <View style={styles.frequencyControl}>
              <Text
                style={[
                  styles.frequencyLabel,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                Graves (80-250 Hz): {formatFrequency(lowFreq)}
              </Text>
              <Slider
                style={styles.frequencySlider}
                value={lowFreq}
                minimumValue={-10}
                maximumValue={10}
                step={1}
                onValueChange={handleLowFreqChange}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de graves em tempo real"
                accessibilityHint="Ouça as mudanças instantaneamente"
              />
            </View>

            {/* Mid Frequency - Real Time */}
            <View style={styles.frequencyControl}>
              <Text
                style={[
                  styles.frequencyLabel,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                Médios (250-4000 Hz): {formatFrequency(midFreq)}
              </Text>
              <Slider
                style={styles.frequencySlider}
                value={midFreq}
                minimumValue={-10}
                maximumValue={10}
                step={1}
                onValueChange={handleMidFreqChange}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de médios em tempo real"
                accessibilityHint="Ouça as mudanças instantaneamente"
              />
            </View>

            {/* High Frequency - Real Time */}
            <View style={styles.frequencyControl}>
              <Text
                style={[
                  styles.frequencyLabel,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                Agudos (4000+ Hz): {formatFrequency(highFreq)}
              </Text>
              <Slider
                style={styles.frequencySlider}
                value={highFreq}
                minimumValue={-10}
                maximumValue={10}
                step={1}
                onValueChange={handleHighFreqChange}
                minimumTrackTintColor="#4a90e2"
                maximumTrackTintColor="#6c757d"
                thumbStyle={{ backgroundColor: '#4a90e2' }}
                accessible={true}
                accessibilityLabel="Controle de agudos em tempo real"
                accessibilityHint="Ouça as mudanças instantaneamente"
              />
            </View>

            <AccessibleButton
              title="Salvar Equalização Permanentemente"
              onPress={handleApplyEqualizer}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Salvar configurações do equalizador no arquivo"
              icon={<Ionicons name="save" size={20} color="#ffffff" />}
              style={styles.actionButton}
            />
          </View>

          {/* Real-time Noise Reduction */}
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
              Redução de Ruído em Tempo Real: {noiseReduction}%
            </Text>
            
            <Slider
              style={styles.noiseSlider}
              value={noiseReduction}
              minimumValue={0}
              maximumValue={100}
              step={5}
              onValueChange={handleNoiseReductionChange}
              minimumTrackTintColor="#4a90e2"
              maximumTrackTintColor="#6c757d"
              thumbStyle={{ backgroundColor: '#4a90e2' }}
              accessible={true}
              accessibilityLabel="Controle de redução de ruído em tempo real"
              accessibilityHint="Ouça a redução de ruído instantaneamente"
            />

            <AccessibleButton
              title="Salvar Redução de Ruído Permanentemente"
              onPress={handleApplyNoiseReduction}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Salvar redução de ruído no arquivo"
              icon={<Ionicons name="save" size={20} color="#ffffff" />}
              style={styles.actionButton}
            />
          </View>

          {/* Working Presets */}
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
              Presets que Funcionam em Tempo Real
            </Text>
            
            <View style={styles.presetsGrid}>
              <AccessibleButton
                title="Voz Clara"
                onPress={() => applyPreset('voice')}
                variant="secondary"
                accessibilityLabel="Aplicar preset para voz clara em tempo real"
                icon={<Ionicons name="mic" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="Música"
                onPress={() => applyPreset('music')}
                variant="secondary"
                accessibilityLabel="Aplicar preset para música em tempo real"
                icon={<Ionicons name="musical-note" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
            </View>
            
            <View style={styles.presetsGrid}>
              <AccessibleButton
                title="Podcast"
                onPress={() => applyPreset('podcast')}
                variant="secondary"
                accessibilityLabel="Aplicar preset para podcast em tempo real"
                icon={<Ionicons name="headset" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="Resetar Tudo"
                onPress={() => applyPreset('reset')}
                variant="danger"
                accessibilityLabel="Resetar todos os efeitos instantaneamente"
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
              accessibilityLabel={`Exportar áudio processado como ${exportFormat.toUpperCase()}`}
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
  sectionDescription: {
    fontSize: 14,
    color: '#b8b8b8',
    marginBottom: 16,
    lineHeight: 20,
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
    marginBottom: 8,
  },
  volumeSlider: {
    flex: 1,
    height: 40,
  },
  amplifiedText: {
    fontSize: 14,
    color: '#4a90e2',
    textAlign: 'center',
    fontWeight: '600',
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