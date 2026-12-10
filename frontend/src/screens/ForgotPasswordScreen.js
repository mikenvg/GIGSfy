import React, { useState } from 'react';
import {
  View, Image, Alert, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity,
} from 'react-native';
import { Mail } from 'lucide-react-native';
import { Screen, Text, Input, Button } from '../components/ui';
import { useTheme } from '../theme';
import { authAPI } from '../services/api';

const ForgotPasswordScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !email.includes('@')) {
      return Alert.alert('Error', 'Por favor ingresa un email válido');
    }

    setSubmitting(true);
    try {
      await authAPI.forgotPassword(email.trim());
      setSent(true);
    } catch (e) {
      // El backend siempre responde éxito para no revelar si el email existe;
      // si llegamos aquí es un fallo de red o de servidor.
      Alert.alert('Error', 'No se ha podido procesar la solicitud. Inténtalo de nuevo.');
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
              ¿Olvidaste tu contraseña?
            </Text>
            <Text variant="body" tone="muted" style={{ textAlign: 'center', paddingHorizontal: spacing.md }}>
              {sent
                ? 'Si el email está registrado, recibirás un código de 6 dígitos para restablecer tu contraseña. Caduca en 60 minutos.'
                : 'Introduce tu email y te enviaremos un código de 6 dígitos para restablecer tu contraseña.'}
            </Text>
          </View>

          {!sent ? (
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

              <Button
                variant="primary"
                fullWidth
                loading={submitting}
                onPress={handleSubmit}
                style={{ marginTop: spacing.sm }}
              >
                Enviar código
              </Button>
            </View>
          ) : (
            <View style={{ gap: spacing.md, marginBottom: spacing['2xl'] }}>
              <Button
                variant="primary"
                fullWidth
                onPress={() => navigation.navigate('ResetPassword', { email: email.trim() })}
              >
                Ya tengo el código
              </Button>
              <TouchableOpacity onPress={() => setSent(false)} style={{ alignSelf: 'center', paddingVertical: spacing.sm }}>
                <Text variant="body" tone="brand">Reenviar a otro email</Text>
              </TouchableOpacity>
            </View>
          )}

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

export default ForgotPasswordScreen;
