import React, { useState } from 'react';
import {
  View, Image, Alert, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity,
} from 'react-native';
import { Mail, Lock, Hash, Eye, EyeOff } from 'lucide-react-native';
import { Screen, Text, Input, Button } from '../components/ui';
import { useTheme } from '../theme';
import { authAPI } from '../services/api';

const ResetPasswordScreen = ({ navigation, route }) => {
  const { colors, spacing } = useTheme();
  const [email, setEmail] = useState(route?.params?.email || '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleReset = async () => {
    if (!email.trim() || !email.includes('@')) return Alert.alert('Error', 'Introduce un email válido');
    if (code.trim().length !== 6) return Alert.alert('Error', 'El código tiene 6 dígitos');
    if (password.length < 8) return Alert.alert('Error', 'La contraseña debe tener al menos 8 caracteres');
    if (password !== confirm) return Alert.alert('Error', 'Las contraseñas no coinciden');

    setSubmitting(true);
    try {
      const res = await authAPI.resetPassword(email.trim(), code.trim(), password, confirm);
      if (res?.data?.success === false) {
        Alert.alert('Error', res.data.message || 'No se ha podido restablecer la contraseña');
        return;
      }
      Alert.alert(
        'Contraseña actualizada',
        'Ya puedes iniciar sesión con tu nueva contraseña.',
        [{ text: 'Iniciar sesión', onPress: () => navigation.navigate('Login') }]
      );
    } catch (e) {
      const msg = e?.response?.data?.message || 'No se ha podido restablecer la contraseña';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scroll={false} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing.xl, paddingVertical: spacing['2xl'], justifyContent: 'center' }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ alignItems: 'center', marginBottom: spacing['3xl'] }}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={{ width: 88, height: 88, marginBottom: spacing.lg }}
              resizeMode="contain"
            />
            <Text variant="h2" style={{ textAlign: 'center', marginBottom: spacing.sm }}>
              Restablecer contraseña
            </Text>
            <Text variant="body" tone="muted" style={{ textAlign: 'center', paddingHorizontal: spacing.md }}>
              Introduce el código de 6 dígitos que te hemos enviado y tu nueva contraseña.
            </Text>
          </View>

          <View style={{ gap: spacing.md, marginBottom: spacing['2xl'] }}>
            <Input
              iconLeft={<Mail />}
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />

            <Input
              iconLeft={<Hash />}
              placeholder="Código de 6 dígitos"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
            />

            <Input
              iconLeft={<Lock />}
              iconRight={
                <TouchableOpacity onPress={() => setShowPassword(s => !s)} hitSlop={8}>
                  {showPassword ? <EyeOff size={18} color={colors.textMuted} /> : <Eye size={18} color={colors.textMuted} />}
                </TouchableOpacity>
              }
              placeholder="Nueva contraseña (mín. 8 caracteres)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />

            <Input
              iconLeft={<Lock />}
              placeholder="Repite la contraseña"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry={!showPassword}
            />

            <Button
              variant="primary"
              fullWidth
              loading={submitting}
              onPress={handleReset}
              style={{ marginTop: spacing.sm }}
            >
              Restablecer contraseña
            </Button>
          </View>

          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={{ alignSelf: 'center', paddingVertical: spacing.md }}>
            <Text variant="body" tone="muted">
              <Text variant="body" tone="brand" style={{ fontFamily: 'Inter_700Bold' }}>Volver a iniciar sesión</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
};

export default ResetPasswordScreen;
