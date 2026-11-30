import React, { useCallback, useState } from 'react';
import { View, FlatList, RefreshControl, ActivityIndicator, Alert, TouchableOpacity, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  FileText, Calendar, MapPin, Check, X, Clock, Inbox as InboxIcon, ChevronRight, MessageSquare,
} from 'lucide-react-native';
import { Screen, Header, Text, Card, Badge, Button, Avatar, EmptyState } from '../components/ui';
import { useTheme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { eventsAPI, authAPI } from '../services/api';

const formatDate = (d) =>
  new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

const StatusBadge = ({ status }) => {
  const map = {
    accepted: { tone: 'success', label: 'Aceptado', Icon: Check },
    rejected: { tone: 'danger', label: 'Rechazado', Icon: X },
    pending:  { tone: 'warning', label: 'Pendiente', Icon: Clock },
  };
  const s = map[status] || map.pending;
  return (
    <Badge tone={s.tone}>
      <s.Icon size={11} />
      <Text variant="caption" style={{ fontFamily: 'Inter_700Bold', marginLeft: 2 }}>{s.label}</Text>
    </Badge>
  );
};

// ───── VISTA ARTISTA ─────────────────────────────────────────────
const ArtistApplications = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await authAPI.getProfile();
      if (res.success) setApplications(res.data?.applications || []);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar tus postulaciones.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.brand} /></View>;
  }

  return (
    <FlatList
      data={applications}
      keyExtractor={(i) => String(i.id)}
      contentContainerStyle={[
        { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
        applications.length === 0 && { flexGrow: 1, justifyContent: 'center' },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); load(); }}
          tintColor={colors.brand}
        />
      }
      renderItem={({ item }) => (
        <Card
          variant="elevated"
          padding="md"
          onPress={() => navigation.navigate('EventDetail', { eventId: item.event?.id ?? item.event_id })}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
            {item.event?.image_url ? (
              <Image
                source={{ uri: item.event.image_url }}
                style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: colors.surfaceAlt }}
                resizeMode="cover"
              />
            ) : null}
            <Text variant="bodyStr" style={{ flex: 1 }} numberOfLines={1}>
              {item.event?.name || 'Evento'}
            </Text>
            <StatusBadge status={item.status} />
          </View>
          {item.event?.date ? (
            <View style={{ flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Calendar size={13} color={colors.textMuted} />
                <Text variant="small" tone="muted">{formatDate(item.event.date)}</Text>
              </View>
              {item.event?.location ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
                  <MapPin size={13} color={colors.textMuted} />
                  <Text variant="small" tone="muted" numberOfLines={1}>{item.event.location}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
          {item.message ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: spacing.xs }}>
              <MessageSquare size={13} color={colors.textMuted} style={{ marginTop: 2 }} />
              <Text variant="small" tone="muted" style={{ flex: 1, fontStyle: 'italic' }} numberOfLines={2}>
                {item.message}
              </Text>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: spacing.sm, gap: 4 }}>
            <Text variant="caption" tone="brand" style={{ fontFamily: 'Inter_700Bold' }}>Ver evento</Text>
            <ChevronRight size={14} color={colors.brand} />
          </View>
        </Card>
      )}
      ListEmptyComponent={
        <EmptyState
          icon={<FileText />}
          title="Sin postulaciones aún"
          description="Cuando te postules a eventos, el estado de tus solicitudes aparecerá aquí."
        />
      }
    />
  );
};

// ───── VISTA PROMOTOR ────────────────────────────────────────────
const PromoterApplications = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await eventsAPI.getEvents();
      if (res.success) {
        const mine = res.data.filter(e => e.promotor_id === user?.id || e.promotor?.id === user?.id);
        const withApps = mine
          .filter(e => (e.applications?.length ?? 0) > 0)
          .map(e => ({ event: e, applications: e.applications }));
        setGroups(withApps);
      }
    } catch {
      Alert.alert('Error', 'No se pudieron cargar las postulaciones.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const updateApp = async (eventId, appId, status) => {
    setUpdatingId(appId);
    try {
      const res = await eventsAPI.updateApplication(eventId, appId, status);
      if (res.success) {
        setGroups(prev => prev.map(g => g.event.id !== eventId ? g : {
          ...g,
          applications: g.applications.map(a => a.id === appId ? { ...a, status } : a),
        }));
      } else Alert.alert('Error', res.message || 'No se pudo actualizar.');
    } catch {
      Alert.alert('Error', 'No se pudo actualizar la solicitud.');
    } finally { setUpdatingId(null); }
  };

  if (loading) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.brand} /></View>;
  }

  const renderGroup = ({ item }) => (
    <View style={{ marginBottom: spacing.lg }}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('EventDetail', { eventId: item.event.id })}
        style={{
          backgroundColor: colors.brand,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text variant="bodyStr" color="#fff" numberOfLines={1}>{item.event.name}</Text>
          <Text variant="caption" color="rgba(255,255,255,0.85)">
            {item.applications.length} solicitud{item.applications.length !== 1 ? 'es' : ''}
            {item.event.date ? `  ·  ${formatDate(item.event.date)}` : ''}
          </Text>
        </View>
        <ChevronRight size={20} color="#fff" />
      </TouchableOpacity>

      <View style={{
        backgroundColor: colors.surface,
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
        borderWidth: 1,
        borderTopWidth: 0,
        borderColor: colors.border,
      }}>
        {item.applications.map((app, idx) => {
          const artistData = app.artist ?? app.user ?? null;
          const isUpdating = updatingId === app.id;
          return (
            <View
              key={app.id}
              style={{
                padding: spacing.md,
                borderTopWidth: idx === 0 ? 0 : 0.5,
                borderTopColor: colors.divider,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <TouchableOpacity
                  disabled={!artistData}
                  activeOpacity={artistData ? 0.7 : 1}
                  onPress={() => artistData && navigation.navigate('ArtistProfile', { artist: artistData })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}
                >
                  <Avatar
                    size={40}
                    source={artistData?.avatar_url ? { uri: artistData.avatar_url } : null}
                    name={artistData?.name}
                  />
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyMd" numberOfLines={1}>
                      {artistData?.name ?? `Artista #${app.artist_id}`}
                    </Text>
                    {artistData?.location ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <MapPin size={11} color={colors.textMuted} />
                        <Text variant="caption" tone="muted">{artistData.location}</Text>
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>
                <StatusBadge status={app.status} />
              </View>

              {app.message ? (
                <View style={{ flexDirection: 'row', gap: 6, marginTop: spacing.sm }}>
                  <MessageSquare size={13} color={colors.textMuted} style={{ marginTop: 2 }} />
                  <Text variant="small" tone="muted" style={{ flex: 1, fontStyle: 'italic' }} numberOfLines={2}>
                    {app.message}
                  </Text>
                </View>
              ) : null}

              {app.status === 'pending' ? (
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                  {isUpdating ? (
                    <ActivityIndicator color={colors.brand} style={{ flex: 1 }} />
                  ) : (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        fullWidth
                        iconLeft={<Check />}
                        onPress={() => updateApp(item.event.id, app.id, 'accepted')}
                        style={{ flex: 1 }}
                      >
                        Aceptar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        fullWidth
                        iconLeft={<X />}
                        onPress={() => updateApp(item.event.id, app.id, 'rejected')}
                        style={{ flex: 1 }}
                      >
                        Rechazar
                      </Button>
                    </>
                  )}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );

  return (
    <FlatList
      data={groups}
      keyExtractor={(g) => String(g.event.id)}
      renderItem={renderGroup}
      contentContainerStyle={[
        { padding: spacing.lg, paddingBottom: spacing['3xl'] },
        groups.length === 0 && { flexGrow: 1, justifyContent: 'center' },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); load(); }}
          tintColor={colors.brand}
        />
      }
      ListEmptyComponent={
        <EmptyState
          icon={<InboxIcon />}
          title="Sin postulaciones recibidas"
          description="Cuando los artistas se postulen a tus eventos, aparecerán aquí para que las gestiones."
        />
      }
    />
  );
};

// ───── PANTALLA RAÍZ ─────────────────────────────────────────────
const ApplicationsScreen = ({ navigation, embedded = false }) => {
  const { user } = useAuth();
  const isArtist = user?.role === 'artista';

  const Body = isArtist
    ? <ArtistApplications navigation={navigation} />
    : <PromoterApplications navigation={navigation} />;

  if (embedded) return Body;

  return (
    <Screen>
      <Header
        title="Postulaciones"
        subtitle={isArtist ? 'Estado de tus solicitudes' : 'Solicitudes recibidas'}
        showBack
        onBack={() => navigation.goBack()}
      />
      {Body}
    </Screen>
  );
};

export default ApplicationsScreen;
