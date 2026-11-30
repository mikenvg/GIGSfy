import React, { useCallback, useState } from 'react';
import { View, FlatList, RefreshControl, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { UserCheck, Calendar, MapPin, Clock, Mic2, CalendarRange } from 'lucide-react-native';
import { Screen, Header, Text, Card, Avatar, Badge, Chip, EmptyState } from '../components/ui';
import { useTheme } from '../theme';
import { favoritesAPI } from '../services/api';
import FavoriteButton from '../components/FavoriteButton';

const parseGenres = (genres) => {
  if (!genres) return [];
  if (Array.isArray(genres)) return genres;
  try { return JSON.parse(genres); } catch { return []; }
};

const formatDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
};

const FavoritesScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const [tab, setTab] = useState('artists');
  const [artists, setArtists] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [aRes, eRes] = await Promise.all([
        favoritesAPI.getArtists().catch(() => null),
        favoritesAPI.getEvents().catch(() => null),
      ]);
      if (aRes?.success) setArtists(aRes.data || []);
      if (eRes?.success) setEvents(eRes.data || []);
    } catch {}
  };

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => { setLoading(true); await load(); if (alive) setLoading(false); })();
    return () => { alive = false; };
  }, []));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const renderArtist = ({ item }) => {
    const genres = parseGenres(item.genres).slice(0, 3);
    return (
      <Card variant="elevated" padding="md" onPress={() => navigation.navigate('ArtistProfile', { artist: item })}>
        <View style={{ position: 'absolute', top: 10, right: 10, zIndex: 5 }}>
          <FavoriteButton type="artist" id={item.id} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm, paddingRight: 36 }}>
          <Avatar size={48} source={item.avatar_url ? { uri: item.avatar_url } : null} name={item.name} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStr" numberOfLines={1}>{item.name}</Text>
            {item.location ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <MapPin size={11} color={colors.textMuted} />
                <Text variant="caption" tone="muted" numberOfLines={1}>{item.location}</Text>
              </View>
            ) : null}
          </View>
        </View>
        {item.bio ? (
          <Text variant="small" tone="muted" numberOfLines={2} style={{ marginBottom: spacing.sm }}>{item.bio}</Text>
        ) : null}
        {genres.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {genres.map(g => <Badge key={g} tone="brand">{g}</Badge>)}
          </View>
        ) : null}
      </Card>
    );
  };

  const renderEvent = ({ item }) => (
    <Card variant="elevated" padding="md" onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}>
      <View style={{ position: 'absolute', top: 10, right: 10, zIndex: 5 }}>
        <FavoriteButton type="event" id={item.id} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm, paddingRight: 36 }}>
        {item.type ? <Badge tone="brand">{item.type}</Badge> : null}
      </View>
      <Text variant="bodyStr" numberOfLines={2} style={{ marginBottom: spacing.sm }}>{item.name}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, rowGap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Calendar size={12} color={colors.textMuted} />
          <Text variant="caption" tone="muted">{formatDate(item.date)}</Text>
        </View>
        {item.time ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Clock size={12} color={colors.textMuted} />
            <Text variant="caption" tone="muted">{item.time}</Text>
          </View>
        ) : null}
        {item.location ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <MapPin size={12} color={colors.textMuted} />
            <Text variant="caption" tone="muted" numberOfLines={1}>{item.location}</Text>
          </View>
        ) : null}
      </View>
      {item.budget ? (
        <Text variant="bodyStr" tone="success" style={{ marginTop: spacing.sm }}>
          {Number(item.budget).toLocaleString('es-ES')} €
        </Text>
      ) : null}
    </Card>
  );

  const data = tab === 'artists' ? artists : events;
  const render = tab === 'artists' ? renderArtist : renderEvent;

  return (
    <Screen>
      <Header
        title="Siguiendo"
        subtitle={`${artists.length + events.length} ${artists.length + events.length === 1 ? 'seguido' : 'seguidos'}`}
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={{ flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
        <Chip
          label={`Artistas (${artists.length})`}
          selected={tab === 'artists'}
          onPress={() => setTab('artists')}
          leadingIcon={<Mic2 />}
        />
        <Chip
          label={`Eventos (${events.length})`}
          selected={tab === 'events'}
          onPress={() => setTab('events')}
          leadingIcon={<CalendarRange />}
        />
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          renderItem={render}
          contentContainerStyle={[
            { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
            data.length === 0 && { flexGrow: 1, justifyContent: 'center' },
          ]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
          ListEmptyComponent={
            <EmptyState
              icon={<UserCheck />}
              title={`No sigues ${tab === 'artists' ? 'artistas' : 'eventos'} aún`}
              description={`Pulsa seguir en cualquier ${tab === 'artists' ? 'artista' : 'evento'} para verlo aquí.`}
            />
          }
        />
      )}
    </Screen>
  );
};

export default FavoritesScreen;
