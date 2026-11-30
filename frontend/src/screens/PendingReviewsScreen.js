import React, { useCallback, useState } from 'react';
import { View, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Star, Calendar, MapPin, Mic2, Building2, CheckCircle2 } from 'lucide-react-native';
import { Screen, Header, Text, Card, Avatar, Badge, Button, EmptyState } from '../components/ui';
import { useTheme } from '../theme';
import { reviewsAPI } from '../services/api';
import ReviewModal from '../components/ReviewModal';

const formatDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
};

const PendingReviewsScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeItem, setActiveItem] = useState(null);

  const load = async () => {
    try {
      const res = await reviewsAPI.getPending();
      if (res?.success) setPending(res.data || []);
    } catch {}
  };

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => { setLoading(true); await load(); if (alive) setLoading(false); })();
    return () => { alive = false; };
  }, []));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const openModal = (item) => { setActiveItem(item); setModalVisible(true); };
  const closeModal = () => { setModalVisible(false); setActiveItem(null); };
  const onSuccess = () => {
    if (!activeItem) return;
    setPending(prev => prev.filter(p =>
      !(p.event?.id === activeItem.event?.id && p.target_user?.id === activeItem.target_user?.id)
    ));
  };

  return (
    <Screen>
      <Header
        title="Valoraciones pendientes"
        subtitle={pending.length === 0 ? 'No tienes valoraciones pendientes' : `${pending.length} ${pending.length === 1 ? 'pendiente' : 'pendientes'}`}
        showBack
        onBack={() => navigation.goBack()}
      />

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : pending.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EmptyState
            icon={<CheckCircle2 />}
            title="Estás al día"
            description="Cuando termine un evento en el que hayas participado, podrás valorar al otro participante aquí."
          />
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        >
          {pending.map((item, idx) => {
            const target = item.target_user || {};
            const event = item.event || {};
            const RoleIcon = target.role === 'artista' ? Mic2 : Building2;
            return (
              <Card key={`${event.id}-${target.id}-${idx}`} variant="elevated" padding="md">
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md }}>
                  <Avatar
                    size={52}
                    source={target.avatar_url ? { uri: target.avatar_url } : null}
                    name={target.name}
                  />
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStr" numberOfLines={1}>{target.name}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                      <RoleIcon size={12} color={colors.textMuted} />
                      <Text variant="caption" tone="muted">
                        {target.role === 'artista' ? 'Artista' : 'Promotor'}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={{
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: 12,
                  padding: spacing.md,
                  borderLeftWidth: 3,
                  borderLeftColor: colors.brand,
                  marginBottom: spacing.md,
                }}>
                  <Text variant="overline" tone="muted" style={{ marginBottom: 4 }}>Evento</Text>
                  <Text variant="bodyMd" numberOfLines={2} style={{ marginBottom: spacing.sm }}>{event.name}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Calendar size={12} color={colors.textMuted} />
                    <Text variant="caption" tone="muted">{formatDate(event.date)}</Text>
                  </View>
                  {event.location ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <MapPin size={12} color={colors.textMuted} />
                      <Text variant="caption" tone="muted" numberOfLines={1}>{event.location}</Text>
                    </View>
                  ) : null}
                </View>

                <Button
                  variant="primary"
                  fullWidth
                  iconLeft={<Star />}
                  onPress={() => openModal(item)}
                >
                  Valorar ahora
                </Button>
              </Card>
            );
          })}
        </ScrollView>
      )}

      <ReviewModal
        visible={modalVisible}
        onClose={closeModal}
        onSuccess={onSuccess}
        event={activeItem?.event}
        targetUser={activeItem?.target_user}
      />
    </Screen>
  );
};

export default PendingReviewsScreen;
