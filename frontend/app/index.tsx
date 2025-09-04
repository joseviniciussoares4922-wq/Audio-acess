import React, { useEffect, useState } from 'react';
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
import { AccessibilityProvider, useAccessibility } from '../contexts/AccessibilityContext';
import { AudioProvider, useAudio } from '../contexts/AudioContext';
import { AccessibleButton } from '../components/AccessibleButton';
import { KeyboardHandler } from '../components/KeyboardHandler';
import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';

const HomeScreen: React.FC = () => {
  const { isHighContrast, toggleHighContrast, isScreenReaderEnabled, fontSize } = useAccessibility();
  const { audioFiles, importAudio, currentAudio, isPlaying, playAudio, pauseAudio } = useAudio();
  const [hasMediaPermission, setHasMediaPermission] = useState(false);

  useEffect(() => {
    // Request media library permissions
    const requestPermissions = async () => {
      try {
        const { status } = await MediaLibrary.requestPermissionsAsync();
        setHasMediaPermission(status === 'granted');
        
        if (status !== 'granted') {
          Alert.alert(
            'Permissão Necessária',
            'Este aplicativo precisa de acesso aos arquivos de mídia para importar áudios.',
            [{ text: 'OK' }]
          );
        }
      } catch (error) {
        console.error('Error requesting permissions:', error);
      }
    };

    requestPermissions();
  }, []);

  const handleImportAudio = async () => {
    try {
      await importAudio();
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Erro ao importar áudio');
    }
  };

  const handlePlayPause = async (audioFile: any) => {
    try {
      if (isPlaying && currentAudio?.id === audioFile.id) {
        await pauseAudio();
      } else {
        await playAudio(audioFile);
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao reproduzir áudio');
    }
  };

  const formatDuration = (milliseconds: number): string => {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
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
            <Text
              style={[
                styles.title,
                fontSize === 'large' && styles.largeFontSize,
                fontSize === 'small' && styles.smallFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
              accessibilityLabel="Audio Acess - Editor de Áudio Acessível"
            >
              Audio Acess
            </Text>
            
            <Text
              style={[
                styles.subtitle,
                fontSize === 'large' && styles.largeSubtitleSize,
                fontSize === 'small' && styles.smallSubtitleSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityLabel="Editor de áudio acessível para todos"
            >
              Editor de áudio acessível para todos
            </Text>
          </View>

          {/* Accessibility Controls */}
          <View style={styles.accessibilitySection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Configurações de Acessibilidade
            </Text>
            
            <AccessibleButton
              title={isHighContrast ? 'Desativar Alto Contraste' : 'Ativar Alto Contraste'}
              onPress={toggleHighContrast}
              variant="secondary"
              accessibilityLabel={`${isHighContrast ? 'Desativar' : 'Ativar'} modo de alto contraste`}
              accessibilityHint="Melhora a visibilidade para pessoas com baixa visão"
              icon={<Ionicons name="contrast" size={20} color="#ffffff" />}
              style={styles.accessibilityButton}
            />
            
            {isScreenReaderEnabled && (
              <Text
                style={[
                  styles.screenReaderInfo,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                ✓ Leitor de tela ativo
              </Text>
            )}
          </View>

          {/* Audio Import Section */}
          <View style={styles.audioSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Importar Áudio
            </Text>
            
            <AccessibleButton
              title="Importar Áudio do Dispositivo"
              onPress={handleImportAudio}
              variant="primary"
              disabled={!hasMediaPermission}
              accessibilityLabel="Importar arquivo de áudio do dispositivo"
              accessibilityHint="Selecione um arquivo de áudio para editar"
              icon={<Ionicons name="musical-notes" size={20} color="#ffffff" />}
              style={styles.importButton}
            />
            
            {!hasMediaPermission && (
              <Text
                style={[
                  styles.permissionWarning,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityLabel="Aviso: Permissão necessária para acessar arquivos de mídia"
              >
                ⚠️ Permissão necessária para acessar arquivos de mídia
              </Text>
            )}
          </View>

          {/* Audio Files List */}
          {audioFiles.length > 0 && (
            <View style={styles.audioListSection}>
              <Text
                style={[
                  styles.sectionTitle,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityRole="header"
              >
                Áudios Importados ({audioFiles.length})
              </Text>
              
              {audioFiles.map((audioFile) => (
                <View
                  key={audioFile.id}
                  style={[
                    styles.audioItem,
                    isHighContrast && styles.highContrastBorder,
                  ]}
                >
                  <View style={styles.audioInfo}>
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
                  
                  <View style={styles.audioActions}>
                    <AccessibleButton
                      title={isPlaying && currentAudio?.id === audioFile.id ? 'Pausar' : 'Reproduzir'}
                      onPress={() => handlePlayPause(audioFile)}
                      variant={isPlaying && currentAudio?.id === audioFile.id ? 'danger' : 'primary'}
                      accessibilityLabel={`${isPlaying && currentAudio?.id === audioFile.id ? 'Pausar' : 'Reproduzir'} ${audioFile.name}`}
                      icon={
                        <Ionicons
                          name={isPlaying && currentAudio?.id === audioFile.id ? 'pause' : 'play'}
                          size={16}
                          color="#ffffff"
                        />
                      }
                      style={styles.playButton}
                    />
                    
                    <AccessibleButton
                      title="Editar"
                      onPress={() => router.push(`/editor?audioId=${audioFile.id}`)}
                      variant="secondary"
                      accessibilityLabel={`Editar ${audioFile.name}`}
                      accessibilityHint="Abre o editor de áudio para este arquivo"
                      icon={<Ionicons name="create" size={16} color="#ffffff" />}
                      style={styles.editButton}
                    />
                    
                    <AccessibleButton
                      title="Avançado"
                      onPress={() => router.push(`/advanced?audioId=${audioFile.id}`)}
                      variant="secondary"
                      accessibilityLabel={`Processamento avançado para ${audioFile.name}`}
                      accessibilityHint="Abre ferramentas avançadas como equalização e redução de ruído"
                      icon={<Ionicons name="options" size={16} color="#ffffff" />}
                      style={styles.advancedButton}
                    />
                  </View>
                </View>
              ))}
              
              {/* Merge Audio Button */}
              {audioFiles.length > 1 && (
                <AccessibleButton
                  title="Mesclar Áudios"
                  onPress={() => router.push('/merge')}
                  variant="primary"
                  accessibilityLabel="Abrir tela para mesclar múltiplos áudios"
                  accessibilityHint="Permite combinar dois ou mais arquivos em uma única faixa"
                  icon={<Ionicons name="git-merge" size={20} color="#ffffff" />}
                  style={styles.mergeButton}
                />
              )}
            </View>
          )}

          {/* Quick Actions */}
          {audioFiles.length > 0 && (
            <View style={styles.quickActionsSection}>
              <Text
                style={[
                  styles.sectionTitle,
                  fontSize === 'large' && styles.largeFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityRole="header"
              >
                Ações Rápidas
              </Text>
              
              <View style={styles.quickActionsGrid}>
                <AccessibleButton
                  title="Editar Áudio"
                  onPress={() => {
                    if (audioFiles.length === 1) {
                      router.push(`/editor?audioId=${audioFiles[0].id}`);
                    } else {
                      Alert.alert(
                        'Selecionar Áudio',
                        'Selecione um áudio na lista acima para editar',
                        [{ text: 'OK' }]
                      );
                    }
                  }}
                  variant="secondary"
                  accessibilityLabel="Editar áudio selecionado"
                  accessibilityHint="Abre o editor para fazer ajustes no áudio"
                  icon={<Ionicons name="musical-note" size={20} color="#ffffff" />}
                  style={styles.quickActionButton}
                />
                
                <AccessibleButton
                  title="Mesclar Áudios"
                  onPress={() => router.push('/merge')}
                  variant="secondary"
                  disabled={audioFiles.length < 2}
                  accessibilityLabel="Mesclar múltiplos áudios"
                  accessibilityHint="Combina dois ou mais arquivos em uma única faixa"
                  icon={<Ionicons name="layers" size={20} color="#ffffff" />}
                  style={styles.quickActionButton}
                />
              </View>
            </View>
          )}

          {/* Keyboard Shortcuts Info */}
          <View style={styles.keyboardSection}>
            <Text
              style={[
                styles.sectionTitle,
                fontSize === 'large' && styles.largeFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              Atalhos de Teclado
            </Text>
            
            <View style={[styles.shortcutsContainer, isHighContrast && styles.highContrastBorder]}>
              <Text
                style={[
                  styles.shortcutText,
                  fontSize === 'large' && styles.largeFontSize,
                  fontSize === 'small' && styles.smallFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
                accessibilityLabel="Atalhos disponíveis"
              >
                • Espaço: Reproduzir/Pausar áudio
              </Text>
              <Text
                style={[
                  styles.shortcutText,
                  fontSize === 'large' && styles.largeFontSize,
                  fontSize === 'small' && styles.smallFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                • Enter: Importar novo áudio
              </Text>
              <Text
                style={[
                  styles.shortcutText,
                  fontSize === 'large' && styles.largeFontSize,
                  fontSize === 'small' && styles.smallFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                • Tab: Navegar entre elementos
              </Text>
              <Text
                style={[
                  styles.shortcutText,
                  fontSize === 'large' && styles.largeFontSize,
                  fontSize === 'small' && styles.smallFontSize,
                  isHighContrast && styles.highContrastText,
                ]}
                accessible={true}
              >
                • C: Ativar/Desativar Alto Contraste
              </Text>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text
              style={[
                styles.footerText,
                fontSize === 'large' && styles.largeFontSize,
                fontSize === 'small' && styles.smallFontSize,
                isHighContrast && styles.highContrastText,
              ]}
              accessible={true}
              accessibilityLabel="Criado por Vinícius Soares"
            >
              Criado por Vinícius Soares
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const MainApp: React.FC = () => {
  return (
    <AccessibilityProvider>
      <AudioProvider>
        <KeyboardHandler
          onSpacePress={() => {
            // This will be handled by the HomeScreen component
          }}
          onEnterPress={() => {
            // This will be handled by the HomeScreen component
          }}
        >
          <HomeScreen />
        </KeyboardHandler>
      </AudioProvider>
    </AccessibilityProvider>
  );
};

export default MainApp;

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
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#b8b8b8',
    textAlign: 'center',
  },
  
  // Font sizes
  largeFontSize: {
    fontSize: 20,
  },
  smallFontSize: {
    fontSize: 14,
  },
  largeSubtitleSize: {
    fontSize: 18,
  },
  smallSubtitleSize: {
    fontSize: 14,
  },
  
  // Sections
  accessibilitySection: {
    marginBottom: 32,
  },
  audioSection: {
    marginBottom: 32,
  },
  audioListSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  
  // Audio items
  audioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2d2d44',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  audioInfo: {
    flex: 1,
    marginRight: 12,
  },
  audioActions: {
    flexDirection: 'row',
    gap: 8,
  },
  audioName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  audioDetails: {
    fontSize: 14,
    color: '#b8b8b8',
  },
  
  // Buttons
  accessibilityButton: {
    marginBottom: 12,
  },
  importButton: {
    marginBottom: 12,
  },
  playButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    minWidth: 90,
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    minWidth: 80,
  },
  advancedButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    minWidth: 85,
  },
  mergeButton: {
    marginTop: 16,
  },
  
  // Quick Actions
  quickActionsSection: {
    marginBottom: 32,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  quickActionButton: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  
  // Keyboard shortcuts
  keyboardSection: {
    marginBottom: 32,
  },
  shortcutsContainer: {
    backgroundColor: '#2d2d44',
    padding: 16,
    borderRadius: 12,
  },
  shortcutText: {
    fontSize: 14,
    color: '#b8b8b8',
    marginBottom: 8,
    lineHeight: 20,
  },
  
  // Screen reader info
  screenReaderInfo: {
    fontSize: 14,
    color: '#4a90e2',
    fontWeight: '500',
  },
  
  // Permission warning
  permissionWarning: {
    fontSize: 14,
    color: '#f39c12',
    textAlign: 'center',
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
  
  // Footer
  footer: {
    alignItems: 'center',
    marginTop: 32,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#2d2d44',
  },
  footerText: {
    fontSize: 14,
    color: '#b8b8b8',
    fontStyle: 'italic',
  },
});