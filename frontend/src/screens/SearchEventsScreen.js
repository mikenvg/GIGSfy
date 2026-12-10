import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, FlatList, ScrollView, ActivityIndicator, Alert, RefreshControl, TouchableOpacity } from 'react-native';
import {
  Search, Calendar, MapPin, Users, X, SlidersHorizontal, List, Map as MapIcon,
} from 'lucide-react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { Screen, Header, Text, Card, Input, Chip, Badge, Avatar, EmptyState } from '../components/ui';
import { useTheme } from '../theme';
import { eventsAPI } from '../services/api';

const formatDate = (d) =>
  new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

// Colores de pin por tipo de evento, coherentes con los badges de la lista.
const PIN_COLORS = {
  Festival: '#d97706',
  Concierto: '#7c3aed',
  Showcase: '#059669',
};
const PIN_DEFAULT = '#285A48';

const SearchEventsScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [city, setCity] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'
  const mapRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await eventsAPI.getEvents();
      if (res?.success) setEvents(res.data || []);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar los eventos.');
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const cities = [...new Set(events.map(e => e.location?.split(',')[1]?.trim()).filter(Boolean))].slice(0, 5);
  const types = ['Festival', 'Concierto', 'Showcase'];

  const filtered = events.filter(ev => {
    const s = q.toLowerCase();
    const matchQ = !s ||
      ev.name?.toLowerCase().includes(s) ||
      ev.description?.toLowerCase().includes(s) ||
      ev.location?.toLowerCase().includes(s) ||
      ev.promotor?.name?.toLowerCase().includes(s);
    const matchType = !type || ev.type === type;
    const matchCity = !city || ev.location?.includes(city);
    return matchQ && matchType && matchCity;
  });

  const hasFilters = q || type || city;
  const clear = () => { setQ(''); setType(''); setCity(''); };

  // Eventos con coordenadas, sobre los que se puede pintar un pin en el mapa.
  const mappable = filtered.filter(e => e.latitude != null && e.longitude != null);

  // Encuadra el mapa en todos los pines visibles cuando cambian los filtros o se entra al mapa.
  useEffect(() => {
    if (viewMode !== 'map' || !mapRef.current || mappable.length === 0) return;
    const t = setTimeout(() => {
      mapRef.current?.fitToCoordinates(
        mappable.map(e => ({ latitude: Number(e.latitude), longitude: Number(e.longitude) })),
        { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: true }
      );
    }, 400);
    return () => clearTimeout(t);
  }, [viewMode, mappable.length]);

  const renderEvent = ({ item }) => (
    <Card variant="elevated" padding="md" onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
        {item.type ? <Badge tone="brand">{item.type}</Badge> : <View />}
        {item.budget ? (
          <Text variant="bodyStr" tone="success">
            {Number(item.budget).toLocaleString('es-ES')} €
          </Text>
        ) : null}
      </View>
      <Text variant="bodyStr" style={{ marginBottom: 4 }} numberOfLines={2}>{item.name}</Text>
      {item.description ? (
        <Text variant="small" tone="muted" numberOfLines={2} style={{ marginBottom: spacing.sm }}>
          {item.description}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, rowGap: 4, marginBottom: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Calendar size={12} color={colors.textMuted} />
          <Text variant="caption" tone="muted">{formatDate(item.date)}</Text>
        </View>
        {item.location ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
            <MapPin size={12} color={colors.textMuted} />
            <Text variant="caption" tone="muted" numberOfLines={1}>{item.location}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider }}>
        <Avatar size={28} source={item.promotor?.avatar_url ? { uri: item.promotor.avatar_url } : null} name={item.promotor?.name} />
        <Text variant="caption" tone="muted" style={{ flex: 1 }} numberOfLines={1}>{item.promotor?.name}</Text>
        {item.capacity ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Users size={12} color={colors.textMuted} />
            <Text variant="caption" tone="muted">{item.capacity}</Text>
          </View>
        ) : null}
      </View>
    </Card>
  );

  return (
    <Screen>
      <Header
        title="Buscar eventos"
        subtitle="Encuentra tu próxima oportunidad"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, gap: spacing.sm }}>
        <Input
          iconLeft={<Search />}
          placeholder="Busca por nombre, ciudad o promotor"
          value={q}
          onChangeText={setQ}
          autoCorrect={false}
        />
      </View>

      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.xs }}>
        <Text variant="overline" tone="muted">Tipo</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          <Chip label="Todos" selected={type === ''} onPress={() => setType('')} />
          {types.map(t => (
            <Chip key={t} label={t} selected={type === t} onPress={() => setType(t)} />
          ))}
        </ScrollView>

        {cities.length > 0 ? (
          <>
            <Text variant="overline" tone="muted" style={{ marginTop: spacing.xs }}>Ciudad</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              <Chip label="Todas" selected={city === ''} onPress={() => setCity('')} />
              {cities.map(c => (
                <Chip key={c} label={c} selected={city === c} onPress={() => setCity(c)} />
              ))}
            </ScrollView>
          </>
        ) : null}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm }}>
          <Text variant="caption" tone="muted">
            {filtered.length} resultado{filtered.length !== 1 ? 's' : ''}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            {hasFilters ? (
              <TouchableOpacity onPress={clear} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <X size={12} color={colors.brand} />
                <Text variant="caption" tone="brand" style={{ fontFamily: 'Inter_700Bold' }}>Limpiar filtros</Text>
              </TouchableOpacity>
            ) : null}
            {/* Alternador lista/mapa */}
            <View style={{ flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: 999, padding: 2 }}>
              {[
                { key: 'list', Icon: List },
                { key: 'map', Icon: MapIcon },
              ].map(({ key, Icon }) => {
                const active = viewMode === key;
                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => setViewMode(key)}
                    hitSlop={4}
                    style={{
                      width: 34, height: 26, borderRadius: 999,
                      alignItems: 'center', justifyContent: 'center',
                      backgroundColor: active ? colors.brand : 'transparent',
                    }}
                  >
                    <Icon size={14} color={active ? '#fff' : colors.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : viewMode === 'map' ? (
        mappable.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg }}>
            <EmptyState
              icon={<MapPin />}
              title="Sin eventos en el mapa"
              description="Ningún evento de los resultados tiene ubicación geolocalizada."
            />
          </View>
        ) : (
          <View style={{ flex: 1, margin: spacing.lg, marginTop: spacing.sm, borderRadius: 16, overflow: 'hidden' }}>
            <MapView
              ref={mapRef}
              provider={PROVIDER_DEFAULT}
              style={{ flex: 1 }}
              initialRegion={{
                latitude: 40.3,
                longitude: -3.7,
                latitudeDelta: 7,
                longitudeDelta: 7,
              }}
            >
              {mappable.map(ev => (
                <Marker
                  key={ev.id}
                  coordinate={{ latitude: Number(ev.latitude), longitude: Number(ev.longitude) }}
                  pinColor={PIN_COLORS[ev.type] || PIN_DEFAULT}
                  title={ev.name}
                  description={`${formatDate(ev.date)} · ${ev.location || ''}`}
                  onCalloutPress={() => navigation.navigate('EventDetail', { eventId: ev.id })}
                />
              ))}
            </MapView>
            <View style={{ position: 'absolute', bottom: 10, left: 10, right: 10, flexDirection: 'row', gap: spacing.md, backgroundColor: colors.surface, borderRadius: 12, padding: spacing.sm, opacity: 0.95 }}>
              {[['Festival', PIN_COLORS.Festival], ['Concierto', PIN_COLORS.Concierto], ['Showcase', PIN_COLORS.Showcase], ['Otro', PIN_DEFAULT]].map(([label, color]) => (
                <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
                  <Text variant="caption" tone="muted">{label}</Text>
                </View>
              ))}
            </View>
          </View>
        )
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderEvent}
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

export default SearchEventsScreen;
