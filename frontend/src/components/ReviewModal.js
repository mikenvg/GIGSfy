import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { reviewsAPI } from '../services/api';

const RATING_LABELS = {
  1: 'Muy mala',
  2: 'Mala',
  3: 'Regular',
  4: 'Buena',
  5: 'Excelente',
};

const StarRow = ({ value, onChange, size = 42 }) => (
  <View style={styles.starsRow}>
    {[1, 2, 3, 4, 5].map(n => (
      <TouchableOpacity
        key={n}
        onPress={() => onChange(n)}
        activeOpacity={0.7}
        style={styles.starBtn}
      >
        <Text style={[styles.star, { fontSize: size, color: n <= value ? '#fbbf24' : '#cbd5e1' }]}>
          {n <= value ? '★' : '☆'}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
);

/**
 * Modal de valoración (estrellas + comentario).
 *
 * Props:
 *   - visible: bool
 *   - onClose: () => void
 *   - onSuccess: (review) => void   // opcional, tras enviar OK
 *   - event: { id, name, date }
 *   - targetUser: { id, name, role }
 */
const ReviewModal = ({ visible, onClose, onSuccess, event, targetUser }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setRating(0);
      setComment('');
      setSubmitting(false);
    }
  }, [visible]);

  const handleSubmit = async () => {
    if (rating < 1 || rating > 5) {
      Alert.alert('Valoración', 'Selecciona una puntuación de 1 a 5 estrellas.');
      return;
    }
    if (!event?.id || !targetUser?.id) {
      Alert.alert('Error', 'Datos incompletos para enviar la valoración.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await reviewsAPI.create({
        event_id: event.id,
        target_id: targetUser.id,
        rating,
        comment: comment.trim() || null,
      });

      if (res.success) {
        if (onSuccess) onSuccess(res.data);
        onClose && onClose();
      } else {
        Alert.alert('No se pudo enviar', res.message || 'Inténtalo de nuevo más tarde.');
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo enviar la valoración. Comprueba tu conexión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <ScrollView contentContainerStyle={{ paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>Valorar a {targetUser?.name}</Text>
            <Text style={styles.subtitle}>
              Por su participación en <Text style={{ fontWeight: '800' }}>{event?.name}</Text>
            </Text>

            <View style={styles.starsBox}>
              <StarRow value={rating} onChange={setRating} />
              <Text style={styles.ratingLabel}>
                {rating > 0 ? RATING_LABELS[rating] : 'Toca una estrella'}
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Comentario (opcional)</Text>
            <TextInput
              style={styles.textarea}
              placeholder={`¿Cómo fue la experiencia con ${targetUser?.name}?`}
              placeholderTextColor="#94a3b8"
              value={comment}
              onChangeText={setComment}
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />
            <Text style={styles.charCount}>{comment.length}/1000</Text>
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.btn, styles.btnGhost]}
              onPress={onClose}
              disabled={submitting}
              activeOpacity={0.8}
            >
              <Text style={styles.btnGhostText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.btn,
                styles.btnPrimary,
                (rating < 1 || submitting) && styles.btnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={rating < 1 || submitting}
              activeOpacity={0.85}
            >
              {submitting
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.btnPrimaryText}>Enviar valoración</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15,23,42,0.5)',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 30 : 18,
    maxHeight: '90%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e2e8f0',
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: '900', color: '#0f172a', textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 13, color: '#64748b', textAlign: 'center', marginBottom: 18 },

  starsBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#eef2f7',
  },
  starsRow: { flexDirection: 'row', gap: 4 },
  starBtn: { paddingHorizontal: 2 },
  star: { fontWeight: '900' },
  ratingLabel: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },

  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#475569', marginBottom: 8 },
  textarea: {
    minHeight: 110,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: '#0f172a',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  charCount: { fontSize: 11, color: '#94a3b8', textAlign: 'right', marginTop: 4 },

  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGhost: { backgroundColor: '#f1f5f9' },
  btnGhostText: { color: '#475569', fontWeight: '800', fontSize: 14 },
  btnPrimary: { backgroundColor: '#285A48' },
  btnPrimaryText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  btnDisabled: { opacity: 0.5 },
});

export default ReviewModal;
