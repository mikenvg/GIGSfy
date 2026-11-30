import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

/**
 * Fila de acción del perfil (icono + título + subtítulo + badge/chevron).
 * Presentacional: recibe los tokens del theme por props.
 */
const ActionRow = ({ icon, title, subtitle, badge, onPress, tone = 'neutral', themeColors, themeSpacing }) => {
  const toneMap = {
    neutral: { bg: themeColors.surface,    iconBg: themeColors.surfaceAlt,  iconFg: themeColors.text,   border: themeColors.border },
    brand:   { bg: themeColors.surface,    iconBg: themeColors.brandSoft,   iconFg: themeColors.brand,  border: themeColors.border },
    danger:  { bg: themeColors.dangerSoft, iconBg: themeColors.dangerSoft,  iconFg: themeColors.danger, border: themeColors.dangerSoft },
    warning: { bg: themeColors.surface,    iconBg: themeColors.warningSoft, iconFg: themeColors.warning,border: themeColors.border },
  };
  const t = toneMap[tone] || toneMap.neutral;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: themeSpacing.md,
        backgroundColor: t.bg,
        borderRadius: 14,
        paddingHorizontal: themeSpacing.lg, paddingVertical: themeSpacing.md,
        marginBottom: themeSpacing.sm,
        borderWidth: 1, borderColor: t.border,
      }}
    >
      <View style={{
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: t.iconBg, alignItems: 'center', justifyContent: 'center',
      }}>
        {React.cloneElement(icon, { size: 20, color: t.iconFg })}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 15, color: tone === 'danger' ? themeColors.danger : themeColors.text }}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: themeColors.textMuted, marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {badge != null && badge !== 0 ? (
        <View style={{
          minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 12,
          backgroundColor: t.iconFg, alignItems: 'center', justifyContent: 'center',
        }}>
          <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 11 }}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : (
        <ChevronRight size={18} color={themeColors.textMuted} />
      )}
    </TouchableOpacity>
  );
};

export default ActionRow;
