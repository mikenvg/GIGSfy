import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, ScrollView, ActivityIndicator, Alert, RefreshControl, TouchableOpacity } from 'react-native';
import {
  Search, Calendar, MapPin, Users, X, SlidersHorizontal,
} from 'lucide-react-native';
import { Screen, Header, Text, Card, Input, Chip, Badge, Avatar, EmptyState } from '../components/ui';
import { useTheme } from '../theme';
import { eventsAPI } from '../services/api';

const formatDate = (d) =>
  new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

const SearchEventsScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [city, setCity] = useState('');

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
