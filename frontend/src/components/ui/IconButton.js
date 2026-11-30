import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../theme';
import Text from './Text';

/**
 * IconButton — botón circular cuadrado para iconos lucide.
 *  variant: 'plain' | 'soft' | 'solid'
 */
const IconButton = ({
  icon,
  onPress,
  size = 40,
  iconSize,
  variant = 'plain',
  badge = null,
  color,
  style,
  disabled = false,
}) => {
  const { colors, radii, shadows } = useTheme();
  const bg = variant === 'soft' ? colors.surface
           : variant === 'solid' ? colors.brand
           : 'transparent';
  const fg = color || (variant === 'solid' ? '#fff' : colors.text);
  const _iconSize = iconSize || Math.round(size * 0.5);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={[
        {
          width: size,
          height: size,
          borderRadius: radii.full,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.5 : 1,
        },
        variant === 'soft' && [shadows.sm, { borderWidth: 0.5, borderColor: colors.border }],
        style,
      ]}
    >
      {icon ? React.cloneElement(icon, { size: _iconSize, color: fg }) : null}
      {badge != null && badge !== 0 ? (
        <View
          style={{
            position: 'absolute', top: 0, right: 0,
            minWidth: 18, height: 18, paddingHorizontal: 5,
            borderRadius: 9,
            backgroundColor: colors.danger,
            alignItems: 'center', justifyContent: 'center',
            borderWidth: 2, borderColor: colors.bg,
          }}
        >
          <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 10 }}>
            {Number(badge) > 99 ? '99+' : badge}
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

export default IconButton;
