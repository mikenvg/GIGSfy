import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, View, RefreshControl, ActivityIndicator, ScrollView } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell, Inbox as InboxIcon, Sparkles, Sparkle, Users, MapPin,
} from 'lucide-react-native';
import { Screen, Text, IconButton, EmptyState, Chip } from '../components/ui';
import { Image } from 'react-native';
import { useTheme } from '../theme';
import PostCard from '../components/feed/PostCard';
import FeedSkeleton from '../components/feed/FeedSkeleton';
import { feedAPI, notificationsAPI, chatAPI } from '../services/api';

const FILTERS = [
  { key: 'foryou',    label: 'Para ti',    Icon: Sparkle },
  { key: 'following', label: 'Siguiendo', Icon: Users },
  { key: 'nearby',    label: 'Cerca',     Icon: MapPin },
];

const FeedScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const isFocused = useIsFocused();
  const [visibleIds, setVisibleIds] = useState(() => new Set());
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    setVisibleIds(new Set(viewableItems.map(v => v.item?.id)));
  }).current;
  const [cursor, setCursor] = useState(0);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [unreadNotif, setUnreadNotif] = useState(0);
  const [unreadMsg, setUnreadMsg] = useState(0);
  const [filter, setFilter] = useState('foryou');

  const load = useCallback(async (reset = false, overrideFilter = null) => {
    try {
      const c = reset ? 0 : cursor;
      const f = overrideFilter ?? filter;
      const res = await feedAPI.getFeed({ cursor: c, limit: 20, filter: f });
      if (res?.success) {
        setItems(prev => reset ? res.data : [...prev, ...res.data]);
        setCursor(res.meta?.next_cursor ?? c + res.data.length);
        setNextCursor(res.meta?.next_cursor ?? null);
      }
    } catch {}
  }, [cursor, filter]);

  const onChangeFilter = async (key) => {
    if (key === filter) return;
    setFilter(key);
    setLoading(true);
    setItems([]);
    setCursor(0);
    setNextCursor(null);
    await load(true, key);
    setLoading(false);
  };

  const loadCounters = useCallback(async () => {
    try {
      const [n, c] = await Promise.all([
        notificationsAPI.getUnreadCount?.().catch(() => null),
        chatAPI.getConversations?.().catch(() => null),
      ]);
      if (n?.success) setUnreadNotif(Number(n.data?.count || 0));
      if (c?.success) {
        const total = (c.data || []).reduce((acc, x) => acc + (Number(x.unread_count) || 0), 0);
        setUnreadMsg(total);
      }
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      await load(true);
      if (alive) setLoading(false);
      loadCounters();
    })();
    return () => { alive = false; };
  }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await load(true);
    await loadCounters();
    setRefreshing(false);
  };

  const onEndReached = async () => {
    if (loadingMore || nextCursor == null) return;
    setLoadingMore(true);
    await load(false);
    setLoadingMore(false);
  };

  const renderHeader = () => (
    <View>
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={{ width: 28, height: 28, borderRadius: 14 }}
            resizeMode="contain"
          />
          <Text variant="display" style={{ fontSize: 26 }}>GIGSfy</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <IconButton
            icon={<InboxIcon />}
            variant="soft"
            size={40}
            badge={unreadMsg || null}
            onPress={() => navigation.navigate('Inbox')}
          />
          <IconButton
            icon={<Bell />}
            variant="soft"
            size={40}
            badge={unreadNotif || null}
            onPress={() => navigation.navigate('Notifications')}
          />
        </View>
      </View>

      {/* Filtros de feed */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: 8 }}
      >
        {FILTERS.map(f => (
          <Chip
            key={f.key}
            label={f.label}
            leadingIcon={<f.Icon />}
            selected={filter === f.key}
            onPress={() => onChangeFilter(f.key)}
          />
        ))}
      </ScrollView>
    </View>
  );

  if (loading) {
    return (
      <Screen>
        {renderHeader()}
        <View style={{ paddingHorizontal: spacing.lg }}>
          <FeedSkeleton count={3} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen translucentTop>
      <FlatList
        data={items}
        keyExtractor={(it) => it.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={[
          { paddingHorizontal: spacing.lg, paddingTop: insets.top, paddingBottom: 120 },
          items.length === 0 && { flexGrow: 1 },
        ]}
        renderItem={({ item }) => (
          <PostCard item={item} navigation={navigation} isVisible={isFocused && visibleIds.has(item.id)} />
        )}
        extraData={isFocused ? visibleIds : null}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewableItemsChanged}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} progressViewOffset={insets.top} />}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <EmptyState
              icon={<Sparkles />}
              title={
                filter === 'following' ? 'Aún no sigues a nadie'
                : filter === 'nearby' ? 'Nada cerca por ahora'
                : 'Tu feed está vacío'
              }
              description={
                filter === 'following'
                  ? 'Habla con alguien, marca favoritos o postula a eventos para verlo aquí.'
                  : filter === 'nearby'
                    ? 'Configura tu ubicación en el perfil para ver contenido cercano.'
                    : 'Sigue artistas o promotores para ver contenido aquí. Mientras, explora la pestaña Descubrir.'
              }
              actionLabel={filter === 'nearby' ? null : 'Ir a Descubrir'}
              onAction={() => navigation.navigate('DiscoverTab')}
            />
          </View>
        }
        ListFooterComponent={loadingMore ? (
          <View style={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
            <ActivityIndicator color={colors.brand} />
          </View>
        ) : null}
      />
    </Screen>
  );
};

export default FeedScreen;
