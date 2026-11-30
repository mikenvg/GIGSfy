import React from 'react';
import { View } from 'react-native';
import { Mic2, Building2 } from 'lucide-react-native';
import { useTheme } from '../theme';
import { Text } from './ui';

/** Etiqueta compacta que distingue artistas y promotores (chat, listados). */
const RoleBadge = ({ role, style }) => {
  const { colors, radii } = useTheme();
  if (role !== 'artista' && role !== 'promotor') return null;

  const isArtist = role === 'artista';
  const bg = isArtist ? colors.brandSoft : colors.infoSoft;
  const fg = isArtist ? colors.brandSoftFg : colors.info;
  const Icon = isArtist ? Mic2 : Building2;

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          backgroundColor: bg,
          borderRadius: radii.full,
          paddingHorizontal: 7,
          paddingVertical: 2,
        },
        style,
      ]}
    >
      <Icon size={11} color={fg} />
      <Text variant="caption" color={fg} style={{ fontFamily: 'Inter_700Bold', fontSize: 11 }}>
        {isArtist ? 'Artista' : 'Promotor'}
      </Text>
    </View>
  );
};

export default RoleBadge;
