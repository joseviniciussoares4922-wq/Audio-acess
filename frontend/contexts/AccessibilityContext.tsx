import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Appearance, AccessibilityInfo } from 'react-native';

interface AccessibilityContextType {
  isHighContrast: boolean;
  toggleHighContrast: () => void;
  isScreenReaderEnabled: boolean;
  colorScheme: 'light' | 'dark';
  fontSize: 'small' | 'medium' | 'large';
  setFontSize: (size: 'small' | 'medium' | 'large') => void;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

interface AccessibilityProviderProps {
  children: ReactNode;
}

export const AccessibilityProvider: React.FC<AccessibilityProviderProps> = ({ children }) => {
  const [isHighContrast, setIsHighContrast] = useState(false);
  const [isScreenReaderEnabled, setIsScreenReaderEnabled] = useState(false);
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>(Appearance.getColorScheme() || 'dark');
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');

  useEffect(() => {
    // Check if screen reader is enabled
    const checkScreenReader = async () => {
      const enabled = await AccessibilityInfo.isScreenReaderEnabled();
      setIsScreenReaderEnabled(enabled);
    };

    checkScreenReader();

    // Listen for screen reader changes
    const screenReaderListener = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setIsScreenReaderEnabled
    );

    // Listen for color scheme changes
    const colorSchemeListener = Appearance.addChangeListener(({ colorScheme }) => {
      setColorScheme(colorScheme || 'dark');
    });

    return () => {
      screenReaderListener?.remove();
      colorSchemeListener?.remove();
    };
  }, []);

  const toggleHighContrast = () => {
    setIsHighContrast(!isHighContrast);
  };

  const value: AccessibilityContextType = {
    isHighContrast,
    toggleHighContrast,
    isScreenReaderEnabled,
    colorScheme,
    fontSize,
    setFontSize,
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = (): AccessibilityContextType => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
};