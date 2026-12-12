import React, { useState } from 'react';
import {
  View, Image, Alert, KeyboardAvoidingView, Platform, ScrollView,
  TouchableOpacity, Modal, FlatList,
} from 'react-native';
import {
  Mail, Lock, Eye, EyeOff, User, MapPin, Phone, ChevronDown,
  Check, Mic2, Building2,
} from 'lucide-react-native';
import { Screen, Text, Input, Button, Card } from '../components/ui';
import { useTheme } from '../theme';
import { useAuth } from '../context/AuthContext';

const PHONE_PREFIXES = [
  { code: 'ES', flag: '🇪🇸', prefix: '+34',  name: 'España' },
  { code: 'MX', flag: '🇲🇽', prefix: '+52',  name: 'México' },
  { code: 'AR', flag: '🇦🇷', prefix: '+54',  name: 'Argentina' },
  { code: 'CO', flag: '🇨🇴', prefix: '+57',  name: 'Colombia' },
  { code: 'CL', flag: '🇨🇱', prefix: '+56',  name: 'Chile' },
  { code: 'PE', flag: '🇵🇪', prefix: '+51',  name: 'Perú' },
  { code: 'VE', flag: '🇻🇪', prefix: '+58',  name: 'Venezuela' },
  { code: 'EC', flag: '🇪🇨', prefix: '+593', name: 'Ecuador' },
  { code: 'UY', flag: '🇺🇾', prefix: '+598', name: 'Uruguay' },
  { code: 'PY', flag: '🇵🇾', prefix: '+595', name: 'Paraguay' },
  { code: 'BO', flag: '🇧🇴', prefix: '+591', name: 'Bolivia' },
  { code: 'US', flag: '🇺🇸', prefix: '+1',   name: 'EE.UU.' },
  { code: 'GB', flag: '🇬🇧', prefix: '+44',  name: 'Reino Unido' },
  { code: 'FR', flag: '🇫🇷', prefix: '+33',  name: 'Francia' },
  { code: 'DE', flag: '🇩🇪', prefix: '+49',  name: 'Alemania' },
  { code: 'IT', flag: '🇮🇹', prefix: '+39',  name: 'Italia' },
  { code: 'PT', flag: '🇵🇹', prefix: '+351', name: 'Portugal' },
];

const RegisterScreen = ({ navigation }) => {
  const { colors, spacing, radii } = useTheme();
  const { register, loading, error } = useAuth();

  const [formData, setFormData] = useState({
    name: '', email: '', password: '', password_confirmation: '',
    role: 'artista', phone: '', location: '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);
  const [prefix, setPrefix] = useState(PHONE_PREFIXES[0]);
  const [prefixModal, setPrefixModal] = useState(false);

  const update = (k, v) => setFormData(p => ({ ...p, [k]: v }));

  const handleRegister = async () => {
    if (!formData.name || !formData.email || !formData.password || !formData.password_confirmation) {
      return Alert.alert('Error', 'Por favor completa todos los campos obligatorios');
    }
    if (!formData.email.trim() || formData.email.length < 3) {
      return Alert.alert('Error', 'Por favor ingresa un email válido');
    }
    if (formData.password.length < 6) {
      return Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres');
    }
    if (formData.password !== formData.password_confirmation) {
      return Alert.alert('Error', 'Las contraseñas no coinciden');
    }

    const result = await register({
      ...formData,
      email: formData.email.trim(),
      phone: formData.phone ? `${prefix.prefix} ${formData.phone}` : '',
    });

    if (result?.success) {
      // Flag set in AuthContext.register()
    } else Alert.alert('Error de registro', result?.message || 'Error al registrar. Inténtalo de nuevo.');
  };

  const RoleButton = ({ value, Icon, label }) => {
    const active = formData.role === value;
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => update('role', value)}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingVertical: 12,
          borderRadius: radii.md,
          borderWidth: 1.5,
          borderColor: active ? colors.brand : colors.border,
          backgroundColor: active ? colors.brand : colors.surface,
        }}
      >
        <Icon size={16} color={active ? '#fff' : colors.textMuted} />
        <Text style={{
          fontFamily: 'Inter_700Bold',
          fontSize: 14,
          color: active ? '#fff' : colors.text,
        }}>{label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['3xl'] }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={{ width: 80, height: 80, marginBottom: spacing.lg }}
              resizeMode="contain"
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ fontFamily: 'Inter_800ExtraBold', fontSize: 26, lineHeight: 34, color: colors.brand, marginBottom: 6, textAlign: 'center' }}
            >
              Crear cuenta
            </Text>
            <Text variant="small" tone="muted" style={{ textAlign: 'center' }}>
              Únete a la comunidad de GIGSfy.
            </Text>
          </View>

          {/* Formulario */}
          <View style={{ gap: spacing.md }}>
            <Input
              iconLeft={<User />}
              placeholder="Nombre completo *"
              value={formData.name}
              onChangeText={v => update('name', v)}
              autoCapitalize="words"
            />
            <Input
              iconLeft={<Mail />}
              placeholder="Email *"
              value={formData.email}
              onChangeText={v => update('email', v)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            <Input
              iconLeft={<Lock />}
              iconRight={
                <TouchableOpacity onPress={() => setShowPwd(s => !s)} hitSlop={8}>
                  {showPwd ? <EyeOff size={18} color={colors.textMuted} /> : <Eye size={18} color={colors.textMuted} />}
                </TouchableOpacity>
              }
              placeholder="Contraseña *"
              value={formData.password}
              onChangeText={v => update('password', v)}
              secureTextEntry={!showPwd}
              autoComplete="password-new"
            />
            <Input
              iconLeft={<Lock />}
              iconRight={
                <TouchableOpacity onPress={() => setShowPwd2(s => !s)} hitSlop={8}>
                  {showPwd2 ? <EyeOff size={18} color={colors.textMuted} /> : <Eye size={18} color={colors.textMuted} />}
                </TouchableOpacity>
              }
              placeholder="Confirmar contraseña *"
              value={formData.password_confirmation}
              onChangeText={v => update('password_confirmation', v)}
              secureTextEntry={!showPwd2}
            />

            {/* Rol */}
            <View style={{ marginTop: spacing.sm }}>
              <Text variant="small" tone="muted" style={{ marginBottom: 8 }}>Tipo de cuenta</Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <RoleButton value="artista" Icon={Mic2} label="Artista" />
                <RoleButton value="promotor" Icon={Building2} label="Promotor" />
              </View>
            </View>

            {/* Teléfono con prefijo */}
            <View style={{ marginTop: spacing.sm }}>
              <Text variant="small" tone="muted" style={{ marginBottom: 8 }}>Teléfono (opcional)</Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setPrefixModal(true)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: spacing.md,
                    backgroundColor: colors.surfaceAlt,
                    borderRadius: radii.md,
                    minHeight: 46,
                  }}
                >
                  <Text style={{ fontSize: 18 }}>{prefix.flag}</Text>
                  <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: colors.text }}>{prefix.prefix}</Text>
                  <ChevronDown size={14} color={colors.textMuted} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Input
                    iconLeft={<Phone />}
                    placeholder="600 000 000"
                    value={formData.phone}
                    onChangeText={v => update('phone', v)}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>
            </View>

            <Input
              iconLeft={<MapPin />}
              placeholder="Ubicación (opcional)"
              value={formData.location}
              onChangeText={v => update('location', v)}
            />

            {error ? (
              <Text variant="small" tone="danger" style={{ textAlign: 'center' }}>{error}</Text>
            ) : null}

            <Button
              variant="primary"
              fullWidth
              loading={loading}
              onPress={handleRegister}
              style={{ marginTop: spacing.sm }}
            >
              Crear cuenta
            </Button>

            <TouchableOpacity onPress={() => navigation.navigate('Login')} style={{ alignSelf: 'center', paddingVertical: spacing.sm }}>
              <Text variant="small" tone="muted">
                ¿Ya tienes cuenta? <Text variant="small" tone="brand" style={{ fontFamily: 'Inter_700Bold' }}>Inicia sesión</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal selección de país */}
      <Modal visible={prefixModal} transparent animationType="fade" onRequestClose={() => setPrefixModal(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: spacing.xl }}
          activeOpacity={1}
          onPress={() => setPrefixModal(false)}
        >
          <Card variant="elevated" padding="none" style={{ maxHeight: '70%' }}>
            <View style={{ padding: spacing.lg, borderBottomWidth: 0.5, borderBottomColor: colors.divider }}>
              <Text variant="h3" style={{ textAlign: 'center' }}>Selecciona tu país</Text>
            </View>
            <FlatList
              data={PHONE_PREFIXES}
              keyExtractor={i => i.code}
              renderItem={({ item }) => {
                const active = prefix.code === item.code;
                return (
                  <TouchableOpacity
                    onPress={() => { setPrefix(item); setPrefixModal(false); }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.md,
                      paddingHorizontal: spacing.lg,
                      paddingVertical: spacing.md,
                      backgroundColor: active ? colors.brandSoft : 'transparent',
                    }}
                  >
                    <Text style={{ fontSize: 22 }}>{item.flag}</Text>
                    <Text variant="body" style={{ flex: 1 }}>{item.name}</Text>
                    <Text variant="small" tone="muted" style={{ fontFamily: 'Inter_700Bold' }}>{item.prefix}</Text>
                    {active ? <Check size={16} color={colors.brand} /> : null}
                  </TouchableOpacity>
                );
              }}
            />
          </Card>
        </TouchableOpacity>
      </Modal>
    </Screen>
  );
};

export default RegisterScreen;
