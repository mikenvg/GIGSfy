import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { chatAPI } from '../services/api';

const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
};

const formatRelative = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now - d;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'ahora';
  if (diffMin < 60) return `${diffMin}m`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return `${diffD}d`;
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
};

const ChatListScreen = ({ navigation }) => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadConversations = async () => {
    try {
      const res = await chatAPI.getConversations();
      if (res.success) setConversations(res.data || []);
    } catch (e) {
      // silencioso
    }
  };

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        if (alive) {
          setLoading(true);
          await loadConversations();
          if (alive) setLoading(false);
        }
      })();
      // refrescar cada 8s mientras la pantalla esté visible
      const interval = setInterval(loadConversations, 8000);
      return () => {
        alive = false;
        clearInterval(interval);
      };
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  const openConversation = (conv) => {
    navigation.navigate('ChatDetail', {
      conversationId: conv.id,
      otherUser: conv.other_user,
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>💬 Mensajes</Text>
        <Text style={styles.headerSubtitle}>
          {conversations.length === 0
            ? 'Aún no tienes conversaciones'
            : `${conversations.length} conversación${conversations.length === 1 ? '' : 'es'}`}
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#285A48" size="large" />
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>💌</Text>
          <Text style={styles.emptyTitle}>Sin mensajes todavía</Text>
          <Text style={styles.emptySub}>
            Cuando inicies o recibas una conversación con otro usuario, aparecerá aquí.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#285A48" />}
        >
          {conversations.map(conv => {
            const other = conv.other_user;
            const isUnread = conv.unread_count > 0;
            return (
              <TouchableOpacity
                key={conv.id}
                style={styles.row}
                onPress={() => openConversation(conv)}
                activeOpacity={0.7}
              >
                <View style={[styles.avatar, isUnread && styles.avatarUnread]}>
                  <Text style={styles.avatarText}>{getInitials(other?.name)}</Text>
                </View>
                <View style={styles.rowBody}>
                  <View style={styles.rowTop}>
                    <Text style={[styles.rowName, isUnread && styles.rowNameUnread]} numberOfLines={1}>
                      {other?.name || 'Usuario'}
                    </Text>
                    <Text style={styles.rowTime}>{formatRelative(conv.last_message_at)}</Text>
                  </View>
                  <View style={styles.rowBottom}>
                    <Text
                      style={[styles.rowPreview, isUnread && styles.rowPreviewUnread]}
                      numberOfLines={1}
                    >
                      {conv.last_message_preview || 'Empieza la conversación'}
                    </Text>
                    {isUnread && (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadBadgeText}>{conv.unread_count}</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.roleTag}>
                    <Text style={styles.roleTagText}>
                      {other?.role === 'artista' ? '🎤 Artista' : '🎪 Promotor'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
          <View style={{ height: 24 }} />
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  header: {
    backgroundColor: '#285A48',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: { fontSize: 26, fontWeight: '900', color: '#fff' },
  headerSubtitle: { fontSize: 13, color: '#cdeadb', marginTop: 4 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  emptyIcon: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  emptySub: { fontSize: 13, color: '#64748b', textAlign: 'center', lineHeight: 19 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#cdeadb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarUnread: { backgroundColor: '#285A48' },
  avatarText: { fontSize: 18, fontWeight: '800', color: '#285A48' },
  rowBody: { flex: 1 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  rowName: { fontSize: 15, fontWeight: '700', color: '#0f172a', flex: 1, marginRight: 8 },
  rowNameUnread: { fontWeight: '900' },
  rowTime: { fontSize: 11, color: '#94a3b8', fontWeight: '600' },
  rowBottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowPreview: { fontSize: 13, color: '#64748b', flex: 1 },
  rowPreviewUnread: { color: '#0f172a', fontWeight: '600' },
  unreadBadge: {
    backgroundColor: '#285A48',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  roleTag: { marginTop: 4, alignSelf: 'flex-start' },
  roleTagText: { fontSize: 11, color: '#94a3b8', fontWeight: '600' },
});

export default ChatListScreen;
