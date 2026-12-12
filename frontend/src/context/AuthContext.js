import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI, notificationsAPI } from '../services/api';

const NEEDS_ONBOARDING_KEY = '@gigsfy/needs_onboarding';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const savedUser = await AsyncStorage.getItem('user');
        const savedToken = await AsyncStorage.getItem('token');
        const needsOnboardingFlag = await AsyncStorage.getItem(NEEDS_ONBOARDING_KEY);
        if (savedUser && savedToken) {
          setUser(JSON.parse(savedUser));
          setToken(savedToken);
        }
        setNeedsOnboarding(needsOnboardingFlag === '1');
      } catch (e) {
        console.error('Error cargando sesión:', e);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);

      const response = await authAPI.login(email, password);

      if (response.success) {
        const { user: userData, token: userToken } = response.data;
        setUser(userData);
        setToken(userToken);
        setNeedsOnboarding(false);
        await AsyncStorage.setItem('token', userToken);
        await AsyncStorage.setItem('user', JSON.stringify(userData));
        await AsyncStorage.removeItem(NEEDS_ONBOARDING_KEY);
        return { success: true };
      }

      const msg = response.message || 'Credenciales incorrectas';
      setError(msg);
      return { success: false, message: msg };
    } catch (err) {
      const msg = err?.message || 'Error al iniciar sesión. Comprueba tu conexión.';
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await authAPI.register(userData);

      if (response.success) {
        const { user: newUser, token: newToken } = response.data;
        setUser(newUser);
        setToken(newToken);
        setNeedsOnboarding(true);
        await AsyncStorage.setItem('token', newToken);
        await AsyncStorage.setItem('user', JSON.stringify(newUser));
        await AsyncStorage.setItem(NEEDS_ONBOARDING_KEY, '1');
        return { success: true };
      }

      const msg = response.message || 'Error al registrar';
      setError(msg);
      return { success: false, message: msg };
    } catch (err) {
      const msg = err?.message || 'Error al registrar. Comprueba tu conexión.';
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  const updateUser = async (userData) => {
    try {
      const response = await authAPI.updateProfile(userData);
      if (response.success) {
        const updatedUser = response.data;
        setUser(updatedUser);
        await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
        return { success: true };
      }
      return { success: false, message: response.message || 'Error al guardar' };
    } catch (err) {
      return { success: false, message: err?.message || 'Error al guardar el perfil.' };
    }
  };

  const updateProfileImage = async (type, imageAsset, remove = false) => {
    try {
      const response = await authAPI.uploadProfileImage(type, imageAsset, remove);
      if (response.success) {
        const updatedUser = response.data;
        setUser(updatedUser);
        await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
        return { success: true, data: updatedUser };
      }
      return { success: false, message: response.message || 'Error al subir la imagen' };
    } catch (err) {
      const msg = err?.errors?.image?.[0] || err?.message || 'No se pudo subir la imagen.';
      return { success: false, message: msg };
    }
  };

  const logout = async () => {
    // Desregistrar token push para no recibir notificaciones tras logout
    try {
      await notificationsAPI.unregisterToken();
    } catch (e) {
      // Ignorar
    }
    try {
      await authAPI.logout();
    } catch (e) {
      // Ignorar error de red en logout
    } finally {
      setUser(null);
      setToken(null);
      setError(null);
      setNeedsOnboarding(false);
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem(NEEDS_ONBOARDING_KEY);
    }
  };

  const value = {
    user,
    token,
    loading,
    error,
    login,
    register,
    logout,
    updateUser,
    updateProfileImage,
    isAuthenticated: !!token,
    needsOnboarding,
    setNeedsOnboarding,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
