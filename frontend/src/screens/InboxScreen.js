import React, { useCallback, useState } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MessageCircle, FileText } from 'lucide-react-native';
import { Screen, Header, Text, Avatar, Badge, EmptyState, Chip } from '../components/ui';
import { useTheme } from '../theme';
import { chatAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ApplicationsScreen from './ApplicationsScreen';
import RoleBadge from '../components/RoleBadge';

const formatRelative = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (diff < 60) return 'ahora';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
};

const MessagesTab = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await chatAPI.getConversations();
      if (res?.success) setConversations(res.data || []);
    } catch {}
  };

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => { setLoading(true); await load(); if (alive) setLoading(false); })();
    return () => { alive = false; };
  }, []));

  if (loading) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.brand} /></View>;
  }
  if (!conversations.length) {
    return (
      <EmptyState
        icon={<MessageCircle />}
        title="Sin mensajes todavía"
        description="Cuando inicies o recibas una conversación, aparecerá aquí."
      />
    );
  }
  return (
    <ScrollView
      style={{ flex: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.brand} />}
    >
      {conversations.map(conv => {
        const other = conv.other_user;
        const unread = conv.unread_count > 0;
        return (
          <TouchableOpacity
            key={conv.id}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('ChatDetail', { conversationId: conv.id, otherUser: other })}
            style={{
              flexDirection: 'row', alignItems: 'center', gap: spacing.md,
              paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
              borderBottomWidth: 0.5, borderBottomColor: colors.divider,
              backgroundColor: colors.surface,
            }}
          >
            <Avatar size={52} source={other?.avatar_url ? { uri: other.avatar_url } : null} name={other?.name} ring={unread} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 8 }}>
                  <Text variant={unread ? 'bodyStr' : 'bodyMd'} numberOfLines={1} style={{ flexShrink: 1 }}>
                    {other?.name || 'Usuario'}
                  </Text>
                  <RoleBadge role={other?.role} />
                </View>
                <Text variant="caption" tone="muted">{formatRelative(conv.last_message_at)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                <Text
                  variant="small"
                  tone={unread ? 'default' : 'muted'}
                  numberOfLines={1}
                  style={{ flex: 1 }}
                >
                  {conv.last_message_preview || 'Empieza la conversación'}
                </Text>
                {unread ? <Badge tone="brand">{conv.unread_count}</Badge> : null}
              </View>
            </View>
          </TouchableOpacity>
        );
      })}
      <View style={{ height: 24 }} />
    </ScrollView>
  );
};

const InboxScreen = ({ navigation }) => {
  const { spacing } = useTheme();
  const { user } = useAuth();
  const [tab, setTab] = useState('messages');

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Header title="Bandeja" showBack onBack={() => navigation.goBack()} />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
        <Chip label="Mensajes" selected={tab === 'messages'} onPress={() => setTab('messages')} leadingIcon={<MessageCircle />} />
        <Chip label="Postulaciones" selected={tab === 'applications'} onPress={() => setTab('applications')} leadingIcon={<FileText />} />
      </View>
      <View style={{ flex: 1 }}>
        {tab === 'messages'
          ? <MessagesTab navigation={navigation} />
          : <ApplicationsScreen navigation={navigation} embedded />}
      </View>
    </Screen>
  );
};

export default InboxScreen;
