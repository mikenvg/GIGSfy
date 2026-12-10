import React, { useState } from 'react';
import {
  View, Image, Alert, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity,
} from 'react-native';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react-native';
import { Screen, Text, Input, Button } from '../components/ui';
import { useTheme } from '../theme';
import { useAuth } from '../context/AuthContext';

const LoginScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const { login, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) return Alert.alert('Error', 'Por favor completa todos los campos');
    if (!email.trim() || email.length < 3) return Alert.alert('Error', 'Por favor ingresa un email válido');
    if (password.length < 6) return Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres');

    setSubmitting(true);
    const result = await login(email.trim(), password);
    setSubmitting(false);
    if (!result?.success) Alert.alert('Error', result?.message || 'Credenciales incorrectas. Inténtalo de nuevo.');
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
          {/* Logo y título */}
          <View style={{ alignItems: 'center', marginBottom: spacing['3xl'] }}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={{ width: 88, height: 88, marginBottom: spacing.lg }}
              resizeMode="contain"
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ fontFamily: 'Inter_800ExtraBold', fontSize: 32, lineHeight: 40, color: colors.brand, marginBottom: 6, textAlign: 'center' }}
            >
              GIGSfy
            </Text>
            <Text variant="body" tone="muted" style={{ textAlign: 'center', paddingHorizontal: spacing.md }}>
              La app que conecta promotores y artistas como nunca antes se había hecho.
            </Text>
          </View>

          {/* Formulario */}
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
              iconLeft={<Lock />}
              iconRight={
                <TouchableOpacity onPress={() => setShowPassword(s => !s)} hitSlop={8}>
                  {showPassword ? <EyeOff size={18} color={colors.textMuted} /> : <Eye size={18} color={colors.textMuted} />}
                </TouchableOpacity>
              }
              placeholder="Contraseña"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoComplete="password"
            />

            {error ? (
              <Text variant="small" tone="danger" style={{ textAlign: 'center' }}>{error}</Text>
            ) : null}

            <Button
              variant="primary"
              fullWidth
              loading={submitting}
              onPress={handleLogin}
              style={{ marginTop: spacing.sm }}
            >
              Iniciar sesión
            </Button>

            <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} style={{ alignSelf: 'center', paddingVertical: spacing.xs }}>
              <Text variant="small" tone="brand">¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>
          </View>

          {/* Link a registro */}
          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={{ alignSelf: 'center', paddingVertical: spacing.md }}>
            <Text variant="body" tone="muted">
              ¿No tienes cuenta? <Text variant="body" tone="brand" style={{ fontFamily: 'Inter_700Bold' }}>Regístrate</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
};

export default LoginScreen;
