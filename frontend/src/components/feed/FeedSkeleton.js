import React from 'react';
import { View } from 'react-native';
import { Skeleton } from '../ui';
import { useTheme } from '../../theme';

const FeedSkeletonCard = () => {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 16, marginBottom: 16, borderWidth: 0.5, borderColor: colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <Skeleton width={42} height={42} radius={21} />
        <View style={{ marginLeft: 10, flex: 1 }}>
          <Skeleton width="50%" height={12} style={{ marginBottom: 6 }} />
          <Skeleton width="30%" height={10} />
        </View>
      </View>
      <Skeleton width="100%" height={220} radius={12} style={{ marginBottom: 12 }} />
      <Skeleton width="80%" height={14} style={{ marginBottom: 8 }} />
      <Skeleton width="60%" height={12} />
    </View>
  );
};

const FeedSkeleton = ({ count = 3 }) => (
  <>
    {Array.from({ length: count }).map((_, i) => <FeedSkeletonCard key={i} />)}
  </>
);

export default FeedSkeleton;
