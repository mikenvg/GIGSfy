import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Modal,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

/**
 * Campo de fecha con DateTimePicker nativo.
 * Props:
 *   - value: string 'YYYY-MM-DD' | null
 *   - onChange: (string|null) => void
 *   - placeholder: string
 *   - minimumDate, maximumDate: Date (opcional)
 *   - mode: 'date' | 'time'  (default 'date')
 *   - style: estilo extra del contenedor
 *   - allowClear: bool (default true)
 */
const pad = (n) => String(n).padStart(2, '0');

const parseISO = (s) => {
  if (!s) return null;
  // 'YYYY-MM-DD' o 'HH:mm'
  if (/^\d{2}:\d{2}$/.test(s)) {
    const [h, m] = s.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
};

const formatDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const formatTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const displayDate = (s) => {
  const d = parseISO(s);
  if (!d) return '';
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
};

const DateField = ({
  value,
  onChange,
  placeholder = 'Selecciona una fecha',
  minimumDate,
  maximumDate,
  mode = 'date',
  style,
  allowClear = true,
  iconLeft = '📅',
}) => {
  const [show, setShow] = useState(false);
  const current = parseISO(value) || new Date();

  const onPickerChange = (event, selected) => {
    if (Platform.OS === 'android') setShow(false);
    if (event?.type === 'dismissed') return;
    if (!selected) return;
    onChange(mode === 'time' ? formatTime(selected) : formatDate(selected));
  };

  const onIOSConfirm = () => setShow(false);

  return (
    <View style={style}>
      <TouchableOpacity
        style={styles.field}
        onPress={() => setShow(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.icon}>{iconLeft}</Text>
        <Text style={[styles.text, !value && styles.placeholder]} numberOfLines={1}>
          {value ? (mode === 'time' ? value : displayDate(value)) : placeholder}
        </Text>
        {allowClear && value ? (
          <TouchableOpacity
            onPress={(e) => { e.stopPropagation?.(); onChange(''); }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.clearBtn}
          >
            <Text style={styles.clearText}>×</Text>
          </TouchableOpacity>
        ) : null}
      </TouchableOpacity>

      {/* Android: muestra picker directo */}
      {show && Platform.OS === 'android' && (
        <DateTimePicker
          value={current}
          mode={mode}
          display="default"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={onPickerChange}
        />
      )}

      {/* iOS: picker dentro de un modal con botón "Listo" */}
      {Platform.OS === 'ios' && (
        <Modal visible={show} transparent animationType="fade" onRequestClose={() => setShow(false)}>
          <TouchableOpacity
            style={styles.iosOverlay}
            activeOpacity={1}
            onPress={() => setShow(false)}
          />
          <View style={styles.iosSheet}>
            <View style={styles.iosBar}>
              <TouchableOpacity onPress={() => setShow(false)}>
                <Text style={styles.iosCancel}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onIOSConfirm}>
                <Text style={styles.iosDone}>Listo</Text>
              </TouchableOpacity>
            </View>
            <DateTimePicker
              value={current}
              mode={mode}
              display="spinner"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              onChange={onPickerChange}
              themeVariant="light"
            />
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 44,
  },
  icon: { fontSize: 14, marginRight: 8 },
  text: { flex: 1, fontSize: 14, color: '#0f172a', fontWeight: '600' },
  placeholder: { color: '#94a3b8', fontWeight: '500' },
  clearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  clearText: { color: '#475569', fontSize: 14, lineHeight: 16, fontWeight: '800' },

  iosOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.5)' },
  iosSheet: {
    position: 'absolute',
    left: 0, right: 0, bottom: 0,
    backgroundColor: '#fff',
    paddingBottom: 24,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  iosBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  iosCancel: { color: '#64748b', fontWeight: '600' },
  iosDone: { color: '#285A48', fontWeight: '800' },
});

export default DateField;
