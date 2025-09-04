import React from 'react';
import { Stack } from 'expo-router';
import { AccessibilityProvider } from '../contexts/AccessibilityContext';
import { AudioProvider } from '../contexts/AudioContext';
import { KeyboardHandler } from '../components/KeyboardHandler';

export default function RootLayout() {
  return (
    <AccessibilityProvider>
      <AudioProvider>
        <KeyboardHandler>
          <Stack
            screenOptions={{
              headerShown: false, // Remove a barra de navegação superior
              contentStyle: { backgroundColor: '#1a1a2e' },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="editor" />
            <Stack.Screen name="merge" />
            <Stack.Screen name="advanced" />
          </Stack>
        </KeyboardHandler>
      </AudioProvider>
    </AccessibilityProvider>
  );
}