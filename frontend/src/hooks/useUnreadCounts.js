import { useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { chatAPI, notificationsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

/**
 * Hook que mantiene los contadores de no leídos (mensajes y notificaciones)
 * actualizados mediante polling. Se pausa automáticamente cuando la app
 * pasa a segundo plano y se refresca al volver a primer plano.
 *
 * @param {number} intervalMs intervalo de polling (default 15s)
 * @returns {{ messages: number, notifications: number }}
 */
export const useUnreadCounts = (intervalMs = 15000) => {
  const { isAuthenticated } = useAuth();
  const [counts, setCounts] = useState({ messages: 0, notifications: 0 });
  const intervalRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);

  const fetchCounts = async () => {
    if (!isAuthenticated) return;
    try {
      const [chatRes, notifRes] = await Promise.all([
        chatAPI.getUnreadCount().catch(() => null),
        notificationsAPI.getUnreadCount().catch(() => null),
      ]);
      setCounts({
        messages: chatRes?.success ? (chatRes.data?.unread_count || 0) : 0,
        notifications: notifRes?.success ? (notifRes.data?.unread_count || 0) : 0,
      });
    } catch {
      // silencioso
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setCounts({ messages: 0, notifications: 0 });
      return;
    }

    // Primer fetch inmediato
    fetchCounts();

    // Polling
    intervalRef.current = setInterval(fetchCounts, intervalMs);

    // Refrescar al volver a foreground
    const sub = AppState.addEventListener('change', (next) => {
      if (appStateRef.current.match(/inactive|background/) && next === 'active') {
        fetchCounts();
      }
      appStateRef.current = next;
    });

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      sub.remove();
    };
  }, [isAuthenticated, intervalMs]);

  return counts;
};
