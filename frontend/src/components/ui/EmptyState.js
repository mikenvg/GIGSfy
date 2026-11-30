import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import Text from './Text';
import Button from './Button';

const EmptyState = ({ icon, title, description, actionLabel, onAction }) => {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: spacing['3xl'], paddingHorizontal: spacing.xl }}>
      {icon ? (
        <View
          style={{
            width: 64, height: 64, borderRadius: 32,
            alignItems: 'center', justifyContent: 'center',
            backgroundColor: colors.brandSoft,
            marginBottom: spacing.lg,
          }}
        >
          {React.cloneElement(icon, { size: 28, color: colors.brand })}
        </View>
      ) : null}
      <Text variant="h3" style={{ textAlign: 'center', marginBottom: 6 }}>{title}</Text>
      {description ? (
        <Text variant="body" tone="muted" style={{ textAlign: 'center', marginBottom: spacing.lg }}>
          {description}
        </Text>
      ) : null}
      {actionLabel ? (
        <Button variant="primary" onPress={onAction} style={{ alignSelf: 'center' }}>{actionLabel}</Button>
      ) : null}
    </View>
  );
};

export default EmptyState;
