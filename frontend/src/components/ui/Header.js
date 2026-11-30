import React, { useContext } from 'react';
import { View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { useTheme } from '../../theme';
import Text from './Text';
import IconButton from './IconButton';

/**
 * Header — cabecera estándar de pantallas internas.
 *  - title (string|node) centrado
 *  - left/right: nodo libre, o booleano `showBack` para back automático
 *  - subtitle: opcional debajo del título
 */
const Header = ({
  title,
  subtitle,
  left,
  right,
  showBack = false,
  onBack,
  style,
}) => {
  const { colors, spacing } = useTheme();
  const navigation = useContext(NavigationContext);
  const handleBack = onBack || (() => { if (navigation?.canGoBack()) navigation.goBack(); });
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          minHeight: 56,
          backgroundColor: colors.bg,
        },
        style,
      ]}
    >
      <View style={{ width: 80, alignItems: 'flex-start' }}>
        {showBack ? (
          <IconButton
            icon={<ChevronLeft />}
            variant="soft"
            size={36}
            onPress={handleBack}
          />
        ) : (left || null)}
      </View>
      <View style={{ flex: 1, alignItems: 'center' }}>
        {typeof title === 'string'
          ? <Text variant="h3" numberOfLines={1}>{title}</Text>
          : title}
        {subtitle ? (
          <Text variant="caption" tone="muted" numberOfLines={1}>{subtitle}</Text>
        ) : null}
      </View>
      <View style={{ width: 80, alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}>
        {right || null}
      </View>
    </View>
  );
};

export default Header;
