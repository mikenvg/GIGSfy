import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme';

/**
 * Card — superficie elevada, con padding y radio uniformes.
 *  variant: 'plain' | 'elevated' | 'outlined'
 *  padding: 'none' | 'sm' | 'md' | 'lg'
 */
const Card = ({
  children,
  variant = 'elevated',
  padding = 'md',
  onPress,
  style,
  ...rest
}) => {
  const { colors, radii, spacing, shadows } = useTheme();
  const padMap = { none: 0, sm: spacing.sm, md: spacing.lg, lg: spacing.xl };

  const base = {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: padMap[padding],
  };
  const variantStyle =
    variant === 'elevated' ? [shadows.md, { borderWidth: 0.5, borderColor: colors.border }]
    : variant === 'outlined' ? { borderWidth: 1, borderColor: colors.border }
    : null;

  const Comp = onPress ? TouchableOpacity : View;
  return (
    <Comp
      onPress={onPress}
      activeOpacity={onPress ? 0.85 : undefined}
      style={[base, variantStyle, style]}
      {...rest}
    >
      {children}
    </Comp>
  );
};

export default Card;
