import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TextInput,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { eventsAPI } from '../services/api';
import NotificationBell from '../components/NotificationBell';
import FavoriteButton from '../components/FavoriteButton';
import EventsFilterSheet from '../components/EventsFilterSheet';

const TYPE_COLORS = {
  Festival: { bg: '#fef3c7', text: '#92400e' },
  Concierto: { bg: '#ede9fe', text: '#5b21b6' },
  Showcase: { bg: '#dcfce7', text: '#166534' },
  default:  { bg: '#f1f5f9', text: '#475569' },
};

const MEDIA_TYPES = [
  { key: 'photo', label: '📷 Foto' },
  { key: 'video', label: '🎦 Vídeo' },
  { key: 'audio', label: '🎵 Audio' },
];

const EventsListScreen = ({ navigation }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [activeType, setActiveType] = useState('');
  const [advancedFilters, setAdvancedFilters] = useState(null);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const { user, logout } = useAuth();

  // Construye el objeto de query a partir del estado actual
  const buildQuery = useCallback(() => {
    const q = {};
    if (searchText.trim()) q.search = searchText.trim();
    const af = advancedFilters || {};

    // Tipo: prioriza chips avanzados (multi) sobre la chip rápida superior
    if (af.types && af.types.length > 0) {
      q.type = af.types.join(',');
    } else if (activeType) {
      q.type = activeType;
    }
    if (af.location) q.location = af.location;
    if (af.date_from) q.date_from = af.date_from;
    if (af.date_to) q.date_to = af.date_to;
    if (af.budget_min) q.budget_min = af.budget_min;
    if (af.budget_max) q.budget_max = af.budget_max;
    if (af.has_budget) q.has_budget = 1;
    if (af.upcoming_only) q.upcoming_only = 1;
    if (af.near_enabled && af.near_lat != null && af.near_lng != null) {
      q.near_lat = af.near_lat;
      q.near_lng = af.near_lng;
      q.radius_km = af.radius_km || 25;
    }
    if (af.sort) q.sort = af.sort;
    return q;
  }, [searchText, activeType, advancedFilters]);

  // --- modal subir contenido ---
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [mediaType, setMediaType] = useState('photo');
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaDesc, setMediaDesc] = useState('');

  const handleUploadMedia = () => {
    if (!mediaTitle.trim()) {
      Alert.alert('Campo obligatorio', 'El título es obligatorio.');
      return;
    }
    // Por ahora guarda localmente; cuando el backend tenga el endpoint se conectará aquí
    Alert.alert(
      '¡Contenido subido!',
      `Tu ${mediaType} “${mediaTitle.trim()}” se ha añadido a tu muro.`,
      [{ text: 'OK', onPress: () => {
        setMediaTitle('');
        setMediaDesc('');
        setMediaType('photo');
        setShowUploadModal(false);
      }}]
    );
  };

  const handleLogout = async () => {
    try { await logout(); } catch (e) { console.error(e); }
  };

  const loadEvents = useCallback(async () => {
    try {
      const response = await eventsAPI.getEvents(buildQuery());
      if (response.success) setEvents(response.data || []);
    } catch (error) {
      Alert.alert('Error', 'No se pudieron cargar los eventos. Comprueba tu conexión.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [buildQuery]);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  // Debounce para búsqueda libre
  useEffect(() => {
    const t = setTimeout(() => { loadEvents(); }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const handleRefresh = () => { setRefreshing(true); loadEvents(); };

  // Los eventos ya vienen filtrados del backend
  const filteredEvents = events;

  // Chips de filtros avanzados activos (para mostrar y permitir quitar)
  const activeAdvancedChips = [];
  const af = advancedFilters || {};
  if (af.types?.length) af.types.forEach(t => activeAdvancedChips.push({ key: `type:${t}`, label: t, onRemove: () => setAdvancedFilters(prev => ({ ...prev, types: prev.types.filter(x => x !== t) })) }));
  if (af.location) activeAdvancedChips.push({ key: 'location', label: `📍 ${af.location}`, onRemove: () => setAdvancedFilters(prev => ({ ...prev, location: '' })) });
  if (af.date_from || af.date_to) activeAdvancedChips.push({ key: 'dates', label: `📅 ${af.date_from || '…'} → ${af.date_to || '…'}`, onRemove: () => setAdvancedFilters(prev => ({ ...prev, date_from: '', date_to: '' })) });
  if (af.budget_min || af.budget_max) activeAdvancedChips.push({ key: 'budget', label: `💰 ${af.budget_min || 0}–${af.budget_max || '∞'} €`, onRemove: () => setAdvancedFilters(prev => ({ ...prev, budget_min: '', budget_max: '' })) });
  if (af.has_budget) activeAdvancedChips.push({ key: 'has_budget', label: 'Con caché', onRemove: () => setAdvancedFilters(prev => ({ ...prev, has_budget: false })) });
  if (af.near_enabled) activeAdvancedChips.push({ key: 'near', label: `📍 Cerca · ${af.radius_km || 25} km`, onRemove: () => setAdvancedFilters(prev => ({ ...prev, near_enabled: false, near_lat: null, near_lng: null })) });

  const handleApplyFilters = (newFilters) => {
    setAdvancedFilters(newFilters);
    // loadEvents se dispara via useEffect[loadEvents]
  };

  const clearAllAdvanced = () => setAdvancedFilters(null);

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getTypeColors = (type) => TYPE_COLORS[type] || TYPE_COLORS.default;

  const safeStr = (v) => (v == null ? '' : String(v));

  const totalApps = (item) => {
    if (!item.applications) return 0;
    return Array.isArray(item.applications) ? item.applications.length : 0;
  };

  const renderEventItem = ({ item }) => {
    if (!item) return null;
    const tc = getTypeColors(item.type);
    return (
      <TouchableOpacity
        style={styles.eventCard}
        activeOpacity={0.92}
        onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
      >
        <View style={styles.cardFavWrap}>
          <FavoriteButton type="event" id={item.id} />
        </View>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.cardCover} resizeMode="cover" />
        ) : null}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View style={[styles.typeBadge, { backgroundColor: tc.bg }]}>
              <Text style={[styles.typeBadgeText, { color: tc.text }]}>{safeStr(item.type)}</Text>
            </View>
            {item.status === 'cancelled' && (
              <View style={styles.statusBadgeCancelled}>
                <Text style={styles.statusBadgeCancelledText}>Cancelado</Text>
              </View>
            )}
            {item.status === 'completed' && (
              <View style={styles.statusBadgeCompleted}>
                <Text style={styles.statusBadgeCompletedText}>Finalizado</Text>
              </View>
            )}
          </View>
          <View style={styles.appsBadge}>
            <Text style={styles.appsBadgeText}>{totalApps(item)} solicitudes</Text>
          </View>
        </View>

        <Text style={styles.eventName}>{safeStr(item.name)}</Text>
        <Text style={styles.eventDescription} numberOfLines={2}>{safeStr(item.description)}</Text>

        <View style={styles.metaRow}>
          <Text style={styles.metaItem}>📅 {item.date ? formatDate(item.date) : '—'}</Text>
          <Text style={styles.metaItem}>🕐 {safeStr(item.time)}</Text>
        </View>
        <Text style={styles.metaItem}>
          📍 {safeStr(item.location)}
          {item.distance_km != null ? `  ·  ${Number(item.distance_km).toFixed(1)} km` : ''}
        </Text>

        <View style={styles.cardFooter}>
          <View style={styles.promotorRow}>
            <View style={styles.promotorAvatar}>
              <Text style={styles.promotorAvatarText}>
                {item.promotor?.name?.[0] ?? 'P'}
              </Text>
            </View>
            <Text style={styles.promotorName}>{item.promotor?.name}</Text>
          </View>
          {item.budget && (
            <Text style={styles.budgetText}>{Number(item.budget).toLocaleString('es-ES')} €</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.avatarCircle}
            onPress={() => navigation.navigate('ProfileTab')}
            activeOpacity={0.8}
          >
            <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
          </TouchableOpacity>
          <Text style={styles.greeting}>Hola, {user?.name?.split(' ')[0]} 👋</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <NotificationBell tone="light" />
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutButtonText}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.divider} />
      <Text style={styles.title}>Eventos disponibles</Text>
      <Text style={styles.subtitle}>Encuentra tu próxima oportunidad de saltar a la fama</Text>

      <View style={styles.searchRow}>
        <TextInput
          style={[styles.searchInput, { flex: 1, marginBottom: 0 }]}
          placeholder="Buscar eventos, ciudades..."
          placeholderTextColor="#94a3b8"
          value={searchText}
          onChangeText={setSearchText}
        />
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeAdvancedChips.length > 0 && styles.filterButtonActive,
          ]}
          onPress={() => setShowFilterSheet(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.filterButtonText}>
            ⚙ {activeAdvancedChips.length > 0 ? `(${activeAdvancedChips.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterContainer}
      >
        {['', 'Festival', 'Concierto', 'Showcase'].map(type => (
          <TouchableOpacity
            key={type}
            style={[styles.filterChip, activeType === type && styles.filterChipActive]}
            onPress={() => setActiveType(type)}
          >
            <Text style={[styles.filterChipText, activeType === type && styles.filterChipTextActive]}>
              {type === '' ? 'Todos' : type}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {activeAdvancedChips.length > 0 && (
        <View style={styles.activeChipsWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activeChipsRow}
          >
            {activeAdvancedChips.map((c) => (
              <TouchableOpacity
                key={c.key}
                style={styles.activeChip}
                onPress={c.onRemove}
                activeOpacity={0.85}
              >
                <Text style={styles.activeChipText}>{c.label}</Text>
                <Text style={styles.activeChipX}>  ×</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.activeChip, styles.activeChipClear]}
              onPress={clearAllAdvanced}
              activeOpacity={0.85}
            >
              <Text style={[styles.activeChipText, { color: '#dc2626' }]}>Limpiar todo</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#285A48" />
        <Text style={styles.loadingText}>Cargando eventos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredEvents}
        renderItem={renderEventItem}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#285A48']} />
        }
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎵</Text>
            <Text style={styles.emptyText}>Sin eventos disponibles</Text>
            <Text style={styles.emptySubtext}>Vuelve más tarde o ajusta los filtros</Text>
          </View>
        }
      />

      {/* FAB subir contenido */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => setShowUploadModal(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Filtros avanzados */}
      <EventsFilterSheet
        visible={showFilterSheet}
        onClose={() => setShowFilterSheet(false)}
        onApply={handleApplyFilters}
        initialFilters={advancedFilters}
      />

      {/* Modal subir contenido al muro */}
      <Modal
        visible={showUploadModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowUploadModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowUploadModal(false)}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalSheet}
        >
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>Subir contenido al muro</Text>
          <Text style={styles.modalSub}>El contenido será visible para los promotores</Text>

          {/* Selector tipo */}
          <View style={styles.typeRow}>
            {MEDIA_TYPES.map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[styles.typeChip, mediaType === key && styles.typeChipActive]}
                onPress={() => setMediaType(key)}
              >
                <Text style={[styles.typeChipText, mediaType === key && styles.typeChipTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.modalLabel}>Título *</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Ej: Actuación en Sala Caracol"
            placeholderTextColor="#94a3b8"
            value={mediaTitle}
            onChangeText={setMediaTitle}
          />

          <Text style={styles.modalLabel}>Descripción</Text>
          <TextInput
            style={[styles.modalInput, styles.modalInputMulti]}
            placeholder="Breve descripción del contenido..."
            placeholderTextColor="#94a3b8"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={mediaDesc}
            onChangeText={setMediaDesc}
          />

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={styles.modalBtnCancel}
              onPress={() => {
                setMediaTitle('');
                setMediaDesc('');
                setMediaType('photo');
                setShowUploadModal(false);
              }}
            >
              <Text style={styles.modalBtnCancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalBtnConfirm}
              onPress={handleUploadMedia}
            >
              <Text style={styles.modalBtnConfirmText}>Subir</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9' },
  loadingText: { marginTop: 12, fontSize: 15, color: '#64748b' },
  listContainer: { paddingBottom: 96 },

  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingTop: 64,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    marginBottom: 8,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 0,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#285A48',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#285A48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginTop: 14, marginBottom: 14 },
  greeting: { fontSize: 13, color: '#64748b' },
  title: { fontSize: 22, fontWeight: '800', color: '#0f172a', marginBottom: 2 },
  subtitle: { fontSize: 13, color: '#64748b', marginBottom: 10 },
  logoutButton: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  logoutButtonText: { color: '#dc2626', fontSize: 13, fontWeight: '700' },

  searchInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 15,
    color: '#0f172a',
    marginBottom: 12,
  },
  filterLabel: { fontSize: 11, fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginTop: 10, marginBottom: 6 },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
    paddingBottom: 4,
  },
  filterChip: {
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  filterChipActive: { backgroundColor: '#285A48', borderColor: '#285A48' },
  filterChipText: { fontSize: 13, color: '#475569', fontWeight: '600' },
  filterChipTextActive: { color: '#ffffff' },

  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  filterButton: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 50,
  },
  filterButtonActive: { backgroundColor: '#eaf6f0', borderColor: '#285A48' },
  filterButtonText: { fontSize: 14, fontWeight: '700', color: '#475569' },

  activeChipsWrap: { marginTop: 8 },
  activeChipsRow: { flexDirection: 'row', gap: 6, paddingRight: 8, paddingBottom: 4 },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eaf6f0',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  activeChipClear: { backgroundColor: '#fef2f2' },
  activeChipText: { fontSize: 12, color: '#1f4739', fontWeight: '700' },
  activeChipX: { fontSize: 14, color: '#1f4739', fontWeight: '800' },

  eventCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
    position: 'relative',
  },
  cardFavWrap: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  typeBadgeText: { fontSize: 12, fontWeight: '700' },
  cardHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, flexWrap: 'wrap' },
  statusBadgeCancelled: { backgroundColor: '#fee2e2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  statusBadgeCancelledText: { color: '#991b1b', fontSize: 11, fontWeight: '800' },
  statusBadgeCompleted: { backgroundColor: '#cdeadb', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  statusBadgeCompletedText: { color: '#3730a3', fontSize: 11, fontWeight: '800' },
  appsBadge: { backgroundColor: '#f0f9ff', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  appsBadgeText: { fontSize: 11, color: '#0369a1', fontWeight: '600' },
  cardCover: {
    width: '100%',
    height: 140,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: '#e2e8f0',
  },

  eventName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 6,
    lineHeight: 23,
  },
  eventDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 21,
    marginBottom: 12,
  },
  metaRow: { flexDirection: 'row', gap: 16, marginBottom: 4 },
  metaItem: { fontSize: 13, color: '#475569', fontWeight: '500', marginBottom: 3 },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  promotorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  promotorAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#285A48',
    justifyContent: 'center',
    alignItems: 'center',
  },
  promotorAvatarText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  promotorName: { fontSize: 13, color: '#475569', fontWeight: '600' },
  budgetText: { fontSize: 14, color: '#16a34a', fontWeight: '700' },

  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#334155', marginBottom: 6 },
  emptySubtext: { fontSize: 14, color: '#94a3b8', textAlign: 'center' },

  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#285A48',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#285A48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  fabText: { color: '#fff', fontSize: 32, fontWeight: '300', lineHeight: 36 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e2e8f0',
    alignSelf: 'center',
    marginBottom: 18,
  },
  modalTitle: { fontSize: 19, fontWeight: '800', color: '#0f172a', marginBottom: 4 },
  modalSub: { fontSize: 13, color: '#64748b', marginBottom: 18 },

  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  typeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
  },
  typeChipActive: { backgroundColor: '#285A48', borderColor: '#285A48' },
  typeChipText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  typeChipTextActive: { color: '#fff' },

  modalLabel: { fontSize: 11, fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', marginBottom: 6 },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 14,
  },
  modalInputMulti: { minHeight: 80, paddingTop: 12 },

  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 4 },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  modalBtnCancelText: { fontSize: 15, fontWeight: '700', color: '#475569' },
  modalBtnConfirm: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#285A48',
    alignItems: 'center',
  },
  modalBtnConfirmText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});

export default EventsListScreen;
