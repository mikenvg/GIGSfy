import React from 'react';
import { View, Image } from 'react-native';
import { useTheme } from '../../theme';
import Text from './Text';

/**
 * Avatar — circular con foto o iniciales.
 *  size: number (px). Default 40.
 *  source: { uri } o null
 *  name: string para iniciales fallback
 *  ring: bool (anillo de color marca)
 *  frameColor: string (color del frame badge personalizado)
 *  frameWidth: number (grosor del frame badge personalizado)
 */
const Avatar = ({ size = 40, source, name = '', ring = false, frameColor, frameWidth, style }) => {
  const { colors } = useTheme();
  const initials = (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase() || '?';

  const inner = size - (ring ? 6 : frameWidth ? frameWidth * 2 : 0);
  return (
    <View
      style={[
        {
          width: size, height: size, borderRadius: size / 2,
          alignItems: 'center', justifyContent: 'center',
          backgroundColor: frameColor || (ring ? colors.brand : 'transparent'),
          borderWidth: frameWidth ? frameWidth : 0,
          borderColor: frameColor || 'transparent',
        },
        style,
      ]}
    >
      {source?.uri ? (
        <Image
          source={source}
          style={{
            width: inner, height: inner, borderRadius: inner / 2,
            backgroundColor: colors.surfaceAlt,
          }}
        />
      ) : (
        <View
          style={{
            width: inner, height: inner, borderRadius: inner / 2,
            backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Text
            color={colors.brandSoftFg}
            style={{
              fontFamily: 'Inter_700Bold',
              fontSize: size * 0.38,
              lineHeight: size * 0.46,
              includeFontPadding: false,
              textAlignVertical: 'center',
              textAlign: 'center',
            }}
          >
            {initials}
          </Text>
        </View>
      )}
    </View>
  );
};

export default Avatar;
