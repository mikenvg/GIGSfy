import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { favoritesAPI } from '../services/api';
import { useAuth } from './AuthContext';

const FavoritesContext = createContext(null);

export const useFavorites = () => {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites debe usarse dentro de FavoritesProvider');
  return ctx;
};

export const FavoritesProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [artistIds, setArtistIds] = useState(() => new Set());
  const [eventIds, setEventIds] = useState(() => new Set());
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setArtistIds(new Set());
      setEventIds(new Set());
      return;
    }
    setLoading(true);
    try {
      const res = await favoritesAPI.getIds();
      if (res.success) {
        setArtistIds(new Set((res.data?.artists || []).map(Number)));
        setEventIds(new Set((res.data?.events || []).map(Number)));
      }
    } catch {
      // silencioso
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => { refresh(); }, [refresh]);

  const isFavorited = useCallback((type, id) => {
    const n = Number(id);
    if (type === 'artist') return artistIds.has(n);
    if (type === 'event')  return eventIds.has(n);
    return false;
  }, [artistIds, eventIds]);

  const toggle = useCallback(async (type, id) => {
    const n = Number(id);
    // Optimistic update
    const was = isFavorited(type, id);
    if (type === 'artist') {
      setArtistIds(prev => {
        const next = new Set(prev);
        was ? next.delete(n) : next.add(n);
        return next;
      });
    } else if (type === 'event') {
      setEventIds(prev => {
        const next = new Set(prev);
        was ? next.delete(n) : next.add(n);
        return next;
      });
    }

    try {
      const res = await favoritesAPI.toggle(type, id);
      if (!res.success) throw new Error(res.message);
      return res.data?.favorited;
    } catch (e) {
      // Revert
      if (type === 'artist') {
        setArtistIds(prev => {
          const next = new Set(prev);
          was ? next.add(n) : next.delete(n);
          return next;
        });
      } else if (type === 'event') {
        setEventIds(prev => {
          const next = new Set(prev);
          was ? next.add(n) : next.delete(n);
          return next;
        });
      }
      return was;
    }
  }, [isFavorited]);

  const value = {
    isFavorited,
    toggle,
    refresh,
    loading,
    artistCount: artistIds.size,
    eventCount: eventIds.size,
    totalCount: artistIds.size + eventIds.size,
  };

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
};
