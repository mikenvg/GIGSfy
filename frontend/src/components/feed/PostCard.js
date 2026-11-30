import React, { useCallback, useState } from 'react';
import { View, Image, TouchableOpacity, Pressable, StyleSheet, Share, Platform } from 'react-native';
import { Heart, MessageCircle, Share2, Bookmark, MapPin, Calendar, BadgeCheck, Music2, Video as VideoIcon, Headphones, Volume2, VolumeX } from 'lucide-react-native';
import MediaVideo from '../MediaVideo';
import useAudioToggle from '../../hooks/useAudioToggle';
import { Text, Avatar, Badge } from '../ui';
import { useTheme } from '../../theme';
import { postsAPI } from '../../services/api';
import { resolveMediaUrl as resolveUrl } from '../../config/env';

const formatRelative = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const diff = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (diff < 60) return 'ahora';
  if (diff < 3600) return `hace ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)} h`;
  if (diff < 604800) return `hace ${Math.floor(diff / 86400)} d`;
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatNumber = (n) => {
  if (n == null) return '0';
  if (n < 1000) return String(n);
  if (n < 1_000_000) return (n / 1000).toFixed(n < 10_000 ? 1 : 0).replace('.0', '') + 'k';
  return (n / 1_000_000).toFixed(1).replace('.0', '') + 'M';
};

const PostCard = ({ item, navigation, isVisible = false, onSavedChange }) => {
  const { colors, spacing, radii, isDark } = useTheme();
  const data = item.data || {};
  const isMedia = item.kind === 'media';
  const isEvent = item.kind === 'event';
  const author = isMedia ? data.author : data.promoter;

  const [liked, setLiked] = useState(!!data.liked);
  const [likes, setLikes] = useState(Number(data.likes_count || 0));
  const [comments] = useState(Number(data.comments_count || 0));
  const [saved, setSaved] = useState(!!data.saved);

  const { playing: audioPlaying, toggle: toggleAudio } = useAudioToggle();
  const [muted, setMuted] = useState(true);

  const targetType = isMedia ? 'media' : 'event';
  const targetId = data.id;

  const toggleLike = useCallback(async () => {
    setLiked(prev => !prev);
    setLikes(prev => liked ? Math.max(0, prev - 1) : prev + 1);
    try {
      const res = await postsAPI.toggleLike(targetType, targetId);
      if (res?.success) {
        setLiked(res.data.liked);
        setLikes(res.data.count);
      }
    } catch {}
  }, [liked, targetType, targetId]);

  const toggleSaved = useCallback(async () => {
    const optimistic = !saved;
    setSaved(optimistic);
    try {
      const res = await postsAPI.toggleSave(targetType, targetId);
      const next = res?.success ? !!res.data?.saved : !optimistic;
      setSaved(next);
      onSavedChange?.(next);
    } catch {
      setSaved(!optimistic);
    }
  }, [saved, targetType, targetId, onSavedChange]);

  const onShare = useCallback(async () => {
    const title = isEvent ? data.name : data.title;
    const message = isEvent
      ? `${data.name} — ${data.location || ''} (${new Date(data.date).toLocaleDateString('es-ES')})`
      : `${author?.name || 'Artista'}: ${data.title}`;
    try {
      await Share.share({ message: `${title}\n\n${message}\n\nGIGSfy` });
    } catch {}
  }, [data, isEvent, author?.name]);

  const openComments = () => navigation.navigate('Comments', { type: targetType, id: targetId, title: isEvent ? data.name : data.title });
  const openEvent = () => navigation.navigate('EventDetail', { eventId: data.id });
  const openAuthor = () => {
    if (!author) return;
    navigation.navigate(author.role === 'promotor' ? 'PromoterProfile' : 'ArtistProfile', author.role === 'promotor' ? { promotor: author } : { artist: author });
  };

  const playAudio = async () => {
    const url = resolveUrl(data.file_url, data.file_path);
    if (!url) return;
    try {
      await toggleAudio(url);
    } catch {}
  };

  const renderMedia = () => {
    if (isEvent) {
      return data.image_url ? (
        <Image source={{ uri: data.image_url }} style={styles.media} resizeMode="cover" />
      ) : (
        <View style={[styles.mediaPlaceholder, { backgroundColor: colors.surfaceAlt }]}>
          <Calendar size={40} color={colors.textMuted} strokeWidth={1.5} />
        </View>
      );
    }
    const mediaUrl = resolveUrl(data.file_url, data.file_path);
    if (data.type === 'photo' && mediaUrl) {
      return <Image source={{ uri: mediaUrl }} style={styles.media} resizeMode="cover" />;
    }
    if (data.type === 'video' && mediaUrl) {
      return (
        <Pressable onPress={() => setMuted(m => !m)}>
          <View pointerEvents="none">
            <MediaVideo
              uri={mediaUrl}
              style={styles.media}
              autoPlay
              active={isVisible}
              muted={muted}
              loop
              nativeControls={false}
            />
          </View>
          <View style={styles.muteBadge} pointerEvents="none">
            {muted ? <VolumeX color="#fff" size={16} /> : <Volume2 color="#fff" size={16} />}
          </View>
        </Pressable>
      );
    }
    if (data.type === 'audio') {
      return (
        <TouchableOpacity
          style={[styles.audioBox, { backgroundColor: colors.brand }]}
          activeOpacity={0.85}
          onPress={playAudio}
        >
          <View style={styles.audioPlay}>
            <Headphones color="#fff" size={28} />
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text variant="bodyStr" color="#fff">{data.title}</Text>
            <Text variant="caption" color="rgba(255,255,255,0.8)">
              {audioPlaying ? 'Reproduciendo…' : 'Toca para reproducir'}
            </Text>
          </View>
        </TouchableOpacity>
      );
    }
    return (
      <View style={[styles.mediaPlaceholder, { backgroundColor: colors.surfaceAlt }]}>
        <Music2 size={40} color={colors.textMuted} strokeWidth={1.5} />
      </View>
    );
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeft} activeOpacity={0.7} onPress={openAuthor}>
          <Avatar size={42} source={author?.avatar_url ? { uri: author.avatar_url } : null} name={author?.name} />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text variant="bodyStr" numberOfLines={1}>{author?.name || 'Usuario'}</Text>
              {author?.verified ? <BadgeCheck size={14} color={colors.brand} /> : null}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {author?.location ? (
                <>
                  <MapPin size={11} color={colors.textMuted} />
                  <Text variant="caption" tone="muted" numberOfLines={1}>{author.location}</Text>
                  <Text variant="caption" tone="muted">·</Text>
                </>
              ) : null}
              <Text variant="caption" tone="muted">{formatRelative(data.created_at)}</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {isEvent && data.type ? (
        <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.sm, flexDirection: 'row' }}>
          <Badge tone="brand" dot>{data.type}</Badge>
        </View>
      ) : null}

      {/* Media */}
      {isEvent ? (
        <TouchableOpacity activeOpacity={0.95} onPress={openEvent} style={styles.mediaFrame}>
          {renderMedia()}
        </TouchableOpacity>
      ) : data.type === 'audio' ? (
        renderMedia()
      ) : (
        <View style={styles.mediaFrame}>{renderMedia()}</View>
      )}

      {/* Body */}
      <View style={{ padding: spacing.lg, paddingTop: spacing.md }}>
        {isEvent ? (
          <>
            <Text variant="h3" numberOfLines={2} style={{ marginBottom: 6 }}>{data.name}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
                <Calendar size={12} color={colors.textMuted} />
                <Text variant="caption" tone="muted" style={{ marginLeft: 4 }}>
                  {new Date(data.date).toLocaleDateString('es-ES', { day:'2-digit', month:'short' })}
                </Text>
              </View>
              {data.location ? (
                <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
                  <MapPin size={12} color={colors.textMuted} />
                  <Text variant="caption" tone="muted" style={{ marginLeft: 4 }} numberOfLines={1}>{data.location}</Text>
                </View>
              ) : null}
              {data.budget ? (
                <View style={[styles.chip, { backgroundColor: colors.brandSoft }]}>
                  <Text variant="caption" color={colors.brandSoftFg} style={{ fontFamily: 'Inter_700Bold' }}>
                    {Number(data.budget).toLocaleString('es-ES')} €
                  </Text>
                </View>
              ) : null}
            </View>
            {data.description ? (
              <Text variant="body" tone="muted" numberOfLines={3}>{data.description}</Text>
            ) : null}
          </>
        ) : (
          <>
            {data.title ? <Text variant="h3" numberOfLines={2} style={{ marginBottom: 6 }}>{data.title}</Text> : null}
            {data.description ? <Text variant="body" tone="muted" numberOfLines={3}>{data.description}</Text> : null}
          </>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.surfaceAlt }]} onPress={toggleLike} activeOpacity={0.7}>
          <Heart
            size={22}
            color={liked ? colors.danger : colors.text}
            fill={liked ? colors.danger : 'transparent'}
            strokeWidth={2}
          />
          <Text variant="small" style={{ marginLeft: 6 }}>{formatNumber(likes)}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.surfaceAlt }]} onPress={openComments} activeOpacity={0.7}>
          <MessageCircle size={22} color={colors.text} strokeWidth={2} />
          <Text variant="small" style={{ marginLeft: 6 }}>{formatNumber(comments)}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.surfaceAlt }]} onPress={onShare} activeOpacity={0.7}>
          <Share2 size={22} color={colors.text} strokeWidth={2} />
        </TouchableOpacity>

        <View style={{ flex: 1 }} />

        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: saved ? colors.brandSoft : colors.surfaceAlt }]} onPress={toggleSaved} activeOpacity={0.7}>
          <Bookmark
            size={22}
            color={saved ? colors.brand : colors.text}
            fill={saved ? colors.brand : 'transparent'}
            strokeWidth={2}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 26,
    marginBottom: 18,
    borderWidth: 0.5,
    shadowColor: '#091413',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  mediaFrame: {
    marginHorizontal: 12,
    borderRadius: 20,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  media: {
    width: '100%',
    aspectRatio: 1.2,
    backgroundColor: '#000',
  },
  muteBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    padding: 7,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  mediaPlaceholder: {
    width: '100%',
    aspectRatio: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 22,
    paddingHorizontal: 18,
    marginHorizontal: 16,
    borderRadius: 14,
  },
  audioPlay: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
  },
});

export default PostCard;
