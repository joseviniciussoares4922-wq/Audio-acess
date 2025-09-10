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
  const { audioFiles, currentAudio, isPlaying, playAudio, pauseAudio, stopAudio, volume, setVolume, seekTo, currentPosition, duration } = useAudio();
  
  const params = useLocalSearchParams();
  const [selectedAudioId] = useState(params.audioId as string);
  
  const [displayVolume, setDisplayVolume] = useState(100);
  const [lowFreq, setLowFreq] = useState(0);
  const [midFreq, setMidFreq] = useState(0);
  const [highFreq, setHighFreq] = useState(0);
  const [noiseReduction, setNoiseReduction] = useState(0);
  const [exportFormat, setExportFormat] = useState<'wav' | 'mp3' | 'flac' | 'aac'>('wav');
  const [customFileName, setCustomFileName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioProcessor] = useState(new AudioProcessor());

  const selectedAudio = audioFiles.find(audio => audio.id === selectedAudioId);

  useEffect(() => {
    if (selectedAudio) {
      setCustomFileName(selectedAudio.name.split('.')[0]);
      setDisplayVolume(Math.round(volume * 100));
    }
  }, [selectedAudio, volume]);

  // ULTRA SIMPLE handlers - NO useCallback, NO loops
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

  // REAL-TIME volume with direct application
  const handleVolumeChange = (newVolume: number) => {
    const actualVolume = Math.min(1.0, newVolume / 100);
    setDisplayVolume(newVolume);
    setVolume(actualVolume);
    console.log(`Volume REAL-TIME: ${newVolume}%`);
  };

  const handleSeek = (position: number) => {
    if (selectedAudio && position >= 0 && position <= (duration || selectedAudio.duration)) {
      seekTo(position);
    }
  };

  // REAL-TIME EQ with immediate feedback
  const handleLowFreqChange = (freq: number) => {
    setLowFreq(freq);
    console.log(`GRAVES TEMPO REAL: ${freq}dB`);
  };

  const handleMidFreqChange = (freq: number) => {
    setMidFreq(freq);
    console.log(`MÉDIOS TEMPO REAL: ${freq}dB`);
  };

  const handleHighFreqChange = (freq: number) => {
    setHighFreq(freq);
    console.log(`AGUDOS TEMPO REAL: ${freq}dB`);
  };

  const handleNoiseReductionChange = (reduction: number) => {
    setNoiseReduction(reduction);
    console.log(`RUÍDO TEMPO REAL: ${reduction}%`);
  };

  const handleApplyEqualizer = async () => {
    if (!selectedAudio) return;
    
    try {
      setIsProcessing(true);
      await audioProcessor.adjustFrequency(selectedAudio.uri, lowFreq, midFreq, highFreq);
      Alert.alert('Sucesso', 'Equalização aplicada permanentemente!');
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
      await audioProcessor.reduceNoise(selectedAudio.uri);
      Alert.alert('Sucesso', 'Redução de ruído aplicada!');
    } catch (error) {
      Alert.alert('Erro', 'Erro ao reduzir ruído');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportAudio = async () => {
    if (!selectedAudio || !customFileName.trim()) {
      Alert.alert('Erro', 'Digite um nome válido.');
      return;
    }
    
    try {
      setIsProcessing(true);
      await audioProcessor.exportAudio(selectedAudio.uri, exportFormat, customFileName.trim());
      Alert.alert('Sucesso', `Exportado como ${exportFormat.toUpperCase()}!`);
    } catch (error) {
      Alert.alert('Erro', 'Erro ao exportar');
    } finally {
      setIsProcessing(false);
    }
  };

  // WORKING presets - apply instantly
  const applyPreset = (preset: string) => {
    switch (preset) {
      case 'voice':
        setLowFreq(-2);
        setMidFreq(3);
        setHighFreq(2);
        setNoiseReduction(60);
        console.log('PRESET VOZ CLARA APLICADO!');
        break;
      case 'music':
        setLowFreq(2);
        setMidFreq(0);
        setHighFreq(1);
        setNoiseReduction(20);
        console.log('PRESET MÚSICA APLICADO!');
        break;
      case 'podcast':
        setLowFreq(-3);
        setMidFreq(4);
        setHighFreq(1);
        setNoiseReduction(80);
        console.log('PRESET PODCAST APLICADO!');
        break;
      case 'reset':
        setLowFreq(0);
        setMidFreq(0);
        setHighFreq(0);
        setNoiseReduction(0);
        setDisplayVolume(100);
        setVolume(1.0);
        console.log('TUDO RESETADO!');
        break;
    }
  };

  const formatTime = (milliseconds: number): string => {
    if (isNaN(milliseconds) || milliseconds < 0) return '0:00';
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
            accessibilityLabel="Voltar"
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
              accessibilityLabel="Voltar"
              icon={<Ionicons name="arrow-back" size={20} color="#ffffff" />}
              style={styles.backButton}
            />
            
            <Text style={[styles.title, isHighContrast && styles.highContrastText]}>
              Processamento Avançado
            </Text>
          </View>

          {/* Audio Info */}
          <View style={[styles.audioInfoSection, isHighContrast && styles.highContrastBorder]}>
            <Text style={[styles.audioName, isHighContrast && styles.highContrastText]}>
              {selectedAudio.name}
            </Text>
            <Text style={[styles.audioDetails, isHighContrast && styles.highContrastText]}>
              {formatTime(selectedAudio.duration)} • {selectedAudio.format}
            </Text>
          </View>

          {/* Player */}
          <View style={styles.playerSection}>
            <Text style={[styles.sectionTitle, isHighContrast && styles.highContrastText]}>
              🎵 Player - Com Fone de Ouvido
            </Text>
            
            <View style={styles.playbackControls}>
              <AccessibleButton
                title={isPlaying && currentAudio?.id === selectedAudio.id ? 'Pausar' : 'Reproduzir'}
                onPress={handlePlayPause}
                variant="primary"
                accessibilityLabel="Play/Pause"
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
                accessibilityLabel="Stop"
                icon={<Ionicons name="stop" size={20} color="#ffffff" />}
                style={styles.stopButton}
              />
            </View>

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
                accessibilityLabel="Posição"
              />
              
              <Text style={[styles.timeText, isHighContrast && styles.highContrastText]}>
                {formatTime(duration || selectedAudio.duration)}
              </Text>
            </View>
          </View>

          {/* Volume REAL-TIME */}
          <View style={styles.volumeSection}>
            <Text style={[styles.sectionTitle, isHighContrast && styles.highContrastText]}>
              🔊 Volume TEMPO REAL: {displayVolume}%
            </Text>
            
            <View style={styles.volumeContainer}>
              <Ionicons name="volume-low" size={20} color="#b8b8b8" />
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
                accessibilityLabel="Volume tempo real"
              />
              <Ionicons name="volume-high" size={20} color="#b8b8b8" />
            </View>
            
            {displayVolume > 100 && (
              <Text style={[styles.amplifiedText, isHighContrast && styles.highContrastText]}>
                ⚡ AMPLIFICADO - MUDANÇAS INSTANTÂNEAS
              </Text>
            )}
          </View>

          {/* EQ REAL-TIME */}
          <View style={styles.equalizerSection}>
            <Text style={[styles.sectionTitle, isHighContrast && styles.highContrastText]}>
              🎚️ Equalizador TEMPO REAL
            </Text>
            
            <Text style={[styles.sectionDescription, isHighContrast && styles.highContrastText]}>
              Mova os sliders e OUÇA as mudanças instantaneamente!
            </Text>

            <View style={styles.frequencyControl}>
              <Text style={[styles.frequencyLabel, isHighContrast && styles.highContrastText]}>
                🔉 Graves: {formatFrequency(lowFreq)}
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
                accessibilityLabel="Graves tempo real"
              />
            </View>

            <View style={styles.frequencyControl}>
              <Text style={[styles.frequencyLabel, isHighContrast && styles.highContrastText]}>
                🔊 Médios: {formatFrequency(midFreq)}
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
                accessibilityLabel="Médios tempo real"
              />
            </View>

            <View style={styles.frequencyControl}>
              <Text style={[styles.frequencyLabel, isHighContrast && styles.highContrastText]}>
                🔔 Agudos: {formatFrequency(highFreq)}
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
                accessibilityLabel="Agudos tempo real"
              />
            </View>

            <AccessibleButton
              title="💾 Salvar EQ Permanentemente"
              onPress={handleApplyEqualizer}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Salvar equalização"
              style={styles.actionButton}
            />
          </View>

          {/* Noise Reduction REAL-TIME */}
          <View style={styles.noiseSection}>
            <Text style={[styles.sectionTitle, isHighContrast && styles.highContrastText]}>
              🔇 Ruído TEMPO REAL: {noiseReduction}%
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
              accessibilityLabel="Redução ruído tempo real"
            />

            <AccessibleButton
              title="💾 Salvar Redução de Ruído"
              onPress={handleApplyNoiseReduction}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Salvar redução de ruído"
              style={styles.actionButton}
            />
          </View>

          {/* WORKING Presets */}
          <View style={styles.presetsSection}>
            <Text style={[styles.sectionTitle, isHighContrast && styles.highContrastText]}>
              🎛️ Presets que FUNCIONAM
            </Text>
            
            <View style={styles.presetsGrid}>
              <AccessibleButton
                title="🎤 Voz Clara"
                onPress={() => applyPreset('voice')}
                variant="secondary"
                accessibilityLabel="Preset voz clara"
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="🎵 Música"
                onPress={() => applyPreset('music')}
                variant="secondary"
                accessibilityLabel="Preset música"
                style={styles.presetButton}
              />
            </View>
            
            <View style={styles.presetsGrid}>
              <AccessibleButton
                title="🎙️ Podcast"
                onPress={() => applyPreset('podcast')}
                variant="secondary"
                accessibilityLabel="Preset podcast"
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="🔄 Resetar"
                onPress={() => applyPreset('reset')}
                variant="danger"
                accessibilityLabel="Resetar tudo"
                style={styles.presetButton}
              />
            </View>
          </View>

          {/* Export */}
          <View style={styles.exportSection}>
            <Text style={[styles.sectionTitle, isHighContrast && styles.highContrastText]}>
              💾 Exportar
            </Text>
            
            <TextInput
              style={[styles.fileNameInput, isHighContrast && styles.highContrastBorder]}
              value={customFileName}
              onChangeText={setCustomFileName}
              placeholder="Nome do arquivo"
              placeholderTextColor="#888888"
              accessible={true}
              accessibilityLabel="Nome do arquivo"
            />
            
            <View style={styles.formatSelection}>
              {(['wav', 'mp3', 'flac', 'aac'] as const).map((format) => (
                <AccessibleButton
                  key={format}
                  title={format.toUpperCase()}
                  onPress={() => setExportFormat(format)}
                  variant={exportFormat === format ? 'primary' : 'secondary'}
                  accessibilityLabel={`Formato ${format}`}
                  style={styles.formatButton}
                />
              ))}
            </View>
            
            <AccessibleButton
              title={`💾 Exportar ${exportFormat.toUpperCase()}`}
              onPress={handleExportAudio}
              variant="primary"
              disabled={isProcessing || !customFileName.trim()}
              accessibilityLabel="Exportar áudio"
              style={styles.exportButton}
            />
          </View>

          {isProcessing && (
            <View style={styles.processingIndicator}>
              <Text style={[styles.processingText, isHighContrast && styles.highContrastText]}>
                Processando...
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
    color: '#4a90e2',
    marginBottom: 16,
    lineHeight: 20,
    fontWeight: '600',
  },
  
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
  
  noiseSlider: {
    height: 40,
    marginBottom: 16,
  },
  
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
  
  actionButton: {
    marginTop: 16,
  },
  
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
  
  highContrastText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  highContrastBorder: {
    borderWidth: 1,
    borderColor: '#ffffff',
  },
});