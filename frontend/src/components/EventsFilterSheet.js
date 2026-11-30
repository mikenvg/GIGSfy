import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as Location from 'expo-location';
import DateField from './DateField';

/**
 * Bottom sheet de filtros avanzados para eventos.
 *
 * Props:
 *   - visible (bool)
 *   - onClose ()
 *   - onApply (filters: object)
 *   - initialFilters (object)
 *   - availableTypes (string[])  — tipos disponibles (para chips selección múltiple)
 *
 * Estructura de filters devuelta:
 *   { types: string[], location, date_from, date_to, budget_min, budget_max,
 *     has_budget, upcoming_only, sort }
 */
const EVENT_TYPES_DEFAULT = ['Concierto', 'Festival', 'Showcase', 'Privado', 'Bar', 'Otro'];

const SORT_OPTIONS = [
  { value: 'date_asc',    label: 'Fecha ↑' },
  { value: 'date_desc',   label: 'Fecha ↓' },
  { value: 'budget_desc', label: 'Mejor caché' },
  { value: 'budget_asc',  label: 'Menor caché' },
  { value: 'recent',      label: 'Más recientes' },
];

const EMPTY_FILTERS = {
  types: [],
  location: '',
  date_from: '',
  date_to: '',
  budget_min: '',
  budget_max: '',
  has_budget: false,
  upcoming_only: true,
  sort: 'date_asc',
  near_enabled: false,
  near_lat: null,
  near_lng: null,
  radius_km: '25',
};

const EventsFilterSheet = ({
  visible,
  onClose,
  onApply,
  initialFilters,
  availableTypes,
}) => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [locating, setLocating] = useState(false);

  const requestNearby = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso denegado', 'Activa la ubicación para usar este filtro.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setFilters((prev) => ({
        ...prev,
        near_enabled: true,
        near_lat: pos.coords.latitude,
        near_lng: pos.coords.longitude,
      }));
    } catch (e) {
      Alert.alert('Error', e?.message || 'No se pudo obtener la ubicación.');
    } finally {
      setLocating(false);
    }
  };

  const toggleNear = () => {
    if (filters.near_enabled) {
      setFilters((prev) => ({ ...prev, near_enabled: false, near_lat: null, near_lng: null }));
    } else {
      requestNearby();
    }
  };

  useEffect(() => {
    if (visible) {
      setFilters({ ...EMPTY_FILTERS, ...(initialFilters || {}) });
    }
  }, [visible, initialFilters]);

  const types = Array.isArray(availableTypes) && availableTypes.length > 0
    ? availableTypes
    : EVENT_TYPES_DEFAULT;

  const toggleType = (t) => {
    setFilters((prev) => {
      const set = new Set(prev.types || []);
      if (set.has(t)) set.delete(t); else set.add(t);
      return { ...prev, types: Array.from(set) };
    });
  };

  const setField = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const handleReset = () => setFilters(EMPTY_FILTERS);

  const handleApply = () => {
    if (typeof onApply === 'function') onApply(filters);
    if (typeof onClose === 'function') onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <Text style={styles.title}>Filtros</Text>
            <TouchableOpacity onPress={handleReset} style={styles.resetBtn}>
              <Text style={styles.resetText}>Limpiar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 520 }} showsVerticalScrollIndicator={false}>
            {/* Tipos */}
            <Text style={styles.sectionLabel}>Tipo de evento</Text>
            <View style={styles.chipsRow}>
              {types.map((t) => {
                const selected = filters.types?.includes(t);
                return (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => toggleType(t)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Ciudad */}
            <Text style={styles.sectionLabel}>Ciudad / lugar</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Madrid, Barcelona, Valencia..."
              placeholderTextColor="#94a3b8"
              value={filters.location}
              onChangeText={(v) => setField('location', v)}
            />

            {/* Rango de fechas */}
            <Text style={styles.sectionLabel}>Rango de fechas</Text>
            <View style={styles.row2}>
              <DateField
                style={styles.inputHalf}
                value={filters.date_from}
                onChange={(v) => setField('date_from', v)}
                placeholder="Desde"
                maximumDate={filters.date_to ? new Date(filters.date_to) : undefined}
              />
              <DateField
                style={styles.inputHalf}
                value={filters.date_to}
                onChange={(v) => setField('date_to', v)}
                placeholder="Hasta"
                minimumDate={filters.date_from ? new Date(filters.date_from) : undefined}
              />
            </View>

            {/* Caché */}
            <Text style={styles.sectionLabel}>Caché (€)</Text>
            <View style={styles.row2}>
              <TextInput
                style={[styles.input, styles.inputHalf]}
                placeholder="Mínimo"
                placeholderTextColor="#94a3b8"
                value={filters.budget_min}
                onChangeText={(v) => setField('budget_min', v.replace(/[^0-9]/g, ''))}
                keyboardType="numeric"
              />
              <TextInput
                style={[styles.input, styles.inputHalf]}
                placeholder="Máximo"
                placeholderTextColor="#94a3b8"
                value={filters.budget_max}
                onChangeText={(v) => setField('budget_max', v.replace(/[^0-9]/g, ''))}
                keyboardType="numeric"
              />
            </View>

            {/* Toggles */}
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Solo con caché definido</Text>
              <TouchableOpacity
                style={[styles.toggle, filters.has_budget && styles.toggleOn]}
                onPress={() => setField('has_budget', !filters.has_budget)}
              >
                <View style={[styles.toggleDot, filters.has_budget && styles.toggleDotOn]} />
              </TouchableOpacity>
            </View>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Solo eventos futuros</Text>
              <TouchableOpacity
                style={[styles.toggle, filters.upcoming_only && styles.toggleOn]}
                onPress={() => setField('upcoming_only', !filters.upcoming_only)}
              >
                <View style={[styles.toggleDot, filters.upcoming_only && styles.toggleDotOn]} />
              </TouchableOpacity>
            </View>

            {/* Cerca de mí */}
            <Text style={styles.sectionLabel}>Búsqueda por proximidad</Text>
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleLabel}>Cerca de mí</Text>
                {filters.near_enabled && filters.near_lat && (
                  <Text style={styles.toggleHint}>
                    {filters.near_lat.toFixed(3)}, {filters.near_lng.toFixed(3)}
                  </Text>
                )}
              </View>
              {locating ? (
                <ActivityIndicator color="#285A48" />
              ) : (
                <TouchableOpacity
                  style={[styles.toggle, filters.near_enabled && styles.toggleOn]}
                  onPress={toggleNear}
                >
                  <View style={[styles.toggleDot, filters.near_enabled && styles.toggleDotOn]} />
                </TouchableOpacity>
              )}
            </View>
            {filters.near_enabled && (
              <View style={{ marginTop: 10 }}>
                <Text style={[styles.sectionLabel, { marginTop: 4 }]}>Radio (km)</Text>
                <View style={styles.chipsRow}>
                  {['10', '25', '50', '100', '200'].map((km) => {
                    const selected = String(filters.radius_km) === km;
                    return (
                      <TouchableOpacity
                        key={km}
                        style={[styles.chip, selected && styles.chipSelected]}
                        onPress={() => setField('radius_km', km)}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{km} km</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Orden */}
            <Text style={styles.sectionLabel}>Orden</Text>
            <View style={styles.chipsRow}>
              {SORT_OPTIONS.map((s) => {
                const selected = filters.sort === s.value;
                return (
                  <TouchableOpacity
                    key={s.value}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setField('sort', s.value)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{s.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.btnCancel} onPress={onClose} activeOpacity={0.85}>
              <Text style={styles.btnCancelText}>Cerrar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnApply} onPress={handleApply} activeOpacity={0.85}>
              <Text style={styles.btnApplyText}>Aplicar filtros</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 32 : 20,
  },
  handle: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  resetBtn: { paddingHorizontal: 10, paddingVertical: 6 },
  resetText: { color: '#285A48', fontWeight: '700', fontSize: 13 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#475569', marginTop: 14, marginBottom: 8 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipSelected: { backgroundColor: '#eaf6f0', borderColor: '#285A48' },
  chipText: { fontSize: 13, color: '#475569', fontWeight: '600' },
  chipTextSelected: { color: '#1f4739' },
  input: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  row2: { flexDirection: 'row', gap: 10 },
  inputHalf: { flex: 1 },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  toggleLabel: { fontSize: 14, color: '#0f172a', fontWeight: '600' },
  toggleHint: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  toggle: {
    width: 46,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#e2e8f0',
    padding: 3,
    justifyContent: 'center',
  },
  toggleOn: { backgroundColor: '#285A48' },
  toggleDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  toggleDotOn: { alignSelf: 'flex-end' },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  btnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  btnCancelText: { color: '#475569', fontWeight: '700', fontSize: 15 },
  btnApply: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#285A48',
    alignItems: 'center',
  },
  btnApplyText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});

export default EventsFilterSheet;
