import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { usersAPI } from '../services/api';
import NotificationBell from '../components/NotificationBell';
import FavoriteButton from '../components/FavoriteButton';

const GENRE_COLORS = [
  { bg: '#ede9fe', text: '#5b21b6' },
  { bg: '#fef3c7', text: '#92400e' },
  { bg: '#dcfce7', text: '#166534' },
  { bg: '#fee2e2', text: '#991b1b' },
  { bg: '#e0f2fe', text: '#0c4a6e' },
];

const ArtistsListScreen = ({ navigation }) => {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [activeGenre, setActiveGenre] = useState('');
  const [activeCity, setActiveCity] = useState('');
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try { await logout(); } catch (e) { console.error(e); }
  };

  const loadArtists = useCallback(async () => {
    try {
      const response = await usersAPI.getArtists();
      if (response.success) setArtists(response.data);
    } catch (error) {
      Alert.alert('Error', 'No se pudieron cargar los artistas. Comprueba tu conexión.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadArtists(); }, [loadArtists]);

  const handleRefresh = () => { setRefreshing(true); loadArtists(); };

  const parseGenres = (genres) => {
    if (!genres) return [];
    if (Array.isArray(genres)) return genres;
    try { return JSON.parse(genres); } catch { return []; }
  };

  const allGenres = [...new Set(
    artists.flatMap(a => parseGenres(a.genres))
  )].slice(0, 6);

  const allCities = [...new Set(
    artists.map(a => a.location?.split(',')[0]?.trim()).filter(Boolean)
  )].slice(0, 6);

  const filteredArtists = artists.filter(artist => {
    const genres = parseGenres(artist.genres);
    const q = searchText.toLowerCase();
    const matchesSearch = !q ||
      artist.name.toLowerCase().includes(q) ||
      (artist.bio || '').toLowerCase().includes(q) ||
      (artist.location || '').toLowerCase().includes(q);
    const matchesGenre = !activeGenre || genres.includes(activeGenre);
    const matchesCity = !activeCity || (artist.location?.split(',')[0]?.trim() === activeCity);
    return matchesSearch && matchesGenre && matchesCity;
  });

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  };

  const renderArtistItem = ({ item }) => {
    const genres = parseGenres(item.genres);
    return (
      <TouchableOpacity
        style={styles.artistCard}
        activeOpacity={0.92}
        onPress={() => navigation.navigate('ArtistProfile', { artist: item })}
      >
        <View style={styles.cardFavWrap}>
          <FavoriteButton type="artist" id={item.id} />
        </View>
        <View style={styles.cardTop}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
          </View>
          <View style={styles.artistMeta}>
            <View style={styles.nameRow}>
              <Text style={styles.artistName}>{item.name}</Text>
              {item.verified && (
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedText}>✓ Verificado</Text>
                </View>
              )}
            </View>
            <Text style={styles.artistLocation}>📍 {item.location || 'España'}</Text>
          </View>
        </View>

        <Text style={styles.artistBio} numberOfLines={3}>
          {item.bio || 'Sin descripción disponible.'}
        </Text>

        {genres.length > 0 && (
          <View style={styles.genreRow}>
            {genres.slice(0, 3).map((g, i) => {
              const c = GENRE_COLORS[i % GENRE_COLORS.length];
              return (
                <View key={g} style={[styles.genreChip, { backgroundColor: c.bg }]}>
                  <Text style={[styles.genreChipText, { color: c.text }]}>{g}</Text>
                </View>
              );
            })}
            {genres.length > 3 && (
              <Text style={styles.moreGenres}>+{genres.length - 3}</Text>
            )}
          </View>
        )}

        {item.phone && (
          <View style={styles.contactRow}>
            <Text style={styles.contactText}>📱 {item.phone}</Text>
          </View>
        )}
        <Text style={styles.tapHint}>Ver perfil completo →</Text>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.avatarCircle}
            onPress={() => navigation.navigate('ProfileTab')}
            activeOpacity={0.8}
          >
            <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
          </TouchableOpacity>
          <Text style={styles.greeting}>Hola, {user?.name?.split(' ')[0]} 👋</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <NotificationBell tone="light" />
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutButtonText}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.divider} />
      <Text style={styles.title}>Artistas disponibles</Text>
      <Text style={styles.subtitle}>Encuentra el talento para tu próximo evento</Text>

      <TextInput
        style={styles.searchInput}
        placeholder="Buscar artistas, géneros, ciudades..."
        placeholderTextColor="#94a3b8"
        value={searchText}
        onChangeText={setSearchText}
      />

      {allGenres.length > 0 && (
        <>
          <Text style={styles.filterLabel}>🎵 Género</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContainer}
          >
            {['', ...allGenres].map(genre => (
              <TouchableOpacity
                key={genre}
                style={[styles.filterChip, activeGenre === genre && styles.filterChipActive]}
                onPress={() => setActiveGenre(genre)}
              >
                <Text style={[styles.filterChipText, activeGenre === genre && styles.filterChipTextActive]}>
                  {genre === '' ? 'Todos' : genre}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      )}

      {allCities.length > 0 && (
        <>
          <Text style={styles.filterLabel}>📍 Ciudad</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContainer}
          >
            {['', ...allCities].map(city => (
              <TouchableOpacity
                key={city}
                style={[styles.filterChip, activeCity === city && styles.filterChipActive]}
                onPress={() => setActiveCity(city)}
              >
                <Text style={[styles.filterChipText, activeCity === city && styles.filterChipTextActive]}>
                  {city === '' ? 'Todas' : city}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#285A48" />
        <Text style={styles.loadingText}>Cargando artistas...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredArtists}
        renderItem={renderArtistItem}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#285A48']} />
        }
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎤</Text>
            <Text style={styles.emptyText}>Sin artistas disponibles</Text>
            <Text style={styles.emptySubtext}>Vuelve más tarde o ajusta los filtros</Text>
          </View>
        }
      />

      {/* FAB crear evento */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('CreateEvent')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9' },
  loadingText: { marginTop: 12, fontSize: 15, color: '#64748b' },
  listContainer: { paddingBottom: 96 },

  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingTop: 64,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    marginBottom: 8,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 0,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#285A48',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#285A48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginTop: 14, marginBottom: 14 },
  greeting: { fontSize: 13, color: '#64748b' },
  title: { fontSize: 22, fontWeight: '800', color: '#0f172a', marginBottom: 2 },
  subtitle: { fontSize: 13, color: '#64748b', marginBottom: 10 },
  logoutButton: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  logoutButtonText: { color: '#dc2626', fontSize: 13, fontWeight: '700' },

  searchInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 15,
    color: '#0f172a',
    marginBottom: 12,
  },
  filterLabel: { fontSize: 11, fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginTop: 10, marginBottom: 6 },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
    paddingBottom: 4,
  },
  filterChip: {
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  filterChipActive: { backgroundColor: '#285A48', borderColor: '#285A48' },
  filterChipText: { fontSize: 13, color: '#475569', fontWeight: '600' },
  filterChipTextActive: { color: '#ffffff' },

  artistCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
    position: 'relative',
  },
  cardFavWrap: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 5,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#285A48',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  artistMeta: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  artistName: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  verifiedBadge: { backgroundColor: '#dcfce7', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  verifiedText: { fontSize: 11, color: '#16a34a', fontWeight: '700' },
  artistLocation: { fontSize: 13, color: '#64748b', fontWeight: '500' },

  artistBio: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 21,
    marginBottom: 12,
  },
  genreRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  genreChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  genreChipText: { fontSize: 12, fontWeight: '700' },
  moreGenres: { fontSize: 12, color: '#94a3b8', alignSelf: 'center' },

  contactRow: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 10 },
  contactText: { fontSize: 13, color: '#475569', fontWeight: '500' },
  tapHint: { fontSize: 12, color: '#285A48', fontWeight: '600', marginTop: 10, textAlign: 'right' },

  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#285A48',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#285A48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  fabText: { color: '#fff', fontSize: 32, fontWeight: '300', lineHeight: 36 },

  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#334155', marginBottom: 6 },
  emptySubtext: { fontSize: 14, color: '#94a3b8', textAlign: 'center' },
});

export default ArtistsListScreen;
