import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';
import Text from './Text';

/**
 * Badge — chip pequeño de estado.
 *  tone: 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info'
 *  size: 'sm' | 'md'
 */
const Badge = ({ children, tone = 'neutral', size = 'sm', style, dot = false }) => {
  const { colors, radii } = useTheme();
  const map = {
    neutral: { bg: colors.surfaceAlt,  fg: colors.text },
    brand:   { bg: colors.brandSoft,   fg: colors.brandSoftFg },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger:  { bg: colors.dangerSoft,  fg: colors.danger },
    info:    { bg: colors.infoSoft,    fg: colors.info },
  };
  const { bg, fg } = map[tone] || map.neutral;
  const px = size === 'md' ? 10 : 8;
  const py = size === 'md' ? 4 : 3;
  return (
    <View
      style={[
        {
          backgroundColor: bg,
          borderRadius: radii.full,
          paddingHorizontal: px,
          paddingVertical: py,
          alignSelf: 'flex-start',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        },
        style,
      ]}
    >
      {dot ? (
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />
      ) : null}
      <Text variant="caption" color={fg} style={{ fontFamily: 'Inter_700Bold' }}>
        {children}
      </Text>
    </View>
  );
};

export default Badge;
