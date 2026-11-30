import React from 'react';
import { TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme';
import Text from './Text';

/**
 * Chip seleccionable (toggle). Útil para filtros y tags.
 */
const Chip = ({ label, selected = false, onPress, style, leadingIcon }) => {
  const { colors, radii, spacing, shadows } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        {
          backgroundColor: selected ? colors.brand : colors.surface,
          borderRadius: radii.full,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm + 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          borderWidth: selected ? 0 : 0.5,
          borderColor: colors.border,
        },
        shadows.sm,
        style,
      ]}
    >
      {leadingIcon ? React.cloneElement(leadingIcon, { size: 14, color: selected ? '#fff' : colors.textMuted }) : null}
      <Text
        variant="caption"
        color={selected ? '#fff' : colors.text}
        style={{ fontFamily: 'Inter_600SemiBold' }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

export default Chip;
