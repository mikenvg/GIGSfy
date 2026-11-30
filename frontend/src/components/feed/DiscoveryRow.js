import React from 'react';
import { View, ScrollView, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { BadgeCheck, MapPin, Star } from 'lucide-react-native';
import { Text, Avatar } from '../ui';
import { useTheme } from '../../theme';

/**
 * Carrusel horizontal de tarjetas de descubrimiento.
 *  variant: 'artists' | 'promoters' | 'events'
 */
const DiscoveryRow = ({ title, items, variant, navigation }) => {
  const { colors, spacing, radii } = useTheme();
  if (!items || items.length === 0) return null;

  const onPress = (it) => {
    if (variant === 'events') return navigation.navigate('EventDetail', { eventId: it.id });
    if (variant === 'promoters') return navigation.navigate('PromoterProfile', { promotor: it });
    return navigation.navigate('ArtistProfile', { artist: it });
  };

  return (
    <View style={{ marginBottom: spacing['3xl'] }}>
      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.md }}>
        <Text variant="h2">{title}</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
      >
        {items.map(it => (
          <TouchableOpacity
            key={it.id}
            activeOpacity={0.85}
            onPress={() => onPress(it)}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.lg,
              },
            ]}
          >
            {variant === 'events' ? (
              <>
                {it.image_url ? (
                  <Image source={{ uri: it.image_url }} style={styles.eventImage} resizeMode="cover" />
                ) : (
                  <View style={[styles.eventImage, { backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }]}>
                    <Text variant="overline" tone="muted">SIN IMAGEN</Text>
                  </View>
                )}
                <View style={{ padding: 12 }}>
                  <Text variant="bodyStr" numberOfLines={1}>{it.name}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                    <MapPin size={11} color={colors.textMuted} />
                    <Text variant="caption" tone="muted" numberOfLines={1}>{it.location || '—'}</Text>
                  </View>
                  <Text variant="caption" color={colors.brand} style={{ marginTop: 6, fontFamily: 'Inter_700Bold' }}>
                    {new Date(it.date).toLocaleDateString('es-ES', { day:'2-digit', month:'short' })}
                  </Text>
                </View>
              </>
            ) : (
              <View style={{ padding: 14, alignItems: 'center' }}>
                <Avatar size={68} source={it.avatar_url ? { uri: it.avatar_url } : null} name={it.name} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10 }}>
                  <Text variant="bodyStr" numberOfLines={1}>{it.name}</Text>
                  {it.verified ? <BadgeCheck size={14} color={colors.brand} /> : null}
                </View>
                {it.location ? (
                  <Text variant="caption" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>{it.location}</Text>
                ) : null}
                {it.rating_count > 0 ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
                    <Star size={12} color="#f59e0b" fill="#f59e0b" />
                    <Text variant="caption" style={{ fontFamily: 'Inter_700Bold' }}>{Number(it.rating_avg).toFixed(1)}</Text>
                    <Text variant="caption" tone="muted">({it.rating_count})</Text>
                  </View>
                ) : null}
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 180,
    borderWidth: 0.5,
    overflow: 'hidden',
  },
  eventImage: {
    width: '100%',
    height: 110,
  },
});

export default DiscoveryRow;
