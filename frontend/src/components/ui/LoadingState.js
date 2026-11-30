import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useTheme } from '../../theme';
import Text from './Text';

/**
 * Estado de carga centrado y coherente con el sistema de diseño.
 */
const LoadingState = ({ label = 'Cargando…' }) => {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing['3xl'] }}>
      <ActivityIndicator size="large" color={colors.brand} />
      {label ? (
        <Text variant="body" tone="muted" style={{ marginTop: spacing.md }}>{label}</Text>
      ) : null}
    </View>
  );
};

export default LoadingState;
