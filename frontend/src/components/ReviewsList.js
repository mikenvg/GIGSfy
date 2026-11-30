import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { reviewsAPI } from '../services/api';

const formatDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
};

const renderStars = (rating, size = 14) => {
  const r = Math.round(rating);
  return (
    <View style={{ flexDirection: 'row', gap: 1 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <Text key={n} style={{ fontSize: size, color: n <= r ? '#fbbf24' : '#cbd5e1', fontWeight: '900' }}>
          {n <= r ? '★' : '☆'}
        </Text>
      ))}
    </View>
  );
};

/**
 * Renderiza el resumen de rating (avg + count) y la lista de reviews
 * recibidas por un usuario.
 *
 * Props:
 *   - userId: int
 *   - maxItems: int (opcional, por defecto sin límite)
 */
const ReviewsList = ({ userId, maxItems }) => {
  const [data, setData] = useState({ rating_avg: 0, rating_count: 0, reviews: [] });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await reviewsAPI.getForUser(userId);
      if (res.success) setData(res.data);
    } catch {
      // silencioso
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <View style={{ padding: 16, alignItems: 'center' }}>
        <ActivityIndicator color="#285A48" />
      </View>
    );
  }

  const items = maxItems ? data.reviews.slice(0, maxItems) : data.reviews;

  return (
    <View>
      {/* Resumen */}
      <View style={styles.summary}>
        <View style={styles.summaryLeft}>
          <Text style={styles.summaryAvg}>
            {data.rating_count > 0 ? data.rating_avg.toFixed(1) : '—'}
          </Text>
          {renderStars(data.rating_avg || 0, 18)}
          <Text style={styles.summaryCount}>
            {data.rating_count} {data.rating_count === 1 ? 'valoración' : 'valoraciones'}
          </Text>
        </View>
      </View>

      {data.reviews.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🌟</Text>
          <Text style={styles.emptyText}>Aún sin valoraciones</Text>
          <Text style={styles.emptySub}>Cuando complete eventos, las valoraciones aparecerán aquí</Text>
        </View>
      ) : (
        items.map(rev => (
          <View key={rev.id} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <View style={styles.reviewAvatar}>
                <Text style={styles.reviewAvatarText}>{getInitials(rev.reviewer?.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewerName} numberOfLines={1}>{rev.reviewer?.name || 'Usuario'}</Text>
                <View style={styles.reviewMetaRow}>
                  {renderStars(rev.rating, 12)}
                  <Text style={styles.reviewDate}>· {formatDate(rev.created_at)}</Text>
                </View>
              </View>
            </View>
            {rev.event?.name ? (
              <Text style={styles.reviewEvent} numberOfLines={1}>📍 {rev.event.name}</Text>
            ) : null}
            {rev.comment ? (
              <Text style={styles.reviewComment}>{rev.comment}</Text>
            ) : null}
          </View>
        ))
      )}

      {maxItems && data.reviews.length > maxItems && (
        <Text style={styles.moreHint}>+ {data.reviews.length - maxItems} valoraciones más</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  summary: {
    backgroundColor: '#fff7ed',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  summaryLeft: { alignItems: 'center', gap: 4 },
  summaryAvg: { fontSize: 36, fontWeight: '900', color: '#0f172a', lineHeight: 40 },
  summaryCount: { fontSize: 12, color: '#92400e', marginTop: 4, fontWeight: '600' },

  empty: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyIcon: { fontSize: 36, marginBottom: 6 },
  emptyText: { fontSize: 14, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
  emptySub: { fontSize: 12, color: '#94a3b8', textAlign: 'center', paddingHorizontal: 12 },

  reviewCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  reviewHeader: { flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 6 },
  reviewAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#cdeadb',
    alignItems: 'center', justifyContent: 'center',
  },
  reviewAvatarText: { color: '#285A48', fontWeight: '800', fontSize: 13 },
  reviewerName: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  reviewMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  reviewDate: { fontSize: 11, color: '#94a3b8' },
  reviewEvent: { fontSize: 11, color: '#285A48', fontWeight: '600', marginBottom: 4 },
  reviewComment: { fontSize: 13, color: '#475569', lineHeight: 18 },

  moreHint: { fontSize: 12, color: '#94a3b8', textAlign: 'center', paddingVertical: 8, fontWeight: '600' },
});

export default ReviewsList;
