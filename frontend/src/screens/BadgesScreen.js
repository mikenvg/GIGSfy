import React, { useState, useEffect } from 'react';
import { View, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Screen, Header, Text, Card, Badge, Avatar, Button, EmptyState } from '../components/ui';
import { useTheme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { badgesAPI } from '../services/api';
import { Sparkles, Star, Award, Crown, Check, Lock } from 'lucide-react-native';

const ICON_MAP = {
  sparkles: Sparkles,
  star: Star,
  award: Award,
  crown: Crown,
};

const BadgesScreen = ({ navigation }) => {
  const { colors, spacing, radii } = useTheme();
  const { user } = useAuth();
  const [allBadges, setAllBadges] = useState([]);
  const [myBadges, setMyBadges] = useState([]);
  const [loading, setLoading] = useState(true);

  const ratingCount = user?.rating_count || 0;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [allRes, myRes] = await Promise.all([
        badgesAPI.getAll(),
        badgesAPI.getMyBadges(),
      ]);
      if (allRes?.success) setAllBadges(allRes.data || []);
      if (myRes?.success) setMyBadges(myRes.data || []);
    } catch (e) {
      console.error('Error loading badges:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleEquip = async (badgeId) => {
    try {
      const res = await badgesAPI.equip(badgeId);
      if (res?.success) {
        await loadData();
      }
    } catch {
      Alert.alert('Error', 'No se pudo equipar el badge');
    }
  };

  const handleUnequip = async (badgeId) => {
    try {
      const res = await badgesAPI.unequip(badgeId);
      if (res?.success) {
        await loadData();
      }
    } catch {
      Alert.alert('Error', 'No se pudo desequipar el badge');
    }
  };

  const isUnlocked = (badgeId) => myBadges.some(b => b.id === badgeId);
  const isEquipped = (badgeId) => myBadges.some(b => b.id === badgeId && b.pivot?.equipped);

  const renderBadgeItem = (badge) => {
    const unlocked = isUnlocked(badge.id);
    const equipped = isEquipped(badge.id);
    const canUnlock = ratingCount >= badge.required_rating_count;

    const Icon = ICON_MAP[badge.visual_data?.icon] || Sparkles;

    return (
      <Card key={badge.id} variant="elevated" padding="md" style={{ marginBottom: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          {/* Preview */}
          <View style={{
            width: 56, height: 56, borderRadius: 28,
            backgroundColor: badge.type === 'frame'
              ? badge.visual_data?.color + '20'
              : colors.surfaceAlt,
            borderWidth: badge.type === 'frame' ? badge.visual_data?.border_width || 2 : 0,
            borderColor: badge.visual_data?.color || colors.border,
            alignItems: 'center', justifyContent: 'center',
          }}>
            {badge.type === 'badge' ? (
              <Icon size={24} color={badge.visual_data?.color || colors.text} />
            ) : (
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surface }} />
            )}
          </View>

          {/* Info */}
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 16 }}>{badge.name}</Text>
              {equipped && <Check size={16} color={colors.success} />}
            </View>
            <Text variant="small" tone="muted" style={{ marginTop: 2 }}>{badge.description}</Text>
            <Text variant="small" style={{ marginTop: 4, color: canUnlock ? colors.success : colors.warning }}>
              {badge.required_rating_count} valoraciones
            </Text>
          </View>

          {/* Actions */}
          {unlocked ? (
            equipped ? (
              <Button
                variant="outline"
                size="sm"
                onPress={() => handleUnequip(badge.id)}
                style={{ minWidth: 80 }}
              >
                Quitar
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onPress={() => handleEquip(badge.id)}
                style={{ minWidth: 80 }}
              >
                Equipar
              </Button>
            )
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Lock size={14} color={colors.textMuted} />
              <Text variant="small" tone="muted">
                Faltan {Math.max(0, badge.required_rating_count - ratingCount)}
              </Text>
            </View>
          )}
        </View>
      </Card>
    );
  };

  const frames = allBadges.filter(b => b.type === 'frame');
  const badges = allBadges.filter(b => b.type === 'badge');

  if (loading) {
    return (
      <Screen>
        <Header title="Tienda de Decoraciones" showBack />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title="Tienda de Decoraciones" showBack />
      <ScrollView style={{ flex: 1, padding: spacing.lg }}>
        {/* Stats */}
        <Card variant="elevated" padding="md" style={{ marginBottom: spacing.lg }}>
          <Text variant="small" tone="muted">Tu moneda</Text>
          <Text style={{ fontFamily: 'Inter_800ExtraBold', fontSize: 20, color: colors.brand }}>
            {ratingCount} valoraciones
          </Text>
          <Text variant="small" tone="muted" style={{ marginTop: 4 }}>
            Las decoraciones se desbloquean solas al llegar a las valoraciones necesarias.
          </Text>
        </Card>

        {/* Frames */}
        <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 18, marginBottom: spacing.md }}>Frames de Avatar</Text>
        {frames.length === 0 ? (
          <EmptyState icon={Lock} title="No hay frames" description="Próximamente" />
        ) : (
          frames.map(renderBadgeItem)
        )}

        {/* Badges */}
        <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 18, marginBottom: spacing.md, marginTop: spacing.lg }}>Badges</Text>
        {badges.length === 0 ? (
          <EmptyState icon={Lock} title="No hay badges" description="Próximamente" />
        ) : (
          badges.map(renderBadgeItem)
        )}
      </ScrollView>
    </Screen>
  );
};

export default BadgesScreen;
