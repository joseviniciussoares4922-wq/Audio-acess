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

  const handleResetEqualizer = () => {
    setLowFreq(0);
    setMidFreq(0);
    setHighFreq(0);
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
              Equalizador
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
              Ajuste as frequências do áudio para melhorar a qualidade sonora.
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
                Graves (80-250 Hz): {formatFrequency(lowFreq)}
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
                accessibilityLabel="Controle de frequências graves"
                accessibilityHint="Deslize para ajustar graves de -10 a +10 decibéis"
                accessibilityValue={{ text: formatFrequency(lowFreq) }}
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
                Médios (250-4000 Hz): {formatFrequency(midFreq)}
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
                accessibilityLabel="Controle de frequências médias"
                accessibilityHint="Deslize para ajustar médios de -10 a +10 decibéis"
                accessibilityValue={{ text: formatFrequency(midFreq) }}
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
                Agudos (4000+ Hz): {formatFrequency(highFreq)}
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
                accessibilityLabel="Controle de frequências agudas"
                accessibilityHint="Deslize para ajustar agudos de -10 a +10 decibéis"
                accessibilityValue={{ text: formatFrequency(highFreq) }}
              />
            </View>

            <View style={styles.equalizerActions}>
              <AccessibleButton
                title="Aplicar Equalização"
                onPress={handleApplyEqualizer}
                variant="primary"
                disabled={isProcessing}
                accessibilityLabel="Aplicar configurações de equalização ao áudio"
                icon={<Ionicons name="musical-notes" size={20} color="#ffffff" />}
                style={styles.actionButton}
              />
              
              <AccessibleButton
                title="Resetar"
                onPress={handleResetEqualizer}
                variant="secondary"
                accessibilityLabel="Resetar todas as configurações de equalização"
                icon={<Ionicons name="refresh" size={20} color="#ffffff" />}
                style={styles.resetButton}
              />
            </View>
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
              Redução de Ruído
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
              Remove ruídos de fundo e interferências indesejadas do áudio.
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
                Intensidade: {Math.round(noiseReduction)}%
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
                accessibilityLabel="Controle de intensidade da redução de ruído"
                accessibilityHint="Deslize para ajustar intensidade de 0 a 100 por cento"
                accessibilityValue={{ text: `${Math.round(noiseReduction)} por cento` }}
              />
            </View>

            <AccessibleButton
              title="Aplicar Redução de Ruído"
              onPress={handleApplyNoiseReduction}
              variant="primary"
              disabled={isProcessing}
              accessibilityLabel="Aplicar redução de ruído ao áudio"
              accessibilityHint={`Redução com intensidade de ${Math.round(noiseReduction)}%`}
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
                  setLowFreq(-2);
                  setMidFreq(3);
                  setHighFreq(2);
                  setNoiseReduction(60);
                }}
                variant="secondary"
                accessibilityLabel="Aplicar preset para voz clara"
                accessibilityHint="Otimiza para clareza de voz"
                icon={<Ionicons name="mic" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="Música"
                onPress={() => {
                  setLowFreq(2);
                  setMidFreq(0);
                  setHighFreq(1);
                  setNoiseReduction(20);
                }}
                variant="secondary"
                accessibilityLabel="Aplicar preset para música"
                accessibilityHint="Otimiza para reprodução musical"
                icon={<Ionicons name="musical-note" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
            </View>
            
            <View style={styles.presetsGrid}>
              <AccessibleButton
                title="Podcast"
                onPress={() => {
                  setLowFreq(-3);
                  setMidFreq(4);
                  setHighFreq(1);
                  setNoiseReduction(80);
                }}
                variant="secondary"
                accessibilityLabel="Aplicar preset para podcast"
                accessibilityHint="Otimiza para gravações de fala"
                icon={<Ionicons name="headset" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
              
              <AccessibleButton
                title="Limpar Tudo"
                onPress={() => {
                  setLowFreq(0);
                  setMidFreq(0);
                  setHighFreq(0);
                  setNoiseReduction(0);
                }}
                variant="danger"
                accessibilityLabel="Limpar todas as configurações"
                accessibilityHint="Restaura valores padrão"
                icon={<Ionicons name="trash" size={16} color="#ffffff" />}
                style={styles.presetButton}
              />
            </View>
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
  equalizerSection: {
    marginBottom: 32,
  },
  noiseSection: {
    marginBottom: 32,
  },
  presetsSection: {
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
  equalizerActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
  },
  resetButton: {
    flex: 1,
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