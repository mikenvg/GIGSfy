import React from 'react';
import { View } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { useTheme } from '../../theme';
import Text from './Text';
import Button from './Button';

/**
 * Estado de error con acción de reintento, coherente con el sistema de diseño.
 */
const ErrorState = ({
  title = 'No se pudo cargar',
  description = 'Ha ocurrido un problema. Comprueba tu conexión e inténtalo de nuevo.',
  onRetry,
  retryLabel = 'Reintentar',
}) => {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: spacing['3xl'], paddingHorizontal: spacing.xl, flex: 1 }}>
      <View
        style={{
          width: 64, height: 64, borderRadius: 32,
          alignItems: 'center', justifyContent: 'center',
          backgroundColor: colors.dangerSoft,
          marginBottom: spacing.lg,
        }}
      >
        <AlertTriangle size={28} color={colors.danger} />
      </View>
      <Text variant="h3" style={{ textAlign: 'center', marginBottom: 6 }}>{title}</Text>
      {description ? (
        <Text variant="body" tone="muted" style={{ textAlign: 'center', marginBottom: spacing.lg }}>
          {description}
        </Text>
      ) : null}
      {onRetry ? (
        <Button variant="primary" onPress={onRetry} style={{ alignSelf: 'center' }}>{retryLabel}</Button>
      ) : null}
    </View>
  );
};

export default ErrorState;
