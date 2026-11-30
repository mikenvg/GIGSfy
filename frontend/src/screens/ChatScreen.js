import React, { useState, useRef, useCallback } from 'react';
import {
  View, TouchableOpacity, ActivityIndicator, ScrollView,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  ChevronLeft, Send, Check, CheckCheck, MessageCircle, Mic2, Building2, BadgeCheck,
} from 'lucide-react-native';
import { Screen, Text, Avatar, Input, EmptyState, Badge } from '../components/ui';
import { useTheme } from '../theme';
import { chatAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import RoleBadge from '../components/RoleBadge';

const formatTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
};

const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear()
  && a.getMonth() === b.getMonth()
  && a.getDate() === b.getDate();

const formatDayLabel = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (isSameDay(d, today)) return 'Hoy';
  if (isSameDay(d, yesterday)) return 'Ayer';
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
};

const ChatScreen = ({ navigation, route }) => {
  const { conversationId, otherUser: initialOther } = route.params || {};
  const { colors, spacing, radii } = useTheme();
  const { user } = useAuth();
  const myId = user?.id;

  const [messages, setMessages] = useState([]);
  const [otherUser, setOtherUser] = useState(initialOther || null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState('');

  const scrollRef = useRef(null);
  const lastMessageIdRef = useRef(null);

  const scrollToBottom = (animated = true) => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated });
    }, 50);
  };

  const loadMessages = async () => {
    try {
      const res = await chatAPI.getMessages(conversationId);
      if (res?.success) {
        const msgs = res.data.messages || [];
        const other = res.data.conversation?.other_user;
        if (other) setOtherUser(other);

        const lastId = msgs.length ? msgs[msgs.length - 1].id : null;
        if (lastId !== lastMessageIdRef.current || msgs.length !== messages.length) {
          setMessages(msgs);
          const wasNew = lastId && lastId !== lastMessageIdRef.current;
          lastMessageIdRef.current = lastId;
          if (wasNew) scrollToBottom(true);
        }
      }
    } catch {/* silent polling */}
  };

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        if (!alive) return;
        setLoading(true);
        await loadMessages();
        if (alive) setLoading(false);
        scrollToBottom(false);
        try { await chatAPI.markRead(conversationId); } catch {}
      })();

      const interval = setInterval(loadMessages, 4000);
      return () => {
        alive = false;
        clearInterval(interval);
        chatAPI.markRead(conversationId).catch(() => {});
      };
    }, [conversationId])
  );

  const handleSend = async () => {
    const content = text.trim();
    if (!content || sending) return;

    setSending(true);
    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      conversation_id: conversationId,
      sender_id: myId,
      content,
      created_at: new Date().toISOString(),
      _pending: true,
    };
    setMessages(prev => [...prev, optimistic]);
    setText('');
    scrollToBottom(true);

    try {
      const res = await chatAPI.sendMessage(conversationId, content);
      if (res?.success) {
        setMessages(prev => prev.map(m => (m.id === tempId ? res.data : m)));
        lastMessageIdRef.current = res.data.id;
      } else {
        setMessages(prev => prev.filter(m => m.id !== tempId));
        Alert.alert('Error', res?.message || 'No se pudo enviar el mensaje.');
      }
    } catch {
      setMessages(prev => prev.filter(m => m.id !== tempId));
      Alert.alert('Error', 'No se pudo enviar el mensaje. Comprueba tu conexión.');
    } finally {
      setSending(false);
    }
  };

  const renderMessages = () => {
    const items = [];
    let lastDay = null;

    messages.forEach((msg, idx) => {
      const day = formatDayLabel(msg.created_at);
      if (day !== lastDay) {
        items.push(
          <View key={`day-${idx}`} style={{ alignItems: 'center', marginVertical: spacing.md }}>
            <View style={{
              paddingHorizontal: spacing.md,
              paddingVertical: 4,
              borderRadius: radii.pill,
              backgroundColor: colors.surfaceAlt,
            }}>
              <Text variant="caption" tone="muted" style={{ fontFamily: 'Inter_700Bold' }}>
                {day}
              </Text>
            </View>
          </View>
        );
        lastDay = day;
      }

      const isMine = msg.sender_id === myId;
      const prevMsg = idx > 0 ? messages[idx - 1] : null;
      const nextMsg = idx < messages.length - 1 ? messages[idx + 1] : null;
      const samePrev = prevMsg && prevMsg.sender_id === msg.sender_id && formatDayLabel(prevMsg.created_at) === day;
      const sameNext = nextMsg && nextMsg.sender_id === msg.sender_id && formatDayLabel(nextMsg.created_at) === day;
      const isFirstOfGroup = !samePrev;
      const isLastOfGroup = !sameNext;

      // Esquinas para "tail" del grupo (estilo iMessage/WhatsApp).
      const sharpTail = 4;
      const fullRound = 18;
      const bubbleRadius = isMine
        ? {
            borderTopLeftRadius: fullRound,
            borderTopRightRadius: isFirstOfGroup ? fullRound : sharpTail,
            borderBottomRightRadius: isLastOfGroup ? sharpTail : sharpTail,
            borderBottomLeftRadius: fullRound,
          }
        : {
            borderTopRightRadius: fullRound,
            borderTopLeftRadius: isFirstOfGroup ? fullRound : sharpTail,
            borderBottomLeftRadius: isLastOfGroup ? sharpTail : sharpTail,
            borderBottomRightRadius: fullRound,
          };

      const bubbleBg = isMine ? colors.brand : colors.surface;
      const textColor = isMine ? colors.textOnBrand : colors.text;
      const timeColor = isMine ? 'rgba(255,255,255,0.78)' : colors.textMuted;

      items.push(
        <View
          key={msg.id}
          style={{
            flexDirection: 'row',
            justifyContent: isMine ? 'flex-end' : 'flex-start',
            marginTop: isFirstOfGroup ? spacing.sm : 2,
            paddingHorizontal: spacing.xs,
          }}
        >
          <View
            style={[
              {
                maxWidth: '78%',
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                backgroundColor: bubbleBg,
                borderWidth: isMine ? 0 : 1,
                borderColor: colors.border,
              },
              bubbleRadius,
              msg._pending && { opacity: 0.65 },
            ]}
          >
            <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 15, lineHeight: 20, color: textColor }}>
              {msg.content}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end', marginTop: 4 }}>
              <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: timeColor }}>
                {formatTime(msg.created_at)}
              </Text>
              {isMine && !msg._pending ? (
                msg.read_at
                  ? <CheckCheck size={13} color={timeColor} />
                  : <Check size={13} color={timeColor} />
              ) : null}
            </View>
          </View>
        </View>
      );
    });

    return items;
  };

  const openProfile = () => {
    if (!otherUser) return;
    if (otherUser.role === 'artista') {
      navigation.navigate('ArtistProfile', { artist: otherUser });
    } else if (otherUser.role === 'promotor') {
      navigation.navigate('PromoterProfile', { promotor: otherUser });
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']} keyboardAvoiding>
      {/* Header consistente con el resto de la app */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        minHeight: 60,
        backgroundColor: colors.bg,
        borderBottomWidth: 0.5,
        borderBottomColor: colors.divider,
      }}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={{
            width: 36, height: 36, borderRadius: 18,
            backgroundColor: colors.surfaceAlt,
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          <ChevronLeft size={20} color={colors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={openProfile}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}
        >
          <Avatar
            size={40}
            source={otherUser?.avatar_url ? { uri: otherUser.avatar_url } : null}
            name={otherUser?.name}
          />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text variant="bodyStr" numberOfLines={1} style={{ flexShrink: 1 }}>
                {otherUser?.name || 'Usuario'}
              </Text>
              {otherUser?.verified ? <BadgeCheck size={14} color={colors.brand} /> : null}
              <RoleBadge role={otherUser?.role} style={{ marginLeft: 2 }} />
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* Cuerpo */}
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.brand} size="large" />
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1, backgroundColor: colors.bg }}
          contentContainerStyle={{
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.md,
            flexGrow: 1,
          }}
          onContentSizeChange={() => scrollToBottom(false)}
        >
          {messages.length === 0 ? (
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <EmptyState
                icon={<MessageCircle />}
                title="Empieza la conversación"
                description={`Envía el primer mensaje a ${otherUser?.name || 'este usuario'}.`}
              />
            </View>
          ) : (
            renderMessages()
          )}
        </ScrollView>
      )}

      {/* Composer */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: Platform.OS === 'ios' ? spacing.lg : spacing.sm,
        borderTopWidth: 0.5,
        borderTopColor: colors.divider,
        backgroundColor: colors.bg,
      }}>
        <View style={{ flex: 1 }}>
          <Input
            value={text}
            onChangeText={setText}
            placeholder="Escribe un mensaje…"
            multiline
            maxLength={2000}
          />
        </View>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSend}
          disabled={!text.trim() || sending}
          style={{
            width: 46, height: 46, borderRadius: 23,
            backgroundColor: text.trim() ? colors.brand : colors.surfaceAlt,
            alignItems: 'center', justifyContent: 'center',
            opacity: sending ? 0.6 : 1,
          }}
        >
          {sending
            ? <ActivityIndicator color={colors.textOnBrand} size="small" />
            : <Send size={18} color={text.trim() ? colors.textOnBrand : colors.textMuted} />}
        </TouchableOpacity>
      </View>
    </Screen>
  );
};

export default ChatScreen;
