import React from 'react';
import { Text as RNText } from 'react-native';
import { useTheme } from '../../theme';

/**
 * Text base con variants tipográficas.
 * variant: 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'bodyMd' | 'bodyStr' | 'small' | 'caption' | 'overline' | 'button'
 * tone:    'default' | 'muted' | 'inverted' | 'brand' | 'success' | 'danger' | 'warning'
 */
const Text = ({ variant = 'body', tone = 'default', style, color, children, ...rest }) => {
  const { colors, typography } = useTheme();
  const variantStyle = typography[variant] || typography.body;
  const toneMap = {
    default:  colors.text,
    muted:    colors.textMuted,
    inverted: colors.textInverted,
    onBrand:  colors.textOnBrand,
    brand:    colors.brand,
    success:  colors.success,
    danger:   colors.danger,
    warning:  colors.warning,
  };
  return (
    <RNText
      allowFontScaling
      style={[variantStyle, { color: color || toneMap[tone] || colors.text }, style]}
      {...rest}
    >
      {children}
    </RNText>
  );
};

export default Text;
