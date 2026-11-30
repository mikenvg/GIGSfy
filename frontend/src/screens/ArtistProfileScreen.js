import React, { useState, useEffect } from 'react';
import { View, ScrollView, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import {
  MapPin, Phone, Mail, Music2, MessageCircle, BadgeCheck, Mic2,
  Star, FileText, AlertCircle, Sparkles,
} from 'lucide-react-native';
import { Screen, Header, Text, Card, Badge, Avatar, Button, EmptyState } from '../components/ui';
import { useFavorites } from '../context/FavoritesContext';
import { Heart } from 'lucide-react-native';
import { useTheme } from '../theme';
import { chatAPI, favoritesAPI, mediaAPI } from '../services/api';
import ReviewsList from '../components/ReviewsList';
import MediaWallItem from '../components/profile/MediaWallItem';


const formatDate = (d) => (d ? new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : '');

const makeWallStyles = (c, s, r) => ({
  mediaCardV2: { backgroundColor: c.surface, borderRadius: r.lg, overflow: 'hidden', marginBottom: 14, borderWidth: 1, borderColor: c.border },
  mediaThumb: { width: '100%', height: 220, backgroundColor: c.bgInverted },
  mediaThumbPlaceholder: { width: '100%', height: 140, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  mediaThumbPlaceholderText: { color: c.textMuted, fontSize: 12, fontWeight: '600' },
  mediaCardBody: { padding: s.md },
  mediaCardHeader: { marginBottom: 4 },
  mediaTitle: { fontSize: 14, fontWeight: '700', color: c.text, marginBottom: 2 },
  mediaDesc: { fontSize: 12, color: c.textMuted, marginBottom: 2 },
  mediaDate: { fontSize: 11, color: c.textMuted },
  mediaAudioRow: { flexDirection: 'row', alignItems: 'center', gap: s.md, paddingVertical: 18, paddingHorizontal: s.md },
  mediaAudioBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  mediaAudioLabel: { fontSize: 13, fontWeight: '600' },
});

const ICON_MAP = {
  sparkles: Sparkles,
  star: Star,
  award: Star,
  crown: Star,
};

const parseGenres = (g) => {
  if (!g) return [];
  if (Array.isArray(g)) return g;
  try { return JSON.parse(g); } catch { return []; }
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

const ArtistProfileScreen = ({ route, navigation }) => {
  const { colors, spacing, radii } = useTheme();
  const wallStyles = makeWallStyles(colors, spacing, radii);
  const { artist } = route.params ?? {};
  const [startingChat, setStartingChat] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [mediaItems, setMediaItems] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(true);
  const { isFavorited, toggle: toggleFavorite } = useFavorites();
  const isFollowing = isFavorited('artist', artist?.id);

  useEffect(() => {
    if (!artist?.id) return;
    favoritesAPI.getFollowersCount(artist.id).then(res => {
      if (res?.success) setFollowersCount(res.data?.followers_count || 0);
    }).catch(() => {});
    
    // Cargar media del artista
    setLoadingMedia(true);
    mediaAPI.getUserMedia(artist.id).then(res => {
      if (res?.success) setMediaItems(res.data || []);
    }).catch(() => {}).finally(() => setLoadingMedia(false));
  }, [artist?.id]);

  const equippedFrame = artist?.equipped_frame?.[0] || null;
  const equippedBadge = artist?.equipped_badge?.[0] || null;

  const handleStartChat = async () => {
    if (!artist?.id || startingChat) return;
    setStartingChat(true);
    try {
      const res = await chatAPI.getOrCreate(artist.id);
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

  if (!artist) {
    return (
      <Screen>
        <Header title="Perfil" showBack onBack={() => navigation.goBack()} />
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EmptyState
            icon={<AlertCircle />}
            title="Perfil no disponible"
            description="No se pudo cargar la información del artista."
            actionLabel="Volver"
            onAction={() => navigation.goBack()}
          />
        </View>
      </Screen>
    );
  }

  const genres = parseGenres(artist.genres);

  return (
    <Screen>
      <Header
        title={artist.name || 'Artista'}
        showBack
        onBack={() => navigation.goBack()}
      />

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
              source={artist.avatar_url ? { uri: artist.avatar_url } : null}
              name={artist.name}
            />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <Text style={{ fontFamily: 'Inter_800ExtraBold', fontSize: 22, color: '#fff' }}>
              {artist.name}
            </Text>
            {artist.verified ? <BadgeCheck size={20} color="#fff" fill={colors.success} /> : null}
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
              <Mic2 size={12} color="#fff" />
              <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 12 }}>Artista</Text>
            </View>
            {artist.verified ? (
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

          {artist.location ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <MapPin size={13} color="rgba(255,255,255,0.85)" />
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontFamily: 'Inter_500Medium' }}>
                {artist.location}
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
              onPress={() => toggleFavorite('artist', artist.id)}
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

        {/* SECTIONS */}
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {/* INFO */}
          <SectionCard title="Información" icon={<FileText />}>
            {artist.bio ? <InfoRow label="Biografía" value={artist.bio} /> : null}
            {artist.phone ? <InfoRow label="Contacto" icon={<Phone />} value={artist.phone} /> : null}
            {artist.email ? <InfoRow label="Email" icon={<Mail />} value={artist.email} /> : null}
            {genres.length > 0 ? (
              <View style={{ paddingTop: spacing.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <Music2 size={12} color={colors.textMuted} />
                  <Text variant="overline" tone="muted">Géneros</Text>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {genres.map(g => <Badge key={g} tone="brand">{g}</Badge>)}
                </View>
              </View>
            ) : null}
            {!artist.bio && !artist.phone && !artist.email && genres.length === 0 ? (
              <Text variant="small" tone="muted" style={{ paddingVertical: spacing.sm }}>
                Sin información adicional.
              </Text>
            ) : null}
          </SectionCard>

          {/* MURO */}
          <SectionCard
            title="Muro de contenido"
            subtitle="Contenido publicado por el artista"
            icon={<Music2 />}
          >
            {loadingMedia ? (
              <ActivityIndicator color={colors.brand} style={{ paddingVertical: spacing.md }} />
            ) : mediaItems.length === 0 ? (
              <Text variant="small" tone="muted" style={{ paddingVertical: spacing.sm }}>
                Este artista aún no ha publicado contenido.
              </Text>
            ) : (
              mediaItems.map((item) => (
                <MediaWallItem
                  key={item.id}
                  item={item}
                  styles={wallStyles}
                  formatDate={formatDate}
                  themeColors={colors}
                />
              ))
            )}
          </SectionCard>

          {/* VALORACIONES */}
          <SectionCard
            title="Valoraciones"
            subtitle="Opiniones de promotores tras eventos completados"
            icon={<Star />}
          >
            <ReviewsList userId={artist.id} />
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
        </View>
      </ScrollView>
    </Screen>
  );
};

export default ArtistProfileScreen;
