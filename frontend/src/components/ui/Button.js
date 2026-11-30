import React from 'react';
import { TouchableOpacity, View, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import Text from './Text';

/**
 * Button — variante única con tamaños y estados.
 *  variant: 'primary' | 'secondary' | 'ghost' | 'destructive' | 'outline'
 *  size:    'sm' | 'md' | 'lg'
 *  iconLeft / iconRight: nodes de lucide-react-native (se les pasa color/size)
 */
const Button = ({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  iconLeft,
  iconRight,
  fullWidth = false,
  style,
  textStyle,
}) => {
  const { colors, radii, spacing } = useTheme();
  const isDisabled = disabled || loading;

  const sizes = {
    sm: { h: 36, px: spacing.md, fontSize: 13, iconSize: 16 },
    md: { h: 44, px: spacing.lg, fontSize: 15, iconSize: 18 },
    lg: { h: 52, px: spacing.xl, fontSize: 16, iconSize: 20 },
  };
  const s = sizes[size];

  const variants = {
    primary:     { bg: colors.brand,       fg: colors.textOnBrand, border: 'transparent' },
    secondary:   { bg: colors.surfaceAlt,  fg: colors.text,        border: 'transparent' },
    ghost:       { bg: 'transparent',      fg: colors.brand,       border: 'transparent' },
    outline:     { bg: 'transparent',      fg: colors.text,        border: colors.borderStrong },
    destructive: { bg: colors.danger,      fg: '#fff',             border: 'transparent' },
  };
  const v = variants[variant];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
      style={[
        styles.btn,
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          borderWidth: variant === 'outline' ? 1 : 0,
          height: s.h,
          paddingHorizontal: s.px,
          borderRadius: radii.md,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: isDisabled ? 0.55 : 1,
        },
        fullWidth && { width: '100%' },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} size="small" />
      ) : (
        <View style={styles.row}>
          {iconLeft ? React.cloneElement(iconLeft, { size: s.iconSize, color: v.fg }) : null}
          {typeof children === 'string' ? (
            <Text variant="button" color={v.fg} style={[{ fontSize: s.fontSize }, textStyle]}>
              {children}
            </Text>
          ) : children}
          {iconRight ? React.cloneElement(iconRight, { size: s.iconSize, color: v.fg }) : null}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});

export default Button;
