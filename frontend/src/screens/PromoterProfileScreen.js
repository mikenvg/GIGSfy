import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator, Alert, TouchableOpacity, Image } from 'react-native';
import {
  MapPin, Phone, Mail, MessageCircle, BadgeCheck, Building2,
  Calendar, FileText, Star, Ticket, AlertCircle, ChevronRight, Check, X, Clock, Users, Sparkles,
} from 'lucide-react-native';
import { Screen, Header, Text, Card, Badge, Avatar, Button, EmptyState } from '../components/ui';
import { useFavorites } from '../context/FavoritesContext';
import { Heart } from 'lucide-react-native';
import { useTheme } from '../theme';
import { chatAPI, eventsAPI, favoritesAPI } from '../services/api';
import ReviewsList from '../components/ReviewsList';

const formatDate = (d) =>
  new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

const ICON_MAP = {
  sparkles: Sparkles,
  star: Star,
  award: Star,
  crown: Star,
};

const SectionCard = ({ title, subtitle, icon, children }) => {
  const { colors, spacing } = useTheme();
  return (
    <Card variant="elevated" padding="md">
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

const InfoRow = ({ label, value, icon }) => {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ paddingVertical: spacing.sm, borderBottomWidth: 0.5, borderBottomColor: colors.divider }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        {icon ? React.cloneElement(icon, { size: 12, color: colors.textMuted }) : null}
        <Text variant="overline" tone="muted">{label}</Text>
      </View>
      <Text variant="body">{value}</Text>
    </View>
  );
};

const StatusBadge = ({ status }) => {
  const map = {
    accepted: { tone: 'success', Icon: Check, label: 'Aceptado' },
    rejected: { tone: 'danger',  Icon: X,     label: 'Rechazado' },
    pending:  { tone: 'warning', Icon: Clock, label: 'Pendiente' },
  };
  const s = map[status] || map.pending;
  return (
    <Badge tone={s.tone}>
      <s.Icon size={11} />
      <Text variant="caption" style={{ fontFamily: 'Inter_700Bold', marginLeft: 2 }}>{s.label}</Text>
    </Badge>
  );
};

const PromoterProfileScreen = ({ route, navigation }) => {
  const { colors, spacing } = useTheme();
  const { promotor } = route.params ?? {};
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startingChat, setStartingChat] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const { isFavorited, toggle: toggleFavorite } = useFavorites();
  const isFollowing = isFavorited('artist', promotor?.id);

  useEffect(() => {
    if (!promotor?.id) return;
    favoritesAPI.getFollowersCount(promotor.id).then(res => {
      if (res?.success) setFollowersCount(res.data?.followers_count || 0);
    }).catch(() => {});
  }, [promotor?.id]);

  const equippedFrame = promotor?.equipped_frame?.[0] || null;
  const equippedBadge = promotor?.equipped_badge?.[0] || null;

  const handleStartChat = async () => {
    if (!promotor?.id || startingChat) return;
    setStartingChat(true);
    try {
      const res = await chatAPI.getOrCreate(promotor.id);
      if (res?.success) {
        navigation.navigate('ChatDetail', {
          conversationId: res.data.id,
          otherUser: res.data.other_user,
        });
      } else {
        Alert.alert('Error', res?.message || 'No se pudo abrir el chat.');
      }
    } catch {
      Alert.alert('Error', 'No se pudo abrir el chat. Comprueba tu conexión.');
    } finally {
      setStartingChat(false);
    }
  };

  const loadEvents = useCallback(async () => {
    if (!promotor?.id) { setLoading(false); return; }
    try {
      const res = await eventsAPI.getEvents();
      if (res?.success) {
        const mine = (res.data || []).filter(
          e => e.promotor_id === promotor.id || e.promotor?.id === promotor.id
        );
        setEvents(mine);
      }
    } catch {} finally {
      setLoading(false);
    }
  }, [promotor?.id]);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  if (!promotor) {
    return (
      <Screen>
        <Header title="Perfil" showBack onBack={() => navigation.goBack()} />
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EmptyState
            icon={<AlertCircle />}
            title="Perfil no disponible"
            description="No se pudo cargar la información del promotor."
            actionLabel="Volver"
            onAction={() => navigation.goBack()}
          />
        </View>
      </Screen>
    );
  }

  const eventsWithApps = events.filter(ev => ev.applications && ev.applications.length > 0);

  return (
    <Screen>
      <Header title={promotor.name || 'Promotor'} showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={{ paddingBottom: spacing['3xl'] }} showsVerticalScrollIndicator={false}>
        {/* HERO */}
        <View style={{
          backgroundColor: colors.brand,
          paddingTop: spacing.xl,
          paddingBottom: spacing['2xl'],
          paddingHorizontal: spacing.lg,
          alignItems: 'center',
        }}>
          <View style={{
            width: 96, height: 96, borderRadius: 48,
            backgroundColor: equippedFrame?.visual_data?.color + '20' || 'rgba(255,255,255,0.2)',
            borderWidth: equippedFrame?.visual_data?.border_width || 3,
            borderColor: equippedFrame?.visual_data?.color || 'rgba(255,255,255,0.5)',
            alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md,
          }}>
            <Avatar
              size={86}
              source={promotor.avatar_url ? { uri: promotor.avatar_url } : null}
              name={promotor.name}
            />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <Text style={{ fontFamily: 'Inter_800ExtraBold', fontSize: 22, color: '#fff' }}>
              {promotor.name}
            </Text>
            {promotor.verified ? <BadgeCheck size={20} color="#fff" fill={colors.success} /> : null}
          </View>

          {equippedBadge && (
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 4,
              backgroundColor: equippedBadge.visual_data?.color + '30',
              paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12,
              marginBottom: 4,
            }}>
              {(() => {
                const Icon = ICON_MAP[equippedBadge.visual_data?.icon] || Sparkles;
                return <Icon size={12} color={equippedBadge.visual_data?.color || '#fff'} />;
              })()}
              <Text style={{ color: equippedBadge.visual_data?.color || '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>
                {equippedBadge.name}
              </Text>
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: 8 }}>
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 4,
              backgroundColor: 'rgba(255,255,255,0.2)',
              paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16,
            }}>
              <Building2 size={12} color="#fff" />
              <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 12 }}>Promotor</Text>
            </View>
            {promotor.verified ? (
              <View style={{
                flexDirection: 'row', alignItems: 'center', gap: 4,
                backgroundColor: colors.success,
                paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16,
              }}>
                <BadgeCheck size={12} color="#fff" />
                <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 12 }}>Verificado</Text>
              </View>
            ) : null}
          </View>

          {promotor.location ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <MapPin size={13} color="rgba(255,255,255,0.85)" />
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontFamily: 'Inter_500Medium' }}>
                {promotor.location}
              </Text>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12, fontFamily: 'Inter_600SemiBold' }}>
              {followersCount} {followersCount === 1 ? 'seguidor' : 'seguidores'}
            </Text>
          </View>

          {/* Botón Seguir */}
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <Button
              variant={isFollowing ? 'secondary' : 'primary'}
              size="sm"
              onPress={() => toggleFavorite('artist', promotor.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16 }}
            >
              <Heart size={16} color={isFollowing ? colors.brand : '#fff'} fill={isFollowing ? colors.brand : 'transparent'} />
              <Text style={{ color: isFollowing ? colors.brand : '#fff', fontFamily: 'Inter_700Bold', fontSize: 13 }}>
                {isFollowing ? 'Siguiendo' : 'Seguir'}
              </Text>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onPress={handleStartChat}
              loading={startingChat}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16 }}
            >
              <MessageCircle size={16} color={colors.brand} />
              <Text style={{ color: colors.brand, fontFamily: 'Inter_700Bold', fontSize: 13 }}>Mensaje</Text>
            </Button>
          </View>
        </View>

        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {/* INFO */}
          <SectionCard title="Información" icon={<FileText />}>
            {promotor.bio ? <InfoRow label="Descripción" value={promotor.bio} /> : null}
            {promotor.email ? <InfoRow label="Email" icon={<Mail />} value={promotor.email} /> : null}
            {promotor.phone ? <InfoRow label="Teléfono" icon={<Phone />} value={promotor.phone} /> : null}
            {!promotor.bio && !promotor.email && !promotor.phone ? (
              <Text variant="small" tone="muted" style={{ paddingVertical: spacing.sm }}>
                Sin información adicional.
              </Text>
            ) : null}
          </SectionCard>

          {/* VALORACIONES */}
          <SectionCard
            title="Valoraciones"
            subtitle="Opiniones de artistas tras eventos completados"
            icon={<Star />}
          >
            <ReviewsList userId={promotor.id} />
          </SectionCard>

          {/* CONTACTAR */}
          <Button
            variant="primary"
            fullWidth
            iconLeft={startingChat ? null : <MessageCircle />}
            onPress={handleStartChat}
            disabled={startingChat}
          >
            {startingChat ? 'Abriendo…' : 'Enviar mensaje'}
          </Button>

          {/* EVENTOS */}
          <SectionCard
            title="Eventos organizados"
            subtitle="Eventos activos de este promotor"
            icon={<Ticket />}
          >
            {loading ? (
              <ActivityIndicator color={colors.brand} style={{ marginVertical: spacing.lg }} />
            ) : events.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
                <Text variant="small" tone="muted">Sin eventos activos</Text>
              </View>
            ) : (
              <View style={{ gap: spacing.sm }}>
                {events.map(ev => (
                  <TouchableOpacity
                    key={ev.id}
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('EventDetail', { eventId: ev.id })}
                    style={{
                      backgroundColor: colors.surfaceAlt,
                      borderRadius: 12,
                      padding: spacing.md,
                      borderWidth: 1, borderColor: colors.border,
                    }}
                  >
                    {ev.image_url ? (
                      <Image
                        source={{ uri: ev.image_url }}
                        style={{ width: '100%', height: 130, borderRadius: 10, marginBottom: spacing.sm, backgroundColor: colors.surface }}
                        resizeMode="cover"
                      />
                    ) : null}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      {ev.type ? <Badge tone="brand">{ev.type}</Badge> : <View />}
                      {ev.budget ? (
                        <Text variant="bodyStr" tone="success">
                          {Number(ev.budget).toLocaleString('es-ES')} €
                        </Text>
                      ) : null}
                    </View>
                    <Text variant="bodyStr" numberOfLines={2} style={{ marginBottom: spacing.xs }}>{ev.name}</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, rowGap: 4 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Calendar size={12} color={colors.textMuted} />
                        <Text variant="caption" tone="muted">{formatDate(ev.date)}</Text>
                      </View>
                      {ev.location ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
                          <MapPin size={12} color={colors.textMuted} />
                          <Text variant="caption" tone="muted" numberOfLines={1}>{ev.location}</Text>
                        </View>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </SectionCard>

          {/* ARTISTAS APLICADOS */}
          {!loading && eventsWithApps.length > 0 ? (
            <SectionCard
              title="Artistas aplicados"
              subtitle="Han solicitado participar en sus eventos"
              icon={<Users />}
            >
              {eventsWithApps.map((ev, evIdx) => (
                <View
                  key={ev.id}
                  style={{
                    marginTop: evIdx === 0 ? 0 : spacing.md,
                    paddingTop: evIdx === 0 ? 0 : spacing.md,
                    borderTopWidth: evIdx === 0 ? 0 : 0.5,
                    borderTopColor: colors.divider,
                  }}
                >
                  <Text variant="overline" tone="brand" style={{ marginBottom: spacing.sm }}>
                    {ev.name}
                  </Text>
                  {ev.applications.map(app => {
                    const artistData = app.artist ?? app.user ?? null;
                    return (
                      <TouchableOpacity
                        key={app.id}
                        activeOpacity={artistData ? 0.75 : 1}
                        disabled={!artistData}
                        onPress={() => artistData && navigation.navigate('ArtistProfile', { artist: artistData })}
                        style={{
                          flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
                          paddingVertical: spacing.sm,
                          borderTopWidth: 0.5, borderTopColor: colors.divider,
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
                          </Text>
                          {artistData?.location ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                              <MapPin size={11} color={colors.textMuted} />
                              <Text variant="caption" tone="muted">{artistData.location}</Text>
                            </View>
                          ) : null}
                        </View>
                        <StatusBadge status={app.status} />
                        {artistData ? <ChevronRight size={16} color={colors.textMuted} /> : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </SectionCard>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
};

export default PromoterProfileScreen;
