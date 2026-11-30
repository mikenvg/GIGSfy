import React, { useCallback, useState } from 'react';
import { ScrollView, View, RefreshControl, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Compass, Search, Users, Sparkles, Heart } from 'lucide-react-native';
import { Screen, Text, IconButton, EmptyState, Skeleton, Card, Avatar, Badge } from '../components/ui';
import { useTheme } from '../theme';
import DiscoveryRow from '../components/feed/DiscoveryRow';
import { feedAPI, favoritesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';

const DiscoverSkeleton = () => {
  const { spacing } = useTheme();
  const Row = ({ circle = false }) => (
    <View style={{ marginBottom: spacing['2xl'] }}>
      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.md, gap: 6 }}>
        <Skeleton width={180} height={20} radius={6} />
        <Skeleton width={120} height={12} radius={6} />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
      >
        {[0, 1, 2, 3].map(i => (
          <View key={i} style={{ width: 140, gap: 8 }}>
            <Skeleton width={140} height={140} radius={circle ? 70 : 14} />
            <Skeleton width={110} height={14} radius={6} />
            <Skeleton width={80} height={12} radius={6} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
  return (
    <View>
      <Row circle />
      <Row />
      <Row circle />
    </View>
  );
};

const DiscoverScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { totalCount: followingCount } = useFavorites();
  const [activeTab, setActiveTab] = useState('discover'); // 'discover' | 'following'
  const [data, setData] = useState({
    featured_artists: [], featured_promoters: [], upcoming_events: [],
    nearby_users: [], nearby_events: [], trending_media: [], trending_events: [],
    new_artists: [], new_promoters: [], meta: { has_location: false },
  });
  const [followingData, setFollowingData] = useState({ artists: [], events: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [discoverRes, artistsRes, eventsRes] = await Promise.all([
        feedAPI.getDiscovery(),
        favoritesAPI.getArtists().catch(() => ({ success: false })),
        favoritesAPI.getEvents().catch(() => ({ success: false })),
      ]);
      if (discoverRes?.success) setData(discoverRes.data || {});
      setFollowingData({
        artists: artistsRes?.success ? artistsRes.data || [] : [],
        events: eventsRes?.success ? eventsRes.data || [] : [],
      });
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      await load();
      if (alive) setLoading(false);
    })();
    return () => { alive = false; };
  }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  // Para artistas: prioriza promotores+eventos. Para promotores: prioriza artistas.
  const isArtist = user?.role === 'artista';
  const primary = isArtist
    ? { items: data.featured_promoters, title: 'Promotores destacados', subtitle: 'Los mejor valorados', variant: 'promoters' }
    : { items: data.featured_artists, title: 'Artistas destacados', subtitle: 'Los más populares', variant: 'artists' };
  const secondary = isArtist
    ? { items: data.featured_artists, title: 'Artistas para descubrir', subtitle: 'Inspírate', variant: 'artists' }
    : { items: data.featured_promoters, title: 'Promotores destacados', subtitle: 'Top en la plataforma', variant: 'promoters' };

  const isEmpty = !loading
    && !data.featured_artists?.length
    && !data.featured_promoters?.length
    && !data.upcoming_events?.length;

  const parseGenres = (g) => {
    if (!g) return [];
    if (Array.isArray(g)) return g;
    try { return JSON.parse(g); } catch { return []; }
  };

  const formatDate = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  };

  const renderFollowingContent = () => {
    const hasArtists = followingData.artists.length > 0;
    const hasEvents = followingData.events.length > 0;

    if (!hasArtists && !hasEvents) {
      return (
        <EmptyState
          icon={<Heart />}
          title="No sigues a nadie aún"
          description="Explora y sigue artistas o promotores para ver su contenido aquí."
          actionLabel="Explorar"
          onAction={() => setActiveTab('discover')}
        />
      );
    }

    return (
      <View style={{ padding: spacing.lg, gap: spacing.lg }}>
        {hasArtists && (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.md }}>
              <Users size={18} color={colors.brand} />
              <Text variant="h3">Artistas que sigues</Text>
              <Badge tone="brand">{followingData.artists.length}</Badge>
            </View>
            <View style={{ gap: spacing.sm }}>
              {followingData.artists.slice(0, 5).map(artist => (
                <Card
                  key={artist.id}
                  variant="elevated"
                  padding="sm"
                  onPress={() => navigation.navigate('ArtistProfile', { artist })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                    <Avatar size={44} source={artist.avatar_url ? { uri: artist.avatar_url } : null} name={artist.name} />
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyStr" numberOfLines={1}>{artist.name}</Text>
                      {artist.location && (
                        <Text variant="caption" tone="muted" numberOfLines={1}>{artist.location}</Text>
                      )}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 4 }}>
                      {parseGenres(artist.genres).slice(0, 2).map(g => (
                        <Badge key={g} tone="muted" size="sm">{g}</Badge>
                      ))}
                    </View>
                  </View>
                </Card>
              ))}
              {followingData.artists.length > 5 && (
                <TouchableOpacity
                  onPress={() => navigation.navigate('Favorites')}
                  style={{ alignItems: 'center', paddingVertical: spacing.sm }}
                >
                  <Text variant="small" tone="brand">Ver todos ({followingData.artists.length})</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {hasEvents && (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.md }}>
              <Sparkles size={18} color={colors.brand} />
              <Text variant="h3">Eventos guardados</Text>
              <Badge tone="brand">{followingData.events.length}</Badge>
            </View>
            <View style={{ gap: spacing.sm }}>
              {followingData.events.slice(0, 5).map(event => (
                <Card
                  key={event.id}
                  variant="elevated"
                  padding="sm"
                  onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                    <View style={{
                      width: 44, height: 44, borderRadius: 10,
                      backgroundColor: colors.brandSoft,
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Text variant="caption" tone="brand" style={{ fontFamily: 'Inter_700Bold' }}>
                        {formatDate(event.date)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyStr" numberOfLines={1}>{event.name}</Text>
                      {event.location && (
                        <Text variant="caption" tone="muted" numberOfLines={1}>{event.location}</Text>
                      )}
                    </View>
                    {event.type && <Badge tone="brand">{event.type}</Badge>}
                  </View>
                </Card>
              ))}
              {followingData.events.length > 5 && (
                <TouchableOpacity
                  onPress={() => navigation.navigate('Favorites')}
                  style={{ alignItems: 'center', paddingVertical: spacing.sm }}
                >
                  <Text variant="small" tone="brand">Ver todos ({followingData.events.length})</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <Screen translucentTop>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} progressViewOffset={insets.top} />}
      >
      {/* Header con tabs */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
          <Text variant="h1">Descubrir</Text>
          <IconButton
            icon={<Search />}
            variant="soft"
            size={40}
            onPress={() => navigation.navigate(isArtist ? 'SearchEvents' : 'SearchArtists')}
          />
        </View>

        {/* Tab switcher */}
        <View style={{
          flexDirection: 'row',
          backgroundColor: colors.surfaceAlt,
          borderRadius: 12,
          padding: 4,
          marginBottom: spacing.sm,
        }}>
          <TouchableOpacity
            onPress={() => setActiveTab('discover')}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 10,
              backgroundColor: activeTab === 'discover' ? colors.bg : 'transparent',
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <Compass size={16} color={activeTab === 'discover' ? colors.brand : colors.textMuted} />
            <Text style={{
              fontFamily: 'Inter_600SemiBold',
              fontSize: 13,
              color: activeTab === 'discover' ? colors.brand : colors.textMuted,
            }}>
              Explorar
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('following')}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 10,
              backgroundColor: activeTab === 'following' ? colors.bg : 'transparent',
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <Heart size={16} color={activeTab === 'following' ? colors.brand : colors.textMuted} />
            <Text style={{
              fontFamily: 'Inter_600SemiBold',
              fontSize: 13,
              color: activeTab === 'following' ? colors.brand : colors.textMuted,
            }}>
              Siguiendo {followingCount > 0 ? `(${followingCount})` : ''}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={{ height: spacing.sm }} />
        {loading ? (
          <DiscoverSkeleton />
        ) : activeTab === 'following' ? (
          renderFollowingContent()
        ) : isEmpty ? (
          <EmptyState
            icon={<Compass />}
            title="Aún no hay nada destacado"
            description="Vuelve más tarde para descubrir nuevos artistas, promotores y eventos."
          />
        ) : (
          <>
            <DiscoveryRow {...primary} navigation={navigation} />

            {/* Cerca de ti */}
            {data.nearby_users?.length > 0 ? (
              <DiscoveryRow
                title="Cerca de ti"
                subtitle={data.meta?.has_location
                  ? `A menos de ${data.meta?.radius_km ?? 50} km`
                  : 'En tu ciudad'}
                items={data.nearby_users}
                variant={isArtist ? 'promoters' : 'artists'}
                navigation={navigation}
              />
            ) : null}
            {data.nearby_events?.length > 0 ? (
              <DiscoveryRow
                title="Eventos cerca"
                subtitle="No te los pierdas"
                items={data.nearby_events}
                variant="events"
                navigation={navigation}
              />
            ) : (
              <DiscoveryRow
                title="Próximos eventos"
                subtitle="No te los pierdas"
                items={data.upcoming_events}
                variant="events"
                navigation={navigation}
              />
            )}

            {/* Trending semanal */}
            {data.trending_events?.length > 0 ? (
              <DiscoveryRow
                title="Trending esta semana"
                subtitle="Lo más popular en GIGSfy"
                items={data.trending_events}
                variant="events"
                navigation={navigation}
              />
            ) : null}

            <DiscoveryRow {...secondary} navigation={navigation} />

            {/* Nuevos en GIGSfy */}
            {(isArtist ? data.new_promoters : data.new_artists)?.length > 0 ? (
              <DiscoveryRow
                title="Nuevos en GIGSfy"
                subtitle="Llegaron esta semana"
                items={isArtist ? data.new_promoters : data.new_artists}
                variant={isArtist ? 'promoters' : 'artists'}
                navigation={navigation}
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
};

export default DiscoverScreen;
