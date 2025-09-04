import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useAccessibility } from '../contexts/AccessibilityContext';

interface AccessibleButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const AccessibleButton: React.FC<AccessibleButtonProps> = ({
  title,
  onPress,
  disabled = false,
  variant = 'primary',
  accessibilityLabel,
  accessibilityHint,
  style,
  textStyle,
  icon,
}) => {
  const { isHighContrast, fontSize } = useAccessibility();

  const getButtonStyle = (): ViewStyle => {
    const baseStyle = styles.button;
    const variantStyle = styles[variant];
    const contrastStyle = isHighContrast ? styles.highContrast : {};
    const disabledStyle = disabled ? styles.disabled : {};

    return {
      ...baseStyle,
      ...variantStyle,
      ...contrastStyle,
      ...disabledStyle,
      ...style,
    };
  };

  const getTextStyle = (): TextStyle => {
    const baseTextStyle = styles.buttonText;
    const variantTextStyle = styles[`${variant}Text`];
    const fontSizeStyle = styles[`fontSize${fontSize.charAt(0).toUpperCase() + fontSize.slice(1)}`];
    const contrastTextStyle = isHighContrast ? styles.highContrastText : {};
    const disabledTextStyle = disabled ? styles.disabledText : {};

    return {
      ...baseTextStyle,
      ...variantTextStyle,
      ...fontSizeStyle,
      ...contrastTextStyle,
      ...disabledTextStyle,
      ...textStyle,
    };
  };

  return (
    <TouchableOpacity
      style={getButtonStyle()}
      onPress={onPress}
      disabled={disabled}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
    >
      {icon}
      <Text style={getTextStyle()}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44, // Minimum touch target
    gap: 8,
  },
  
  // Variants
  primary: {
    backgroundColor: '#4a90e2',
  },
  secondary: {
    backgroundColor: '#6c757d',
    borderWidth: 1,
    borderColor: '#495057',
  },
  danger: {
    backgroundColor: '#dc3545',
  },

  // Text styles
  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryText: {
    color: '#ffffff',
  },
  secondaryText: {
    color: '#ffffff',
  },
  dangerText: {
    color: '#ffffff',
  },

  // Font sizes
  fontSizeSmall: {
    fontSize: 14,
  },
  fontSizeMedium: {
    fontSize: 16,
  },
  fontSizeLarge: {
    fontSize: 18,
  },

  // High contrast
  highContrast: {
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  highContrastText: {
    fontWeight: 'bold',
  },

  // Disabled state
  disabled: {
    opacity: 0.5,
  },
  disabledText: {
    color: '#6c757d',
  },
});