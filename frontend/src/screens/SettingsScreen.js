import React from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Sun, Moon, Smartphone, LogOut, ChevronRight } from 'lucide-react-native';
import { Screen, Header, Text, Card } from '../components/ui';
import { useTheme } from '../theme';
import { useAuth } from '../context/AuthContext';

const SettingsScreen = ({ navigation }) => {
  const { colors, spacing, mode, setMode } = useTheme();
  const { logout } = useAuth();

  const ModeRow = ({ value, label, icon }) => {
    const active = mode === value;
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setMode(value)}
        style={{
          flexDirection: 'row', alignItems: 'center', gap: spacing.md,
          paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
          backgroundColor: active ? colors.brandSoft : 'transparent',
          borderRadius: 12,
        }}
      >
        {React.cloneElement(icon, { size: 20, color: active ? colors.brand : colors.text })}
        <Text variant="bodyMd" style={{ flex: 1 }} color={active ? colors.brand : colors.text}>{label}</Text>
        {active ? <Text variant="caption" tone="brand">Activo</Text> : null}
      </TouchableOpacity>
    );
  };

  return (
    <Screen>
      <Header title="Ajustes" showBack onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <View>
          <Text variant="overline" tone="muted" style={{ marginBottom: spacing.sm }}>Apariencia</Text>
          <Card padding="sm">
            <ModeRow value="light"  label="Claro"        icon={<Sun />} />
            <ModeRow value="dark"   label="Oscuro"       icon={<Moon />} />
            <ModeRow value="system" label="Como el sistema" icon={<Smartphone />} />
          </Card>
        </View>

        <View>
          <Text variant="overline" tone="muted" style={{ marginBottom: spacing.sm }}>Cuenta</Text>
          <Card padding="none">
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={logout}
              style={{
                flexDirection: 'row', alignItems: 'center',
                paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md,
              }}
            >
              <LogOut size={20} color={colors.danger} />
              <Text variant="bodyMd" tone="danger" style={{ flex: 1 }}>Cerrar sesión</Text>
              <ChevronRight size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </Card>
        </View>
      </ScrollView>
    </Screen>
  );
};

export default SettingsScreen;
