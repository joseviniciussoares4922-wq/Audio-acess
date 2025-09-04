import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { useAccessibility } from '../contexts/AccessibilityContext';

interface KeyboardHandlerProps {
  onSpacePress?: () => void;
  onEnterPress?: () => void;
  onContrastToggle?: () => void;
  children: React.ReactNode;
}

export const KeyboardHandler: React.FC<KeyboardHandlerProps> = ({
  onSpacePress,
  onEnterPress,
  onContrastToggle,
  children,
}) => {
  const { toggleHighContrast } = useAccessibility();

  useEffect(() => {
    // Only handle keyboard events on web platform
    if (Platform.OS !== 'web') {
      return;
    }

    const handleKeyPress = (event: KeyboardEvent) => {
      // Prevent default behavior for accessibility shortcuts
      switch (event.code) {
        case 'Space':
          if (!event.target?.tagName?.match(/INPUT|TEXTAREA|SELECT/i)) {
            event.preventDefault();
            onSpacePress?.();
          }
          break;
        case 'Enter':
          if (!event.target?.tagName?.match(/INPUT|TEXTAREA|SELECT/i)) {
            event.preventDefault();
            onEnterPress?.();
          }
          break;
        case 'KeyC':
          if (event.ctrlKey || event.metaKey) {
            // Don't override copy functionality
            return;
          }
          if (!event.target?.tagName?.match(/INPUT|TEXTAREA|SELECT/i)) {
            event.preventDefault();
            onContrastToggle ? onContrastToggle() : toggleHighContrast();
          }
          break;
      }
    };

    // Add event listener
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyPress);
    }

    // Cleanup
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', handleKeyPress);
      }
    };
  }, [onSpacePress, onEnterPress, onContrastToggle, toggleHighContrast]);

  return <>{children}</>;
};