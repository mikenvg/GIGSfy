import React, { useCallback, useRef, useState } from 'react';
import { FlatList, View, RefreshControl, ActivityIndicator } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { Bookmark } from 'lucide-react-native';
import { Screen, Header, EmptyState } from '../components/ui';
import { useTheme } from '../theme';
import PostCard from '../components/feed/PostCard';
import { postsAPI } from '../services/api';

const SavedPostsScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const isFocused = useIsFocused();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [visibleIds, setVisibleIds] = useState(() => new Set());
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    setVisibleIds(new Set(viewableItems.map(v => v.item?.id)));
  }).current;

  const load = async () => {
    try {
      const res = await postsAPI.getSaved();
      if (res?.success) setItems(res.data || []);
    } catch {}
  };

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => { await load(); if (alive) setLoading(false); })();
    return () => { alive = false; };
  }, []));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const removeItem = (id) => setItems(prev => prev.filter(x => x.id !== id));

  return (
    <Screen>
      <Header
        title="Guardados"
        subtitle={loading ? null : `${items.length} ${items.length === 1 ? 'publicación' : 'publicaciones'}`}
        showBack
      />
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          contentContainerStyle={[
            { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl },
            items.length === 0 && { flexGrow: 1, justifyContent: 'center' },
          ]}
          renderItem={({ item }) => (
            <PostCard
              item={item}
              navigation={navigation}
              isVisible={isFocused && visibleIds.has(item.id)}
              onSavedChange={(saved) => { if (!saved) removeItem(item.id); }}
            />
          )}
          extraData={isFocused ? visibleIds : null}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
          ListEmptyComponent={
            <EmptyState
              icon={<Bookmark />}
              title="No tienes publicaciones guardadas"
              description="Pulsa el marcador de cualquier publicación del feed para guardarla aquí."
            />
          }
        />
      )}
    </Screen>
  );
};

export default SavedPostsScreen;
