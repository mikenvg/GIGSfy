import React, { useState, useCallback } from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { notificationsAPI } from '../services/api';

/**
 * Campanita reutilizable con badge de no leídas.
 * Hace polling cada 12s mientras la pantalla esté visible.
 *
 * Props:
 *   - tone: 'light' (sobre fondo morado) | 'dark' (sobre fondo blanco)
 *   - style: estilo extra
 */
const NotificationBell = ({ tone = 'light', style }) => {
  const [unread, setUnread] = useState(0);
  const navigation = useNavigation();

  const refresh = async () => {
    try {
      const res = await notificationsAPI.getUnreadCount();
      if (res.success) setUnread(res.data?.unread_count || 0);
    } catch {}
  };

  useFocusEffect(
    useCallback(() => {
      refresh();
      const interval = setInterval(refresh, 12000);
      return () => clearInterval(interval);
    }, [])
  );

  const handlePress = () => {
    navigation.navigate('Notifications');
  };

  const isLight = tone === 'light';

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={[styles.btn, isLight ? styles.btnLight : styles.btnDark, style]}
      activeOpacity={0.7}
    >
      <Text style={[styles.icon, { color: isLight ? '#fff' : '#0f172a' }]}>🔔</Text>
      {unread > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unread > 99 ? '99+' : unread}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnLight: { backgroundColor: 'rgba(255,255,255,0.2)' },
  btnDark: { backgroundColor: '#f1f5f9' },
  icon: { fontSize: 18 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#285A48',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
});

export default NotificationBell;
