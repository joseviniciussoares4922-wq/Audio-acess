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
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAudio } from '../contexts/AudioContext';
import { AccessibleButton } from '../components/AccessibleButton';
import { Ionicons } from '@expo/vector-icons';
import { AudioProcessor } from '../utils/AudioProcessor';

const AudioMergeScreen: React.FC = () => {
  const { isHighContrast, fontSize } = useAccessibility();
  const { audioFiles } = useAudio();
  const [selectedAudios, setSelectedAudios] = useState<string[]>([]);
  const [audioProcessor] = useState(new AudioProcessor());
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSelectAudio = (audioId: string) => {
    setSelectedAudios(prev => {
      if (prev.includes(audioId)) {
        return prev.filter(id => id !== audioId);
      } else {
        return [...prev, audioId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedAudios.length === audioFiles.length) {
      setSelectedAudios([]);
    } else {
      setSelectedAudios(audioFiles.map(audio => audio.id));
    }
  };

  const handleMergeAudios = async () => {
    if (selectedAudios.length < 2) {
      Alert.alert('Erro', 'Selecione pelo menos 2 arquivos de áudio para mesclar.');
      return;
    }

    try {
      setIsProcessing(true);
      
      const selectedAudioFiles = audioFiles.filter(audio => selectedAudios.includes(audio.id));
      const audioUris = selectedAudioFiles.map(audio => audio.uri);
      
      const mergedUri = await audioProcessor.mergeAudios(audioUris);
      
      Alert.alert(
        'Sucesso',
        `${selectedAudios.length} arquivos de áudio foram mesclados com sucesso!`,
        [
          {
            text: 'OK',
            onPress: () => {
              console.log('Merged audio saved:', mergedUri);
              // Reset selection
              setSelectedAudios([]);
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Erro ao mesclar áudios: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDuration = (milliseconds: number): string => {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getTotalDuration = (): number => {
    return selectedAudios.reduce((total, audioId) => {
      const audio = audioFiles.find(a => a.id === audioId);
      return total + (audio?.duration || 0);
    }, 0);
  };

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
              Mesclar Áudios
            </Text>
          </View>

          {/* Instructions */}
          <View style={[styles.instructionsSection, isHighContrast && styles.highContrastBorder]}>
            <Text
              style={[
                styles.instructionsText,
                fontSize === 'large' && styles.largeFontSize,
                fontSize === 'small' && styles.smallFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityLabel="Instruções: Selecione dois ou mais arquivos de áudio para mesclar em uma única faixa"
            >
              Selecione dois ou mais arquivos de áudio para mesclar em uma única faixa.
              Os áudios serão unidos na ordem selecionada.
            </Text>
          </View>

          {/* Selection Controls */}
          <View style={styles.selectionSection}>
            <View style={styles.selectionHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityRole="header"
              >
                Arquivos de Áudio ({audioFiles.length})
              </Text>
              
              <AccessibleButton
                title={selectedAudios.length === audioFiles.length ? 'Desmarcar Todos' : 'Marcar Todos'}
                onPress={handleSelectAll}
                variant="secondary"
                accessibilityLabel={selectedAudios.length === audioFiles.length ? 'Desmarcar todos os arquivos' : 'Marcar todos os arquivos'}
                style={styles.selectAllButton}
              />
            </View>

            {audioFiles.length === 0 ? (
              <View style={styles.emptyState}>
                <Text
                  style={[
                    styles.emptyText,
                    fontSize === 'large' && styles.largeFontSize,
                    isHighContrast && styles.highContrastText,
                  ]}
                  accessible={true}
                >
                  Nenhum arquivo de áudio encontrado.
                  Importe arquivos de áudio primeiro.
                </Text>
                <AccessibleButton
                  title="Importar Áudios"
                  onPress={() => router.back()}
                  variant="primary"
                  accessibilityLabel="Voltar para importar arquivos de áudio"
                  icon={<Ionicons name="musical-notes" size={20} color="#ffffff" />}
                  style={styles.importButton}
                />
              </View>
            ) : (
              <View style={styles.audioList}>
                {audioFiles.map((audioFile, index) => {
                  const isSelected = selectedAudios.includes(audioFile.id);
                  return (
                    <View
                      key={audioFile.id}
                      style={[
                        styles.audioItem,
                        isSelected && styles.selectedAudioItem,
                        isHighContrast && styles.highContrastBorder,
                        isSelected && isHighContrast && styles.selectedHighContrastBorder,
                      ]}
                    >
                      <View style={styles.audioInfo}>
                        <View style={styles.audioHeader}>
                          <Text
                            style={[
                              styles.audioOrder,
                              fontSize === 'large' && styles.largeFontSize,
                              fontSize === 'small' && styles.smallFontSize,
                              isHighContrast && styles.highContrastText,
                            ]}
                            accessible={true}
                            accessibilityLabel={`Ordem ${index + 1}`}
                          >
                            #{index + 1}
                          </Text>
                          <Text
                            style={[
                              styles.audioName,
                              fontSize === 'large' && styles.largeFontSize,
                              fontSize === 'small' && styles.smallFontSize,
                              isHighContrast && styles.highContrastText,
                            ]}
                            accessible={true}
                            accessibilityLabel={`Nome do arquivo: ${audioFile.name}`}
                          >
                            {audioFile.name}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.audioDetails,
                            fontSize === 'large' && styles.largeFontSize,
                            fontSize === 'small' && styles.smallFontSize,
                            isHighContrast && styles.highContrastText,
                          ]}
                          accessible={true}
                          accessibilityLabel={`Duração: ${formatDuration(audioFile.duration)}, Formato: ${audioFile.format}`}
                        >
                          {formatDuration(audioFile.duration)} • {audioFile.format.toUpperCase()}
                        </Text>
                      </View>
                      
                      <AccessibleButton
                        title={isSelected ? 'Desmarcar' : 'Marcar'}
                        onPress={() => handleSelectAudio(audioFile.id)}
                        variant={isSelected ? 'danger' : 'secondary'}
                        accessibilityLabel={`${isSelected ? 'Desmarcar' : 'Marcar'} ${audioFile.name}`}
                        accessibilityState={{ selected: isSelected }}
                        icon={
                          <Ionicons
                            name={isSelected ? 'checkmark-circle' : 'radio-button-off'}
                            size={16}
                            color="#ffffff"
                          />
                        }
                        style={styles.selectButton}
                      />
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Selected Summary */}
          {selectedAudios.length > 0 && (
            <View style={[styles.summarySection, isHighContrast && styles.highContrastBorder]}>
              <Text
                style={[
                  styles.summaryTitle,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityRole="header"
              >
                Resumo da Mesclagem
              </Text>
              
              <Text
                style={[
                  styles.summaryText,
                  fontSize === 'large' && styles.largeFontSize,
                  fontSize === 'small' && styles.smallFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityLabel={`${selectedAudios.length} arquivos selecionados, duração total estimada: ${formatDuration(getTotalDuration())}`}
              >
                • Arquivos selecionados: {selectedAudios.length}
              </Text>
              
              <Text
                style={[
                  styles.summaryText,
                  fontSize === 'large' && styles.largeFontSize,
                  fontSize === 'small' && styles.smallFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                • Duração total estimada: {formatDuration(getTotalDuration())}
              </Text>
            </View>
          )}

          {/* Merge Button */}
          <View style={styles.mergeSection}>
            <AccessibleButton
              title={`Mesclar ${selectedAudios.length} Áudios`}
              onPress={handleMergeAudios}
              variant="primary"
              disabled={selectedAudios.length < 2 || isProcessing}
              accessibilityLabel={`Mesclar ${selectedAudios.length} arquivos de áudio selecionados`}
              accessibilityHint="Combina os arquivos selecionados em uma única faixa de áudio"
              icon={<Ionicons name="git-merge" size={20} color="#ffffff" />}
              style={styles.mergeButton}
            />
            
            {selectedAudios.length < 2 && selectedAudios.length > 0 && (
              <Text
                style={[
                  styles.mergeHint,
                  fontSize === 'large' && styles.largeFontSize,
                  fontSize === 'small' && styles.smallFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityLabel="Selecione pelo menos mais um arquivo para poder mesclar"
              >
                Selecione pelo menos mais um arquivo para mesclar.
              </Text>
            )}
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
                accessibilityLabel="Mesclando áudios, aguarde"
              >
                Mesclando áudios, aguarde...
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default AudioMergeScreen;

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
  
  // Instructions
  instructionsSection: {
    backgroundColor: '#2d2d44',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  instructionsText: {
    fontSize: 16,
    color: '#b8b8b8',
    lineHeight: 22,
  },
  
  // Selection
  selectionSection: {
    marginBottom: 24,
  },
  selectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  selectAllButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 36,
  },
  
  // Empty state
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#b8b8b8',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  importButton: {
    paddingHorizontal: 24,
  },
  
  // Audio list
  audioList: {
    gap: 12,
  },
  audioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2d2d44',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedAudioItem: {
    backgroundColor: '#3a4f7a',
    borderColor: '#4a90e2',
  },
  audioInfo: {
    flex: 1,
    marginRight: 12,
  },
  audioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  audioOrder: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4a90e2',
    marginRight: 12,
    minWidth: 30,
  },
  audioName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  audioDetails: {
    fontSize: 14,
    color: '#b8b8b8',
    marginLeft: 42,
  },
  selectButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    minWidth: 100,
  },
  
  // Summary
  summarySection: {
    backgroundColor: '#2d2d44',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 16,
    color: '#b8b8b8',
    marginBottom: 4,
  },
  
  // Merge
  mergeSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  mergeButton: {
    minWidth: 200,
    marginBottom: 12,
  },
  mergeHint: {
    fontSize: 14,
    color: '#f39c12',
    textAlign: 'center',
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
  selectedHighContrastBorder: {
    borderWidth: 2,
    borderColor: '#ffffff',
  },
});