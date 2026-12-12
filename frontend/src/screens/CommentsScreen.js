import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, FlatList, Platform, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView,
} from 'react-native';
import { Send, Trash2, Heart, MessageSquare, CornerDownRight, X } from 'lucide-react-native';
import { Screen, Header, Text, Avatar, Input, EmptyState } from '../components/ui';
import { useTheme } from '../theme';
import { postsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const formatRelative = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (diff < 60) return 'ahora';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
};

/**
 * Renderiza el cuerpo del comentario resaltando @menciones.
 * mentions: [{ id, name, start, length }]
 */
const CommentBody = ({ body, mentions = [], onMentionPress, color, brandColor }) => {
  if (!mentions.length) {
    return <Text variant="body" style={{ marginTop: 2, color }}>{body}</Text>;
  }
  // Construimos segmentos a partir de mentions ordenadas por start
  const sorted = [...mentions].sort((a, b) => a.start - b.start);
  const parts = [];
  let cursor = 0;
  sorted.forEach((m, i) => {
    if (m.start > cursor) parts.push({ k: `t${i}`, text: body.slice(cursor, m.start), mention: null });
    parts.push({ k: `m${i}`, text: body.substr(m.start, m.length), mention: m });
    cursor = m.start + m.length;
  });
  if (cursor < body.length) parts.push({ k: 'tail', text: body.slice(cursor), mention: null });

  return (
    <Text variant="body" style={{ marginTop: 2, color }}>
      {parts.map(p => p.mention ? (
        <Text
          key={p.k}
          style={{ color: brandColor, fontFamily: 'Inter_700Bold' }}
          onPress={() => onMentionPress?.(p.mention)}
        >
          {p.text}
        </Text>
      ) : (
        <Text key={p.k}>{p.text}</Text>
      ))}
    </Text>
  );
};

const CommentRow = ({
  item,
  isReply = false,
  currentUserId,
  themeColors,
  themeSpacing,
  onDelete,
  onToggleLike,
  onReply,
  onMentionPress,
}) => {
  const u = item.user || {};
  const mine = u.id === currentUserId;
  return (
    <View style={{
      flexDirection: 'row',
      gap: themeSpacing.sm,
      paddingHorizontal: themeSpacing.lg,
      paddingLeft: isReply ? themeSpacing.lg + 36 + themeSpacing.sm : themeSpacing.lg,
      paddingVertical: themeSpacing.sm,
    }}>
      <Avatar
        size={isReply ? 28 : 36}
        source={u.avatar_url ? { uri: u.avatar_url } : null}
        name={u.name}
      />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Text variant="bodyStr" style={{ color: themeColors.text }}>{u.name || 'Usuario'}</Text>
          <Text variant="caption" tone="muted">· {formatRelative(item.created_at)}</Text>
        </View>
        <CommentBody
          body={item.body}
          mentions={item.mentions || []}
          color={themeColors.text}
          brandColor={themeColors.brand}
          onMentionPress={onMentionPress}
        />

        {/* Acciones: like / responder */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: themeSpacing.md, marginTop: 6 }}>
          <TouchableOpacity
            hitSlop={6}
            onPress={() => onToggleLike(item)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          >
            <Heart
              size={14}
              color={item.liked ? themeColors.danger : themeColors.textMuted}
              fill={item.liked ? themeColors.danger : 'transparent'}
            />
            <Text variant="caption" tone={item.liked ? 'danger' : 'muted'} style={{ fontFamily: 'Inter_700Bold' }}>
              {item.likes_count > 0 ? item.likes_count : 'Me gusta'}
            </Text>
          </TouchableOpacity>

          {!isReply ? (
            <TouchableOpacity
              hitSlop={6}
              onPress={() => onReply(item)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
            >
              <CornerDownRight size={13} color={themeColors.textMuted} />
              <Text variant="caption" tone="muted" style={{ fontFamily: 'Inter_700Bold' }}>Responder</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {mine ? (
        <TouchableOpacity hitSlop={10} onPress={() => onDelete(item)}>
          <Trash2 size={16} color={themeColors.textMuted} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const CommentsScreen = ({ route, navigation }) => {
  const { type, id, title } = route.params || {};
  const { colors, spacing } = useTheme();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState(null); // comentario raíz al que respondemos
  const listRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await postsAPI.getComments(type, id);
      if (res?.success) setItems(res.data || []);
    } catch {}
  }, [type, id]);

  useEffect(() => { (async () => { setLoading(true); await load(); setLoading(false); })(); }, [load]);

  // Aplanar comentarios: cada raíz seguido de sus replies, conservando key
  const flatItems = useMemo(() => {
    const out = [];
    for (const c of items) {
      out.push({ ...c, _isReply: false });
      for (const r of c.replies || []) {
        out.push({ ...r, _isReply: true, _parentId: c.id });
      }
    }
    return out;
  }, [items]);

  const send = async () => {
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const parentId = replyTo?.id ?? null;
      const res = await postsAPI.addComment(type, id, text, parentId);
      if (res?.success) {
        if (parentId) {
          // Insertar reply en su raíz
          setItems(prev => prev.map(c =>
            c.id === parentId
              ? { ...c, replies: [...(c.replies || []), res.data] }
              : c
          ));
        } else {
          setItems(prev => [res.data, ...prev]);
        }
        setBody('');
        setReplyTo(null);
      }
    } catch {}
    setSending(false);
  };

  const remove = async (item) => {
    // Optimista: quitar de raíces o replies
    setItems(prev => prev
      .filter(c => c.id !== item.id)
      .map(c => ({ ...c, replies: (c.replies || []).filter(r => r.id !== item.id) }))
    );
    try { await postsAPI.deleteComment(item.id); } catch {}
  };

  const toggleLike = async (item) => {
    // Optimista
    const newLiked = !item.liked;
    const newCount = (item.likes_count || 0) + (newLiked ? 1 : -1);
    setItems(prev => prev.map(c => {
      if (c.id === item.id) return { ...c, liked: newLiked, likes_count: newCount };
      return {
        ...c,
        replies: (c.replies || []).map(r =>
          r.id === item.id ? { ...r, liked: newLiked, likes_count: newCount } : r
        ),
      };
    }));
    try { await postsAPI.toggleLike('comment', item.id); } catch {}
  };

  const onMentionPress = (m) => {
    // Solo navegamos si tenemos role (artist o promotor)
    if (m?.role === 'artista') {
      navigation.navigate('ArtistProfile', { artist: { id: m.id, name: m.name, avatar_url: m.avatar_url, verified: m.verified } });
    } else if (m?.role === 'promotor') {
      navigation.navigate('PromoterProfile', { promotor: { id: m.id, name: m.name, avatar_url: m.avatar_url, verified: m.verified } });
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Header title="Comentarios" subtitle={title} showBack onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={flatItems}
          keyExtractor={(c) => (c._isReply ? `r-${c.id}` : `c-${c.id}`)}
          renderItem={({ item }) => (
            <CommentRow
              item={item}
              isReply={item._isReply}
              currentUserId={user?.id}
              themeColors={colors}
              themeSpacing={spacing}
              onDelete={remove}
              onToggleLike={toggleLike}
              onReply={(c) => setReplyTo(c)}
              onMentionPress={onMentionPress}
            />
          )}
          contentContainerStyle={flatItems.length === 0 ? { flex: 1, justifyContent: 'center' } : { paddingVertical: spacing.sm }}
          ListEmptyComponent={
            <EmptyState
              icon={<MessageSquare />}
              title="Sé el primero en comentar"
              description="Aún no hay comentarios. Usa @ para mencionar a alguien."
            />
          }
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        />
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={80}
        style={{ flex: 1 }}
      >
        {/* Banner de respuesta activa */}
        {replyTo ? (
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
            paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
            backgroundColor: colors.brandSoft,
            borderTopWidth: 0.5, borderTopColor: colors.divider,
          }}>
            <CornerDownRight size={14} color={colors.brand} />
            <Text variant="caption" tone="brand" style={{ flex: 1 }}>
              Respondiendo a <Text variant="caption" tone="brand" style={{ fontFamily: 'Inter_700Bold' }}>{replyTo.user?.name || 'Usuario'}</Text>
            </Text>
            <TouchableOpacity hitSlop={8} onPress={() => setReplyTo(null)}>
              <X size={14} color={colors.brand} />
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={{
          flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm,
          paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
          borderTopWidth: 0.5, borderTopColor: colors.divider, backgroundColor: colors.bg,
        }}>
          <View style={{ flex: 1 }}>
            <Input
              value={body}
              onChangeText={setBody}
              placeholder={replyTo ? `Responder a @${(replyTo.user?.name || '').replace(/\s+/g, '')}…` : 'Añade un comentario… (usa @ para mencionar)'}
              multiline
            />
          </View>
          <TouchableOpacity
            disabled={!body.trim() || sending}
            onPress={send}
            style={{
              width: 46, height: 46, borderRadius: 23,
              backgroundColor: body.trim() ? colors.brand : colors.surfaceAlt,
              alignItems: 'center', justifyContent: 'center',
              opacity: sending ? 0.6 : 1,
            }}
          >
            <Send size={18} color={body.trim() ? '#fff' : colors.textMuted} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
};

export default CommentsScreen;
