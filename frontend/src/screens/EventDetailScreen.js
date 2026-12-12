import React, { useEffect, useState } from 'react';
import {
  View, ScrollView, ActivityIndicator, Alert, Modal, TextInput,
  Image, Platform, Linking, TouchableOpacity, KeyboardAvoidingView,
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import {
  AlertCircle, RefreshCw, Calendar, Clock, MapPin, Wallet, Users,
  Map as MapIcon, Mic2, Building2, FileText, ChevronRight, Check, X,
  Inbox as InboxIcon, MessageSquare, Ban, Pencil, ListChecks, PartyPopper,
} from 'lucide-react-native';
import {
  Screen, Header, Text, Card, Badge, Avatar, Button, EmptyState, Skeleton,
} from '../components/ui';
import { useTheme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { eventsAPI } from '../services/api';

const STATUS_TONE = {
  active: 'success',
  cancelled: 'danger',
  completed: 'info',
};
const STATUS_LABEL = {
  active: 'Activo',
  cancelled: 'Cancelado',
  completed: 'Finalizado',
};
const APP_STATUS = {
  accepted: { tone: 'success', Icon: Check, label: 'Aceptado' },
  rejected: { tone: 'danger',  Icon: X,     label: 'Rechazado' },
  pending:  { tone: 'warning', Icon: Clock, label: 'Pendiente' },
};

const SectionCard = ({ title, subtitle, icon, children, action, onPress }) => {
  const { colors, spacing } = useTheme();
  return (
    <Card variant="elevated" padding="md" onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: subtitle ? 4 : spacing.md }}>
        {icon ? (
          <View style={{
            width: 32, height: 32, borderRadius: 16,
            backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center',
          }}>
            {React.cloneElement(icon, { size: 16, color: colors.brand })}
          </View>
        ) : null}
        <Text variant="h3" style={{ flex: 1 }}>{title}</Text>
        {action}
      </View>
      {subtitle ? (
        <Text variant="small" tone="muted" style={{ marginBottom: spacing.md, marginLeft: icon ? 40 : 0 }}>
          {subtitle}
        </Text>
      ) : null}
      {children}
    </Card>
  );
};

const InfoRow = ({ icon, label, value }) => {
  const { colors, spacing } = useTheme();
  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.sm,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.divider,
    }}>
      {icon ? React.cloneElement(icon, { size: 16, color: colors.textMuted }) : null}
      <Text variant="caption" tone="muted" style={{ width: 70 }}>{label}</Text>
      <Text variant="bodyMd" style={{ flex: 1 }}>{value}</Text>
    </View>
  );
};

const StatusBadge = ({ status }) => {
  const s = APP_STATUS[status] || APP_STATUS.pending;
  return (
    <Badge tone={s.tone}>
      <s.Icon size={11} />
      <Text variant="caption" style={{ fontFamily: 'Inter_700Bold', marginLeft: 2 }}>{s.label}</Text>
    </Badge>
  );
};

const SkeletonView = () => {
  const { spacing } = useTheme();
  return (
    <View style={{ padding: spacing.lg, gap: spacing.md }}>
      <Skeleton height={200} radius={16} />
      <Skeleton height={120} radius={16} />
      <Skeleton height={180} radius={16} />
      <Skeleton height={140} radius={16} />
    </View>
  );
};

const EventDetailScreen = ({ route, navigation }) => {
  const { colors, spacing, radii } = useTheme();
  const { user } = useAuth();
  const { eventId } = route.params;

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [applying, setApplying] = useState(false);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [applicationMessage, setApplicationMessage] = useState('');

  const [updatingApp, setUpdatingApp] = useState(null);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadEvent = async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const response = await eventsAPI.getEvent(eventId);
      if (response?.success && response?.data) setEvent(response.data);
      else setLoadError(response?.message || 'No se pudo cargar el evento.');
    } catch (error) {
      setLoadError(error?.message || 'No se pudo cargar el evento. Comprueba tu conexión.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadEvent(); /* eslint-disable-next-line */ }, [eventId]);

  if (loading) {
    return (
      <Screen>
        <Header title="Evento" showBack onBack={() => navigation.goBack()} />
        <SkeletonView />
      </Screen>
    );
  }

  if (loadError || !event) {
    return (
      <Screen>
        <Header title="Evento" showBack onBack={() => navigation.goBack()} />
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EmptyState
            icon={<AlertCircle />}
            title="No se pudo cargar el evento"
            description={loadError || 'Comprueba tu conexión y vuelve a intentarlo.'}
            actionLabel="Reintentar"
            onAction={loadEvent}
          />
        </View>
      </Screen>
    );
  }

  const isUserApplied = event?.applications?.some(
    a => a.artist_id === user?.id || a.artist?.id === user?.id
  );
  const myApplication = event?.applications?.find(
    a => a.artist_id === user?.id || a.artist?.id === user?.id
  );
  const isOwner = user?.role === 'promotor' && event?.promotor_id === user?.id;
  const canCancel = isOwner && event?.status === 'active';
  const acceptedCount = event.applications?.filter(a => a?.status === 'accepted').length ?? 0;

  const confirmApplication = async () => {
    setApplying(true);
    try {
      const response = await eventsAPI.applyToEvent(eventId, applicationMessage);
      if (response?.success) {
        Alert.alert('¡Solicitud enviada!', 'El promotor revisará tu solicitud pronto.');
        setShowApplicationModal(false);
        setApplicationMessage('');
        loadEvent();
      } else {
        Alert.alert('Error', response?.message || 'No se pudo enviar la solicitud.');
      }
    } catch (e) {
      Alert.alert('Error', e?.message || 'No se pudo enviar la solicitud.');
    } finally { setApplying(false); }
  };

  const confirmCancel = async () => {
    setCancelling(true);
    try {
      const response = await eventsAPI.cancelEvent(eventId, cancelReason.trim());
      if (response?.success) {
        Alert.alert('Evento cancelado', `Se ha notificado a ${response.notified ?? 0} artista(s).`);
        setShowCancelModal(false);
        setCancelReason('');
        loadEvent();
      } else {
        Alert.alert('Error', response?.message || 'No se pudo cancelar el evento.');
      }
    } catch (e) {
      Alert.alert('Error', e?.message || 'No se pudo cancelar el evento.');
    } finally { setCancelling(false); }
  };

  const handleUpdateApplication = async (appId, status) => {
    setUpdatingApp(appId);
    try {
      const response = await eventsAPI.updateApplication(eventId, appId, status);
      if (response?.success) loadEvent();
      else Alert.alert('Error', response?.message || 'No se pudo actualizar la solicitud.');
    } catch {
      Alert.alert('Error', 'No se pudo actualizar la solicitud.');
    } finally { setUpdatingApp(null); }
  };

  const openMaps = () => {
    const lat = event.latitude, lng = event.longitude;
    const label = encodeURIComponent(event.name || 'Evento');
    const url = Platform.select({
      ios: `maps:0,0?q=${label}@${lat},${lng}`,
      android: `geo:0,0?q=${lat},${lng}(${label})`,
      default: `https://www.google.com/maps?q=${lat},${lng}`,
    });
    Linking.openURL(url).catch(() => Linking.openURL(`https://www.google.com/maps?q=${lat},${lng}`));
  };

  const myAppliedTone =
    myApplication?.status === 'accepted' ? 'success'
    : myApplication?.status === 'rejected' ? 'danger'
    : 'warning';

  return (
    <Screen>
      <Header title={event.name || 'Evento'} showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={{ paddingBottom: spacing['3xl'] }} showsVerticalScrollIndicator={false}>
        {/* Imagen */}
        {event.image_url ? (
          <Image
            source={{ uri: event.image_url }}
            style={{ width: '100%', height: 200, backgroundColor: colors.surfaceAlt }}
            resizeMode="cover"
          />
        ) : null}

        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {/* Cabecera */}
          <Card variant="elevated" padding="md">
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
              {event.type ? <Badge tone="brand">{event.type}</Badge> : null}
              <Badge tone={STATUS_TONE[event.status] || 'neutral'}>
                {STATUS_LABEL[event.status] || event.status}
              </Badge>
            </View>
            <Text variant="h1" style={{ marginBottom: spacing.sm }}>{event.name}</Text>
            <TouchableOpacity
              activeOpacity={event.promotor ? 0.8 : 1}
              disabled={!event.promotor}
              onPress={() => navigation.navigate('PromoterProfile', { promotor: event.promotor })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
            >
              <Avatar
                size={32}
                source={event.promotor?.avatar_url ? { uri: event.promotor.avatar_url } : null}
                name={event.promotor?.name}
              />
              <Text variant="bodyMd" tone="muted" style={{ flex: 1 }}>{event.promotor?.name}</Text>
              {event.promotor ? <ChevronRight size={16} color={colors.textMuted} /> : null}
            </TouchableOpacity>
          </Card>

          {/* Banner cancelado */}
          {event.status === 'cancelled' ? (
            <View style={{
              backgroundColor: colors.dangerSoft,
              borderRadius: radii.md,
              padding: spacing.md,
              borderLeftWidth: 4,
              borderLeftColor: colors.danger,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Ban size={16} color={colors.danger} />
                <Text variant="bodyStr" tone="danger">Evento cancelado</Text>
              </View>
              <Text variant="small" tone="danger">
                {event.cancellation_reason
                  ? `Motivo: ${event.cancellation_reason}`
                  : 'El promotor ha cancelado este evento.'}
              </Text>
            </View>
          ) : null}

          {/* Info rápida */}
          <Card variant="elevated" padding="md">
            <InfoRow
              icon={<Calendar />}
              label="Fecha"
              value={event.date
                ? new Date(event.date).toLocaleDateString('es-ES', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
                : '—'}
            />
            <InfoRow icon={<Clock />} label="Hora" value={event.time ?? '—'} />
            <InfoRow icon={<MapPin />} label="Lugar" value={event.location ?? '—'} />
            <InfoRow
              icon={<Wallet />}
              label="Caché"
              value={event.budget ? `${Number(event.budget).toLocaleString('es-ES')} €` : 'A convenir'}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm }}>
              <Users size={16} color={colors.textMuted} />
              <Text variant="caption" tone="muted" style={{ width: 70 }}>Plazas</Text>
              <Text variant="bodyMd" style={{ flex: 1 }}>
                {event.capacity ? `${acceptedCount}/${event.capacity} cubiertos` : 'Sin límite'}
              </Text>
            </View>
          </Card>

          {/* Mapa */}
          {event.latitude != null && event.longitude != null ? (
            <SectionCard
              title="Ubicación"
              icon={<MapIcon />}
              action={
                <TouchableOpacity onPress={openMaps} hitSlop={8}>
                  <Text variant="caption" tone="brand" style={{ fontFamily: 'Inter_700Bold' }}>Abrir en mapas</Text>
                </TouchableOpacity>
              }
            >
              <View style={{ height: 180, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surfaceAlt }}>
                <MapView
                  provider={PROVIDER_DEFAULT}
                  style={{ width: '100%', height: '100%' }}
                  initialRegion={{
                    latitude: Number(event.latitude),
                    longitude: Number(event.longitude),
                    latitudeDelta: 0.02,
                    longitudeDelta: 0.02,
                  }}
                  pointerEvents="none"
                >
                  <Marker
                    coordinate={{
                      latitude: Number(event.latitude),
                      longitude: Number(event.longitude),
                    }}
                    title={event.name}
                    description={event.location}
                  />
                </MapView>
              </View>
            </SectionCard>
          ) : null}

          {/* Descripción */}
          <SectionCard title="Descripción" icon={<FileText />}>
            <Text variant="body" style={{ lineHeight: 22 }}>{event.description}</Text>
          </SectionCard>

          {/* Requisitos */}
          {event.requirements ? (
            <SectionCard title="Requisitos" icon={<ListChecks />}>
              <View style={{
                backgroundColor: colors.warningSoft,
                borderLeftWidth: 3,
                borderLeftColor: colors.warning,
                borderRadius: 8,
                padding: spacing.md,
              }}>
                <Text variant="body" style={{ lineHeight: 22 }}>{event.requirements}</Text>
              </View>
            </SectionCard>
          ) : null}

          {/* Promotor */}
          {event.promotor ? (
            <Card
              variant="elevated"
              padding="md"
              onPress={() => navigation.navigate('PromoterProfile', { promotor: event.promotor })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
                <View style={{
                  width: 32, height: 32, borderRadius: 16,
                  backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center',
                }}>
                  <Building2 size={16} color={colors.brand} />
                </View>
                <Text variant="h3" style={{ flex: 1 }}>Organizador</Text>
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <Avatar
                  size={48}
                  source={event.promotor.avatar_url ? { uri: event.promotor.avatar_url } : null}
                  name={event.promotor.name}
                />
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStr">{event.promotor.name}</Text>
                  {event.promotor.email ? (
                    <Text variant="caption" tone="brand">{event.promotor.email}</Text>
                  ) : null}
                  {event.promotor.location ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <MapPin size={11} color={colors.textMuted} />
                      <Text variant="caption" tone="muted">{event.promotor.location}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </Card>
          ) : null}

          {/* Artistas aplicados (artistas) */}
          {user?.role === 'artista' && event.applications && event.applications.length > 0 ? (
            <SectionCard
              title={`Artistas aplicados (${event.applications.length})`}
              subtitle="Otros artistas postulados a este evento"
              icon={<Mic2 />}
            >
              {event.applications.map((app, idx) => {
                const artistData = app.artist ?? app.user ?? null;
                const isMe = artistData?.id === user?.id;
                return (
                  <TouchableOpacity
                    key={app.id}
                    activeOpacity={artistData ? 0.7 : 1}
                    disabled={!artistData}
                    onPress={() => artistData && navigation.navigate('ArtistProfile', { artist: artistData })}
                    style={{
                      flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
                      paddingVertical: spacing.sm,
                      borderTopWidth: idx === 0 ? 0 : 0.5, borderTopColor: colors.divider,
                    }}
                  >
                    <Avatar
                      size={36}
                      source={artistData?.avatar_url ? { uri: artistData.avatar_url } : null}
                      name={artistData?.name}
                    />
                    <View style={{ flex: 1 }}>
                      <Text variant="bodyMd" numberOfLines={1}>
                        {artistData?.name ?? `Artista #${app.artist_id}`}
                        {isMe ? ' (tú)' : ''}
                      </Text>
                      {artistData?.location ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          <MapPin size={11} color={colors.textMuted} />
                          <Text variant="caption" tone="muted">{artistData.location}</Text>
                        </View>
                      ) : null}
                    </View>
                    {artistData && !isMe ? <ChevronRight size={16} color={colors.textMuted} /> : null}
                  </TouchableOpacity>
                );
              })}
            </SectionCard>
          ) : null}

          {/* Solicitudes (promotor) */}
          {user?.role === 'promotor' ? (
            <SectionCard
              title={`Solicitudes (${event.applications?.length ?? 0})`}
              icon={<InboxIcon />}
            >
              {(!event.applications || event.applications.length === 0) ? (
                <View style={{ alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.sm }}>
                  <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                    <InboxIcon size={20} color={colors.textMuted} />
                  </View>
                  <Text variant="small" tone="muted">Aún no hay solicitudes</Text>
                </View>
              ) : (
                event.applications.map((app, idx) => (
                  <View
                    key={app.id}
                    style={{
                      backgroundColor: colors.surfaceAlt,
                      borderRadius: 12,
                      padding: spacing.md,
                      marginTop: idx === 0 ? 0 : spacing.sm,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: app.message ? spacing.sm : 0 }}>
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => app.artist && navigation.navigate('ArtistProfile', { artist: app.artist })}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}
                      >
                        <Avatar
                          size={36}
                          source={app.artist?.avatar_url ? { uri: app.artist.avatar_url } : null}
                          name={app.artist?.name}
                        />
                        <Text variant="bodyMd" numberOfLines={1} style={{ flex: 1 }}>{app.artist?.name}</Text>
                      </TouchableOpacity>
                      <StatusBadge status={app.status} />
                    </View>
                    {app.message ? (
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <MessageSquare size={13} color={colors.textMuted} style={{ marginTop: 2 }} />
                        <Text variant="small" tone="muted" style={{ flex: 1, fontStyle: 'italic' }}>{app.message}</Text>
                      </View>
                    ) : null}
                    {app.status === 'pending' ? (
                      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                        {updatingApp === app.id ? (
                          <ActivityIndicator color={colors.brand} style={{ flex: 1 }} />
                        ) : (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              iconLeft={<Check />}
                              onPress={() => handleUpdateApplication(app.id, 'accepted')}
                              style={{ flex: 1 }}
                            >
                              Aceptar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              iconLeft={<X />}
                              onPress={() => handleUpdateApplication(app.id, 'rejected')}
                              style={{ flex: 1 }}
                            >
                              Rechazar
                            </Button>
                          </>
                        )}
                      </View>
                    ) : null}
                  </View>
                ))
              )}
            </SectionCard>
          ) : null}

          {/* Estado de mi solicitud (artista) */}
          {user?.role === 'artista' && isUserApplied ? (
            <View style={{
              backgroundColor:
                myAppliedTone === 'success' ? colors.successSoft
                : myAppliedTone === 'danger' ? colors.dangerSoft
                : colors.warningSoft,
              borderRadius: radii.md,
              padding: spacing.md,
              borderLeftWidth: 4,
              borderLeftColor:
                myAppliedTone === 'success' ? colors.success
                : myAppliedTone === 'danger' ? colors.danger
                : colors.warning,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                {myApplication?.status === 'accepted' && <PartyPopper size={16} color={colors.success} />}
                {myApplication?.status === 'rejected' && <X size={16} color={colors.danger} />}
                {myApplication?.status === 'pending' && <Clock size={16} color={colors.warning} />}
                <Text variant="bodyStr">
                  {myApplication?.status === 'accepted' && '¡Solicitud aceptada!'}
                  {myApplication?.status === 'rejected' && 'Solicitud rechazada'}
                  {myApplication?.status === 'pending' && 'Solicitud pendiente'}
                </Text>
              </View>
              <Text variant="small" tone="muted">
                {myApplication?.status === 'accepted' && 'El promotor ha confirmado tu participación.'}
                {myApplication?.status === 'rejected' && 'El promotor no ha seleccionado tu propuesta esta vez, no pierdas la esperanza.'}
                {myApplication?.status === 'pending' && 'El promotor revisará tu solicitud pronto.'}
              </Text>
            </View>
          ) : null}

          {/* Botón postular (artista) */}
          {user?.role === 'artista' && !isUserApplied && event.status === 'active' ? (
            <Button
              variant="primary"
              fullWidth
              iconLeft={<Mic2 />}
              onPress={() => setShowApplicationModal(true)}
            >
              Solicitar participar
            </Button>
          ) : null}

          {/* Acciones del propietario */}
          {canCancel ? (
            <View style={{ gap: spacing.sm }}>
              <Button
                variant="outline"
                fullWidth
                iconLeft={<Pencil />}
                onPress={() => navigation.navigate('CreateEvent', { event })}
              >
                Editar evento
              </Button>
              <Button
                variant="ghost"
                fullWidth
                iconLeft={<Ban />}
                onPress={() => setShowCancelModal(true)}
                style={{ borderWidth: 1, borderColor: colors.dangerSoft }}
              >
                <Text style={{ color: colors.danger, fontFamily: 'Inter_700Bold' }}>Cancelar evento</Text>
              </Button>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Modal: enviar solicitud */}
      <Modal
        visible={showApplicationModal}
        transparent
        animationType="slide"
        keyboardBehavior="padding"
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
            <View style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: spacing.xl,
              paddingBottom: spacing.xl,
              width: '100%',
            }}>
              <Text variant="h2" style={{ marginBottom: 4 }}>Enviar solicitud</Text>
              <Text variant="small" tone="muted" style={{ marginBottom: spacing.md }}>Presenta tu propuesta al promotor</Text>
              <TextInput
                style={{
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: 12,
                  padding: 14,
                  fontSize: 14,
                  fontFamily: 'Inter_500Medium',
                  color: colors.text,
                  minHeight: 100,
                  textAlignVertical: 'top',
                  marginBottom: spacing.md,
                }}
                placeholder="Cuéntanos sobre ti y por qué quieres participar..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={5}
                value={applicationMessage}
                onChangeText={setApplicationMessage}
              />
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                <Button
                  variant="ghost"
                  style={{ flex: 1 }}
                  onPress={() => { setShowApplicationModal(false); setApplicationMessage(''); }}
                  disabled={applying}
                >
                  Cancelar
                </Button>
                <Button
                  variant="primary"
                  style={{ flex: 1 }}
                  loading={applying}
                  onPress={confirmApplication}
                >
                  Enviar
                </Button>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Modal: cancelar evento */}
      <Modal
        visible={showCancelModal}
        transparent
        animationType="slide"
        keyboardBehavior="padding"
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
            <View style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: spacing.xl,
              paddingBottom: spacing.xl,
              width: '100%',
            }}>
              <Text variant="h2" style={{ marginBottom: 4 }}>Cancelar evento</Text>
              <Text variant="small" tone="muted" style={{ marginBottom: spacing.md }}>
                Esta acción notificará a todos los artistas con postulación activa.
              </Text>
              <TextInput
                style={{
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: 12,
                  padding: 14,
                  fontSize: 14,
                  fontFamily: 'Inter_500Medium',
                  color: colors.text,
                  minHeight: 100,
                  textAlignVertical: 'top',
                  marginBottom: spacing.md,
                }}
                placeholder="Motivo (opcional)"
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={4}
                value={cancelReason}
                onChangeText={setCancelReason}
                maxLength={500}
              />
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                <Button
                  variant="ghost"
                  style={{ flex: 1 }}
                  onPress={() => { setShowCancelModal(false); setCancelReason(''); }}
                  disabled={cancelling}
                >
                  Volver
                </Button>
                <Button
                  variant="primary"
                  style={{ flex: 1, backgroundColor: colors.danger }}
                  loading={cancelling}
                  onPress={confirmCancel}
                >
                Cancelar evento
              </Button>
            </View>
          </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </Screen>
  );
};

export default EventDetailScreen;
