import React, { useCallback, useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  MessageCircle, Mic2, CheckCircle2, XCircle, Star, Target,
  Ban, Bell, BellOff, MessageSquare, CornerDownRight, AtSign, Heart,
} from 'lucide-react-native';
import { Screen, Header, Text, Button } from '../components/ui';
import { useTheme } from '../theme';
import { notificationsAPI } from '../services/api';

const TYPE_META = {
  message:              { Icon: MessageCircle, hue: 'brand',   label: 'Mensaje' },
  application_new:      { Icon: Mic2,          hue: 'info',    label: 'Nueva postulación' },
  application_accepted: { Icon: CheckCircle2,  hue: 'success', label: 'Postulación aceptada' },
  application_rejected: { Icon: XCircle,       hue: 'danger',  label: 'Postulación rechazada' },
  review_received:      { Icon: Star,          hue: 'warning', label: 'Nueva valoración' },
  review_pending:       { Icon: Star,          hue: 'warning', label: 'Valoración pendiente' },
  event_match:          { Icon: Target,        hue: 'brand',   label: 'Evento para ti' },
  event_cancelled:      { Icon: Ban,           hue: 'danger',  label: 'Evento cancelado' },
  comment_new:          { Icon: MessageSquare, hue: 'brand',   label: 'Nuevo comentario' },
  comment_reply:        { Icon: CornerDownRight, hue: 'brand', label: 'Respuesta' },
  comment_like:         { Icon: Heart,         hue: 'danger',  label: 'Like en comentario' },
  post_like:            { Icon: Heart,         hue: 'danger',  label: 'Like en publicación' },
  mention:              { Icon: AtSign,        hue: 'brand',   label: 'Mención' },
  system:               { Icon: Bell,          hue: 'neutral', label: 'Sistema' },
  default:              { Icon: Bell,          hue: 'neutral', label: '' },
};

const HUE = (colors) => ({
  brand:   { bg: colors.brandSoft,   fg: colors.brand },
  info:    { bg: colors.infoSoft,    fg: colors.info },
  success: { bg: colors.successSoft, fg: colors.success },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  danger:  { bg: colors.dangerSoft,  fg: colors.danger },
  neutral: { bg: colors.surfaceAlt,  fg: colors.textMuted },
});

const formatRelative = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (diff < 60) return 'ahora';
  if (diff < 3600) return `hace ${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `hace ${Math.floor(diff / 86400)}d`;
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
};

const parseData = (notif) => {
  const d = notif.data;
  if (!d) return {};
  if (typeof d === 'string') {
    try { return JSON.parse(d); } catch { return {}; }
  }
  return d;
};

/**
 * Agrupa notificaciones del mismo tipo+target dentro de 24h en una sola fila.
 * Cada grupo contiene: representative (la más reciente), count, allIds, unreadCount.
 */
const buildGroups = (notifications) => {
  const groups = [];
  const indexByKey = new Map();
  const HOUR_24 = 24 * 3600 * 1000;

  notifications.forEach(n => {
    const data = parseData(n);
    const targetKey = data.target_id ?? data.event_id ?? data.conversation_id ?? data.comment_id ?? 'none';
    const groupKey = `${n.type}::${targetKey}`;
    const created = new Date(n.created_at).getTime();
    const existing = indexByKey.get(groupKey);
    if (existing != null) {
      const g = groups[existing];
      // Mismo grupo solo si la primera notificación es reciente (24h)
      if (Math.abs(g.firstAt - created) <= HOUR_24) {
        g.ids.push(n.id);
        g.count += 1;
        if (!n.read_at) g.unread += 1;
        return;
      }
    }
    groups.push({
      key: `${groupKey}::${created}`,
      representative: n,
      ids: [n.id],
      count: 1,
      unread: n.read_at ? 0 : 1,
      firstAt: created,
    });
    indexByKey.set(groupKey, groups.length - 1);
  });

  return groups;
};

const NotificationsScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const hues = HUE(colors);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await notificationsAPI.getNotifications();
      if (res?.success) setNotifications(res.data || []);
    } catch {}
  };

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => { setLoading(true); await load(); if (alive) setLoading(false); })();
    const interval = setInterval(load, 10000);
    return () => { alive = false; clearInterval(interval); };
  }, []));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const markAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
    } catch { Alert.alert('Error', 'No se pudo marcar como leídas.'); }
  };

  const markGroupRead = async (group) => {
    setNotifications(prev => prev.map(n =>
      group.ids.includes(n.id) ? { ...n, read_at: n.read_at || new Date().toISOString() } : n
    ));
    for (const id of group.ids) {
      try { await notificationsAPI.markRead(id); } catch {}
    }
  };

  const onPressGroup = async (group) => {
    if (group.unread > 0) await markGroupRead(group);
    const notif = group.representative;
    const data = parseData(notif);
    switch (notif.type) {
      case 'message':
        if (data.conversation_id) {
          navigation.navigate('ChatDetail', {
            conversationId: data.conversation_id,
            otherUser: { id: data.sender_id, name: data.sender_name },
          });
        }
        break;
      case 'application_new':
      case 'application_accepted':
      case 'application_rejected':
      case 'event_match':
      case 'event_cancelled':
        if (data.event_id) navigation.navigate('EventDetail', { eventId: data.event_id });
        break;
      case 'comment_new':
      case 'comment_reply':
      case 'comment_like':
      case 'mention':
        if (data.type && data.target_id) {
          if (data.type === 'event') {
            navigation.navigate('EventDetail', { eventId: data.target_id });
          } else if (data.type === 'media') {
            navigation.navigate('Comments', { type: 'media', id: data.target_id });
          }
        }
        break;
      case 'post_like':
        if (data.type === 'event' && data.target_id) {
          navigation.navigate('EventDetail', { eventId: data.target_id });
        }
        break;
      default: break;
    }
  };

  const onLongPressGroup = (group) => {
    Alert.alert(
      group.count > 1 ? `Eliminar ${group.count} notificaciones` : 'Eliminar notificación',
      '¿Estás seguro?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setNotifications(prev => prev.filter(n => !group.ids.includes(n.id)));
            for (const id of group.ids) {
              try { await notificationsAPI.deleteNotification(id); } catch {}
            }
          },
        },
      ]
    );
  };

  const groups = useMemo(() => buildGroups(notifications), [notifications]);
  const unreadCount = notifications.filter(n => !n.read_at).length;

  return (
    <Screen>
      <Header
        title="Notificaciones"
        subtitle={unreadCount > 0 ? `${unreadCount} sin leer` : 'Estás al día'}
        showBack
        onBack={() => navigation.goBack()}
        right={unreadCount > 0 ? (
          <Button size="sm" variant="ghost" onPress={markAllRead}>Marcar todas</Button>
        ) : null}
      />

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : groups.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl }}>
          <View style={{
            width: 64, height: 64, borderRadius: 32,
            backgroundColor: colors.brandSoft,
            alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg,
          }}>
            <BellOff size={28} color={colors.brand} />
          </View>
          <Text variant="h3" style={{ textAlign: 'center', marginBottom: 6 }}>Sin notificaciones</Text>
          <Text variant="body" tone="muted" style={{ textAlign: 'center' }}>
            Cuando recibas mensajes o haya novedades en tus postulaciones, aparecerán aquí.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        >
          {groups.map(group => {
            const notif = group.representative;
            const meta = TYPE_META[notif.type] || TYPE_META.default;
            const hue = hues[meta.hue] || hues.neutral;
            const isUnread = group.unread > 0;
            const isGroup = group.count > 1;
            const title = isGroup ? `${notif.title} (${group.count})` : notif.title;
            return (
              <TouchableOpacity
                key={group.key}
                activeOpacity={0.7}
                onPress={() => onPressGroup(group)}
                onLongPress={() => onLongPressGroup(group)}
                style={{
                  flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md,
                  paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
                  backgroundColor: isUnread ? colors.brandSoft : colors.surface,
                  borderBottomWidth: 0.5, borderBottomColor: colors.divider,
                }}
              >
                <View style={{ position: 'relative' }}>
                  <View style={{
                    width: 44, height: 44, borderRadius: 22,
                    backgroundColor: hue.bg,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <meta.Icon size={20} color={hue.fg} />
                  </View>
                  {isGroup ? (
                    <View style={{
                      position: 'absolute', top: -4, right: -4,
                      minWidth: 20, height: 20, paddingHorizontal: 4, borderRadius: 10,
                      backgroundColor: hue.fg,
                      alignItems: 'center', justifyContent: 'center',
                      borderWidth: 2, borderColor: isUnread ? colors.brandSoft : colors.surface,
                    }}>
                      <Text style={{ color: '#fff', fontSize: 10, fontFamily: 'Inter_700Bold' }}>
                        {group.count > 99 ? '99+' : group.count}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                    <Text variant={isUnread ? 'bodyStr' : 'bodyMd'} style={{ flex: 1 }} numberOfLines={1}>
                      {title}
                    </Text>
                    {isUnread ? (
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand }} />
                    ) : null}
                  </View>
                  {notif.body ? (
                    <Text variant="small" tone="muted" numberOfLines={2} style={{ marginBottom: 4 }}>
                      {notif.body}
                    </Text>
                  ) : null}
                  <Text variant="caption" tone="muted">{formatRelative(notif.created_at)}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
          <Text variant="caption" tone="muted" style={{ textAlign: 'center', paddingVertical: spacing.lg }}>
            Mantén pulsada una notificación para eliminarla
          </Text>
        </ScrollView>
      )}
    </Screen>
  );
};

export default NotificationsScreen;
