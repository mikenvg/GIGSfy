import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, ScrollView, ActivityIndicator, Alert, RefreshControl, TouchableOpacity } from 'react-native';
import {
  Search, MapPin, Phone, X, SlidersHorizontal, BadgeCheck,
} from 'lucide-react-native';
import { Screen, Header, Text, Card, Input, Chip, Badge, Avatar, EmptyState } from '../components/ui';
import { useTheme } from '../theme';
import { usersAPI } from '../services/api';

const parseGenres = (g) => {
  if (!g) return [];
  if (Array.isArray(g)) return g;
  try { return JSON.parse(g); } catch { return []; }
};

const SearchArtistsScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [city, setCity] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await usersAPI.getArtists();
      if (res?.success) setArtists(res.data || []);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar los artistas.');
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const allGenres  = [...new Set(artists.flatMap(a => parseGenres(a.genres)))].slice(0, 8);
  const allCities  = [...new Set(artists.map(a => a.location?.split(',')[0]?.trim()).filter(Boolean))].slice(0, 5);

  const filtered = artists.filter(a => {
    const s = q.toLowerCase();
    const genres = parseGenres(a.genres);
    const matchQ = !s ||
      a.name?.toLowerCase().includes(s) ||
      (a.bio || '').toLowerCase().includes(s) ||
      (a.location || '').toLowerCase().includes(s);
    const matchGenre = !genre || genres.includes(genre);
    const matchCity = !city || (a.location || '').includes(city);
    return matchQ && matchGenre && matchCity;
  });

  const hasFilters = q || genre || city;
  const clear = () => { setQ(''); setGenre(''); setCity(''); };

  const renderArtist = ({ item }) => {
    const genres = parseGenres(item.genres);
    return (
      <Card variant="elevated" padding="md" onPress={() => navigation.navigate('ArtistProfile', { artist: item })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm }}>
          <Avatar size={52} source={item.avatar_url ? { uri: item.avatar_url } : null} name={item.name} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text variant="bodyStr" numberOfLines={1} style={{ flex: 1 }}>{item.name}</Text>
              {item.verified ? <BadgeCheck size={16} color={colors.success} /> : null}
            </View>
            {item.location ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <MapPin size={11} color={colors.textMuted} />
                <Text variant="caption" tone="muted" numberOfLines={1}>{item.location}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {item.bio ? (
          <Text variant="small" tone="muted" numberOfLines={3} style={{ marginBottom: spacing.sm }}>{item.bio}</Text>
        ) : null}

        {genres.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: item.phone ? spacing.sm : 0 }}>
            {genres.slice(0, 4).map(g => <Badge key={g} tone="brand">{g}</Badge>)}
          </View>
        ) : null}

        {item.phone ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Phone size={11} color={colors.textMuted} />
            <Text variant="caption" tone="muted">{item.phone}</Text>
          </View>
        ) : null}
      </Card>
    );
  };

  return (
    <Screen>
      <Header
        title="Buscar artistas"
        subtitle="Encuentra el talento para tu próximo evento"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <Input
          iconLeft={<Search />}
          placeholder="Busca por nombre, género o ciudad"
          value={q}
          onChangeText={setQ}
          autoCorrect={false}
        />
      </View>

      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.xs }}>
        {allGenres.length > 0 ? (
          <>
            <Text variant="overline" tone="muted">Género</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              <Chip label="Todos" selected={genre === ''} onPress={() => setGenre('')} />
              {allGenres.map(g => (
                <Chip key={g} label={g} selected={genre === g} onPress={() => setGenre(g)} />
              ))}
            </ScrollView>
          </>
        ) : null}

        {allCities.length > 0 ? (
          <>
            <Text variant="overline" tone="muted" style={{ marginTop: spacing.xs }}>Ciudad</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              <Chip label="Todas" selected={city === ''} onPress={() => setCity('')} />
              {allCities.map(c => (
                <Chip key={c} label={c} selected={city === c} onPress={() => setCity(c)} />
              ))}
            </ScrollView>
          </>
        ) : null}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm }}>
          <Text variant="caption" tone="muted">
            {filtered.length} artista{filtered.length !== 1 ? 's' : ''}
          </Text>
          {hasFilters ? (
            <TouchableOpacity onPress={clear} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <X size={12} color={colors.brand} />
              <Text variant="caption" tone="brand" style={{ fontFamily: 'Inter_700Bold' }}>Limpiar filtros</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderArtist}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={[
            { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
            filtered.length === 0 && { flexGrow: 1, justifyContent: 'center' },
          ]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brand} />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<SlidersHorizontal />}
              title="Sin resultados"
              description="Prueba con otros filtros o términos."
            />
          }
        />
      )}
    </Screen>
  );
};

export default SearchArtistsScreen;
