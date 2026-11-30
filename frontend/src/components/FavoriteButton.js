import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useFavorites } from '../context/FavoritesContext';

/**
 * Botón corazón que togglea el favorito.
 *
 * Props:
 *   - type: 'artist' | 'event'
 *   - id: int
 *   - size: number (default 22)
 *   - style: estilo contenedor adicional
 *   - stopPropagation: si true, hace e.stopPropagation() para evitar disparar onPress del padre (cards)
 */
const FavoriteButton = ({ type, id, size = 22, style, stopPropagation = true }) => {
  const { isFavorited, toggle } = useFavorites();
  const active = isFavorited(type, id);

  const handlePress = (e) => {
    if (stopPropagation && e?.stopPropagation) e.stopPropagation();
    toggle(type, id);
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.7}
      style={[styles.btn, active && styles.btnActive, style]}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Text style={[styles.icon, { fontSize: size, color: active ? '#ef4444' : '#cbd5e1' }]}>
        {active ? '♥' : '♡'}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  btnActive: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  icon: { fontWeight: '900', lineHeight: 24 },
});

export default FavoriteButton;
