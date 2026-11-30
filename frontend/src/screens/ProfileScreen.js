import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
  Animated,
  PanResponder,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import MediaVideo from '../components/MediaVideo';
import useAudioToggle from '../hooks/useAudioToggle';
import { useAuth } from '../context/AuthContext';
import { eventsAPI, authAPI, mediaAPI, reviewsAPI } from '../services/api';
import { resolveMediaUrl as resolveUrl } from '../config/env';
import { useFavorites } from '../context/FavoritesContext';
import { useTheme } from '../theme';
import {
  Heart, Star, Settings as SettingsIcon, LogOut, ChevronRight,
  Mic2, Building2, BadgeCheck, Pencil, Camera, Plus, Music2, FileText,
  Calendar, MapPin, Inbox as InboxIcon, Check, X, Clock, Wallet, Users,
  Play, Pause, Image as ImageIcon, Film, Headphones, Upload, GripVertical, ArrowUp, ArrowDown,
  ChevronDown, ChevronUp, Bookmark,
} from 'lucide-react-native';
import { Badge as UIBadge, Input as UIInput, Button as UIButton, Chip as UIChip } from '../components/ui';
import MediaIcon from '../components/profile/MediaIcon';
import ActionRow from '../components/profile/ActionRow';
import MediaWallItem from '../components/profile/MediaWallItem';

const ProfileScreen = ({ navigation }) => {
  const { user, logout, updateUser, updateProfileImage } = useAuth();
  const { colors: themeColors, spacing: themeSpacing, radii: themeRadii } = useTheme();
  const styles = React.useMemo(
    () => makeStyles(themeColors, themeSpacing, themeRadii),
    [themeColors, themeSpacing, themeRadii],
  );
  const [uploadingImage, setUploadingImage] = useState(null); // 'avatar' | 'cover' | null

  // --- edición de perfil ---
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    location: user?.location || '',
    bio: user?.bio || '',
    genres: (() => {
      if (!user?.genres) return '';
      if (Array.isArray(user.genres)) return user.genres.join(', ');
      try { return JSON.parse(user.genres).join(', '); } catch { return ''; }
    })(),
  });

  // --- muro de contenidos ---
  const [mediaItems, setMediaItems] = useState([]);
  const [promotorEvents, setPromotorEvents] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [showAllApps, setShowAllApps] = useState(false);
  const [loadingContent, setLoadingContent] = useState(true);
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0);
  const { totalCount: favoritesCount } = useFavorites();

  // --- reordenamiento del muro ---
  const [reorderMode, setReorderMode] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const moveItem = async (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= mediaItems.length) return;
    
    const newItems = [...mediaItems];
    const [removed] = newItems.splice(index, 1);
    newItems.splice(newIndex, 0, removed);
    setMediaItems(newItems);
    
    // Guardar automáticamente
    try {
      const ids = newItems.map(item => item.id);
      await mediaAPI.reorder(ids);
    } catch {
      Alert.alert('Error', 'No se pudo guardar el orden');
    }
  };

  // --- modal añadir media ---
  const [showAddModal, setShowAddModal] = useState(false);
  const [newType, setNewType] = useState('photo');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Audio preview en modal
  const { playing: previewPlaying, toggle: togglePreview, release: releasePreview } = useAudioToggle();

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  };

  const parseGenres = (genres) => {
    if (!genres) return [];
    if (Array.isArray(genres)) return genres;
    try { return JSON.parse(genres); } catch { return []; }
  };

  const loadContent = useCallback(async (silent = false) => {
    if (silent !== true) setLoadingContent(true);
    try {
      if (user?.role === 'promotor') {
        const res = await eventsAPI.getEvents();
        if (res.success) {
          setPromotorEvents(res.data.filter(e => e.promotor_id === user.id || e.promotor?.id === user.id));
        }
      }
      if (user?.role === 'artista') {
        // Cargar postulaciones reales
        try {
          const profileRes = await authAPI.getProfile();
          if (profileRes.success && profileRes.data?.applications) {
            setMyApplications(profileRes.data.applications);
          }
        } catch { /* silencioso */ }
        // Cargar media real del backend
        try {
          const mediaRes = await mediaAPI.getMyMedia();
          if (mediaRes.success) setMediaItems(mediaRes.data);
        } catch { /* silencioso */ }
      }
      // Contador de valoraciones pendientes
      try {
        const pcRes = await reviewsAPI.getPendingCount();
        if (pcRes.success) setPendingReviewsCount(pcRes.data?.pending_count || 0);
      } catch { /* silencioso */ }
    } catch (e) {
      console.error('Error cargando contenido:', e);
    } finally {
      setLoadingContent(false);
    }
  }, [user]);

  useEffect(() => { loadContent(); }, [loadContent]);
  useEffect(() => navigation.addListener('focus', () => loadContent(true)), [navigation, loadContent]);

  const pickProfileImage = async (type) => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permiso necesario', 'Necesitamos acceso a tus fotos para cambiar la imagen.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: type === 'avatar' ? [1, 1] : [16, 9],
        quality: 0.85,
      });
      if (result.canceled || !result.assets?.[0]) return;
      setUploadingImage(type);
      const res = await updateProfileImage(type, result.assets[0]);
      if (!res.success) {
        Alert.alert('Error', res.message || 'No se pudo subir la imagen.');
      }
    } catch (e) {
      Alert.alert('Error', e?.message || 'No se pudo cambiar la imagen.');
    } finally {
      setUploadingImage(null);
    }
  };

  const removeProfileImage = (type) => {
    Alert.alert(
      type === 'avatar' ? 'Eliminar foto de perfil' : 'Eliminar portada',
      '¿Seguro que quieres quitar esta imagen?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar', style: 'destructive', onPress: async () => {
            setUploadingImage(type);
            const res = await updateProfileImage(type, null, true);
            if (!res.success) Alert.alert('Error', res.message || 'No se pudo eliminar la imagen.');
            setUploadingImage(null);
          }
        },
      ]
    );
  };

  const onAvatarPress = () => {
    if (uploadingImage) return;
    const options = [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Elegir nueva foto', onPress: () => pickProfileImage('avatar') },
    ];
    if (user?.avatar_url) options.push({ text: 'Quitar foto', style: 'destructive', onPress: () => removeProfileImage('avatar') });
    Alert.alert('Foto de perfil', null, options);
  };

  const onCoverPress = () => {
    if (uploadingImage) return;
    const options = [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Elegir nueva portada', onPress: () => pickProfileImage('cover') },
    ];
    if (user?.cover_url) options.push({ text: 'Quitar portada', style: 'destructive', onPress: () => removeProfileImage('cover') });
    Alert.alert('Portada', null, options);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const payload = {
        name: editData.name.trim(),
        phone: editData.phone.trim() || null,
        location: editData.location.trim() || null,
        bio: editData.bio.trim() || null,
      };
      if (user?.role === 'artista') {
        payload.genres = editData.genres
          ? editData.genres.split(',').map(g => g.trim()).filter(Boolean)
          : [];
      }
      const result = await updateUser(payload);
      if (result.success) {
        Alert.alert('✅ Perfil guardado', 'Los cambios se han guardado correctamente.');
        setEditMode(false);
      } else {
        Alert.alert('Error', result.message || 'No se pudo guardar el perfil.');
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  // Selector de archivo según tipo
  const pickFile = async () => {
    try {
      if (newType === 'photo' || newType === 'video') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permiso necesario', 'Necesitamos acceso a tu galería para seleccionar el archivo.');
          return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: newType === 'photo' ? ['images'] : ['videos'],
          allowsEditing: false,
          quality: 0.85,
          videoMaxDuration: 60,
        });
        if (!result.canceled && result.assets?.[0]) {
          const asset = result.assets[0];
          const ext = (asset.uri.split('.').pop() || (newType === 'photo' ? 'jpg' : 'mp4')).toLowerCase();
          const mime = asset.mimeType || (newType === 'photo' ? `image/${ext === 'jpg' ? 'jpeg' : ext}` : `video/${ext}`);
          setSelectedFile({
            uri: asset.uri,
            name: asset.fileName || `upload.${ext}`,
            mimeType: mime,
            duration: asset.duration,
            size: asset.fileSize,
          });
        }
      } else if (newType === 'audio') {
        const result = await DocumentPicker.getDocumentAsync({
          type: 'audio/*',
          copyToCacheDirectory: true,
          multiple: false,
        });
        if (!result.canceled && result.assets?.[0]) {
          const asset = result.assets[0];
          setSelectedFile({
            uri: asset.uri,
            name: asset.name,
            mimeType: asset.mimeType || 'audio/mpeg',
            size: asset.size,
          });
        }
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo seleccionar el archivo.');
    }
  };

  const togglePreviewSound = async () => {
    if (!selectedFile || newType !== 'audio') return;
    try {
      await togglePreview(selectedFile.uri);
    } catch {
      Alert.alert('Error', 'No se pudo reproducir la previsualización.');
    }
  };

  const unloadPreviewSound = () => releasePreview();

  const resetUploadForm = () => {
    setNewTitle('');
    setNewDesc('');
    setNewType('photo');
    setSelectedFile(null);
    unloadPreviewSound();
  };

  const handleAddMedia = async () => {
    if (!newTitle.trim()) {
      Alert.alert('Error', 'El título es obligatorio.');
      return;
    }
    if (!selectedFile) {
      Alert.alert('Falta archivo', 'Selecciona un archivo desde tu dispositivo antes de subir.');
      return;
    }
    setUploadingMedia(true);
    try {
      const res = await mediaAPI.uploadMedia(newType, newTitle.trim(), newDesc.trim(), selectedFile);
      if (res.success) {
        setMediaItems(prev => [res.data, ...prev]);
        resetUploadForm();
        setShowAddModal(false);
        Alert.alert('✅ Subido', `"${res.data.title}" se ha añadido a tu muro.`);
      } else {
        Alert.alert('Error', res.message || 'No se pudo subir el contenido.');
      }
    } catch (e) {
      const msg = e?.errors?.file?.[0] || e?.message || 'No se pudo subir el contenido. Comprueba tu conexión.';
      Alert.alert('Error', msg);
    } finally {
      setUploadingMedia(false);
    }
  };

  // --- bottom sheet animation ---
  const SCREEN_H = Dimensions.get('window').height;
  const sheetY = useRef(new Animated.Value(SCREEN_H)).current;

  const openSheet = () => {
    sheetY.setValue(SCREEN_H);
    setShowAddModal(true);
    Animated.spring(sheetY, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 5,
      speed: 16,
    }).start();
  };

  const closeSheetRef = useRef(null);
  closeSheetRef.current = () => {
    Animated.timing(sheetY, {
      toValue: SCREEN_H,
      duration: 260,
      useNativeDriver: true,
    }).start(() => {
      setShowAddModal(false);
      resetUploadForm();
    });
  };
  const closeSheet = () => closeSheetRef.current?.();

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => g.dy > 5 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => { sheetY.stopAnimation(); },
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) sheetY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 100 || g.vy > 0.6) {
          closeSheetRef.current?.();
        } else {
          Animated.spring(sheetY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 6,
            speed: 20,
          }).start();
        }
      },
    })
  ).current;

  const handleLogout = () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', onPress: logout, style: 'destructive' },
    ]);
  };

  const formatDate = (d) => new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

  // ---- RENDER ----
  return (
    <View style={styles.container}>
    <LinearGradient
      pointerEvents="none"
      colors={themeColors.bgGradient}
      locations={[0, 0.3, 0.6]}
      style={StyleSheet.absoluteFill}
    />
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>

      {/* HEADER */}
      <View style={styles.header}>
        {/* Portada de fondo */}
        <TouchableOpacity style={styles.coverWrap} activeOpacity={0.9} onPress={onCoverPress}>
          {user?.cover_url ? (
            <Image source={{ uri: user.cover_url }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <View style={styles.coverPlaceholder} />
          )}
          <View style={styles.coverOverlay} />
          {uploadingImage === 'cover' && (
            <View style={styles.coverLoading}><ActivityIndicator color="#fff" /></View>
          )}
          {!uploadingImage && (
            <View style={[styles.coverEditChip, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
              {user?.cover_url
                ? <Pencil size={12} color="#fff" />
                : <Camera size={12} color="#fff" />}
              <Text style={[styles.coverEditChipText, { fontFamily: 'Inter_700Bold' }]}>
                {user?.cover_url ? 'Cambiar portada' : 'Añadir portada'}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.avatarWrapper} activeOpacity={0.85} onPress={onAvatarPress}>
          {user?.avatar_url ? (
            <Image source={{ uri: user.avatar_url }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
            </View>
          )}
          <View style={styles.avatarEditBtn}>
            {uploadingImage === 'avatar'
              ? <ActivityIndicator color={themeColors.brand} size="small" />
              : <Pencil size={14} color={themeColors.brand} />}
          </View>
        </TouchableOpacity>

        <Text style={[styles.userName, { fontFamily: 'Inter_800ExtraBold' }]}>{user?.name}</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
          <View style={[styles.roleBadge, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
            {user?.role === 'artista'
              ? <Mic2 size={12} color="#fff" />
              : <Building2 size={12} color="#fff" />}
            <Text style={[styles.roleText, { fontFamily: 'Inter_700Bold' }]}>
              {user?.role === 'artista' ? 'Artista' : 'Promotor'}
            </Text>
          </View>
          {user?.verified && (
            <View style={[styles.verifiedBadge, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
              <BadgeCheck size={12} color="#fff" />
              <Text style={[styles.verifiedText, { fontFamily: 'Inter_700Bold' }]}>Verificado</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.content}>

        {/* EDITAR PERFIL */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: themeColors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={14} color={themeColors.brand} />
              </View>
              <Text style={[styles.cardTitle, { fontFamily: 'Inter_700Bold' }]}>Mi perfil</Text>
            </View>
            {!editMode ? (
              <TouchableOpacity style={styles.editBtn} onPress={() => setEditMode(true)}>
                <Text style={styles.editBtnText}>Editar</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.editActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditMode(false)}>
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProfile} disabled={saving}>
                  {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>Guardar</Text>}
                </TouchableOpacity>
              </View>
            )}
          </View>

          {editMode ? (
            <View style={{ gap: themeSpacing.md, marginTop: themeSpacing.sm }}>
              <View>
                <Text style={[styles.fieldLabel, { marginBottom: 6, fontFamily: 'Inter_700Bold' }]}>Nombre</Text>
                <UIInput
                  value={editData.name}
                  onChangeText={v => setEditData(p => ({...p, name: v}))}
                  placeholder="Tu nombre"
                />
              </View>
              <View>
                <Text style={[styles.fieldLabel, { marginBottom: 6, fontFamily: 'Inter_700Bold' }]}>Teléfono</Text>
                <UIInput
                  value={editData.phone}
                  onChangeText={v => setEditData(p => ({...p, phone: v}))}
                  keyboardType="phone-pad"
                  placeholder="+34 600 000 000"
                />
              </View>
              <View>
                <Text style={[styles.fieldLabel, { marginBottom: 6, fontFamily: 'Inter_700Bold' }]}>Ubicación</Text>
                <UIInput
                  iconLeft={<MapPin />}
                  value={editData.location}
                  onChangeText={v => setEditData(p => ({...p, location: v}))}
                  placeholder="Ciudad, país"
                />
              </View>
              <View>
                <Text style={[styles.fieldLabel, { marginBottom: 6, fontFamily: 'Inter_700Bold' }]}>Biografía</Text>
                <UIInput
                  value={editData.bio}
                  onChangeText={v => setEditData(p => ({...p, bio: v}))}
                  multiline
                  numberOfLines={4}
                  placeholder="Cuéntanos sobre ti..."
                />
              </View>
              {user?.role === 'artista' && (
                <View>
                  <Text style={[styles.fieldLabel, { marginBottom: 6, fontFamily: 'Inter_700Bold' }]}>
                    Géneros (separados por coma)
                  </Text>
                  <UIInput
                    iconLeft={<Music2 />}
                    value={editData.genres}
                    onChangeText={v => setEditData(p => ({...p, genres: v}))}
                    placeholder="Rock, Indie, Pop..."
                  />
                </View>
              )}
            </View>
          ) : (
            <View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{user?.email}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Teléfono</Text>
                <Text style={styles.infoValue}>{user?.phone || '—'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Ubicación</Text>
                <Text style={styles.infoValue}>{user?.location || '—'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Bio</Text>
                <Text style={[styles.infoValue, styles.bioValue]}>{user?.bio || '—'}</Text>
              </View>
              {user?.role === 'artista' && parseGenres(user?.genres).length > 0 && (
                <View style={[styles.genresRow, { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }]}>
                  {parseGenres(user.genres).map(g => (
                    <UIBadge key={g} tone="brand">{g}</UIBadge>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        {/* MURO: artista → media | promotor → sus eventos */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: themeColors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                {user?.role === 'artista'
                  ? <Music2 size={14} color={themeColors.brand} />
                  : <Calendar size={14} color={themeColors.brand} />}
              </View>
              <Text style={[styles.cardTitle, { fontFamily: 'Inter_700Bold' }]}>
                {user?.role === 'artista' ? 'Mi muro' : 'Mis eventos'}
              </Text>
            </View>
            {user?.role === 'artista' && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[styles.addBtn, { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: reorderMode ? themeColors.warning : themeColors.brandSoft }]}
                  onPress={() => setReorderMode(!reorderMode)}
                >
                  <GripVertical size={14} color={reorderMode ? '#fff' : themeColors.brand} />
                  <Text style={[styles.addBtnText, { fontFamily: 'Inter_700Bold', color: reorderMode ? '#fff' : themeColors.brand }]}>
                    {reorderMode ? 'Guardar' : 'Reordenar'}
                  </Text>
                </TouchableOpacity>
                {!reorderMode && (
                  <TouchableOpacity style={[styles.addBtn, { flexDirection: 'row', alignItems: 'center', gap: 4 }]} onPress={openSheet}>
                    <Plus size={14} color="#fff" />
                    <Text style={[styles.addBtnText, { fontFamily: 'Inter_700Bold' }]}>Añadir</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            {user?.role === 'promotor' && (
              <TouchableOpacity
                style={[styles.addBtn, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}
                onPress={() => navigation.navigate('CreateEvent')}
              >
                <Plus size={14} color="#fff" />
                <Text style={[styles.addBtnText, { fontFamily: 'Inter_700Bold' }]}>Crear evento</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingContent ? (
            <ActivityIndicator color="#285A48" style={{ marginVertical: 20 }} />
          ) : user?.role === 'artista' ? (
            mediaItems.length === 0 ? (
              <View style={styles.emptyMuro}>
                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: themeColors.brandSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <Music2 size={24} color={themeColors.brand} />
                </View>
                <Text style={[styles.emptyMuroText, { fontFamily: 'Inter_700Bold' }]}>Tu muro está vacío</Text>
                <Text style={[styles.emptyMuroSub, { fontFamily: 'Inter_500Medium' }]}>Sube fotos, vídeos o audios para que los promotores te descubran.</Text>
              </View>
            ) : (
              mediaItems.map((item, index) => (
                <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {reorderMode && (
                    <View style={{ flexDirection: 'column', marginRight: 4 }}>
                      <TouchableOpacity
                        onPress={() => moveItem(index, -1)}
                        disabled={index === 0}
                        style={{ padding: 4, opacity: index === 0 ? 0.3 : 1 }}
                      >
                        <ArrowUp size={16} color={themeColors.brand} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => moveItem(index, 1)}
                        disabled={index === mediaItems.length - 1}
                        style={{ padding: 4, opacity: index === mediaItems.length - 1 ? 0.3 : 1 }}
                      >
                        <ArrowDown size={16} color={themeColors.brand} />
                      </TouchableOpacity>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <MediaWallItem
                      item={item}
                      styles={styles}
                      formatDate={formatDate}
                      themeColors={themeColors}
                    />
                  </View>
                </View>
              ))
            )
          ) : (
            promotorEvents.length === 0 ? (
              <View style={styles.emptyMuro}>
                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: themeColors.brandSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <Calendar size={24} color={themeColors.brand} />
                </View>
                <Text style={[styles.emptyMuroText, { fontFamily: 'Inter_700Bold' }]}>No tienes eventos activos</Text>
                <Text style={[styles.emptyMuroSub, { fontFamily: 'Inter_500Medium' }]}>Los eventos que crees aparecerán aquí.</Text>
              </View>
            ) : (
              promotorEvents.map(ev => (
                <TouchableOpacity
                  key={ev.id}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('EventDetail', { eventId: ev.id })}
                  style={styles.eventCard}
                >
                  {ev.image_url ? (
                    <Image
                      source={{ uri: ev.image_url }}
                      style={{ width: '100%', height: 140, borderRadius: 12, marginBottom: 8, backgroundColor: themeColors.surfaceAlt }}
                      resizeMode="cover"
                    />
                  ) : null}
                  <View style={styles.eventCardHeader}>
                    <Text style={[styles.eventCardName, { fontFamily: 'Inter_700Bold' }]}>{ev.name}</Text>
                    <UIBadge tone={ev.status === 'active' ? 'success' : 'neutral'}>
                      {ev.status === 'active' ? 'Activo' : ev.status}
                    </UIBadge>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 4, marginTop: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Calendar size={11} color={themeColors.textMuted} />
                      <Text style={[styles.eventCardMeta, { fontFamily: 'Inter_500Medium' }]}>{formatDate(ev.date)}</Text>
                    </View>
                    {ev.location ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <MapPin size={11} color={themeColors.textMuted} />
                        <Text style={[styles.eventCardMeta, { fontFamily: 'Inter_500Medium' }]} numberOfLines={1}>{ev.location}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 4, marginTop: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Wallet size={11} color={themeColors.textMuted} />
                      <Text style={[styles.eventCardMeta, { fontFamily: 'Inter_500Medium' }]}>
                        {ev.budget ? Number(ev.budget).toLocaleString('es-ES') + ' €' : 'Sin presupuesto'}
                      </Text>
                    </View>
                    {ev.capacity ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Users size={11} color={themeColors.textMuted} />
                        <Text style={[styles.eventCardMeta, { fontFamily: 'Inter_500Medium' }]}>{ev.capacity} plazas</Text>
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))
            )
          )}
        </View>

        {/* MIS POSTULACIONES (solo artista) */}
        {user?.role === 'artista' && (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: themeColors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                <InboxIcon size={14} color={themeColors.brand} />
              </View>
              <Text style={[styles.cardTitle, { fontFamily: 'Inter_700Bold' }]}>
                Mis postulaciones{myApplications.length > 0 ? ` (${myApplications.length})` : ''}
              </Text>
            </View>
            {loadingContent ? (
              <ActivityIndicator color="#285A48" style={{ marginVertical: 16 }} />
            ) : myApplications.length === 0 ? (
              <View style={styles.emptyMuro}>
                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: themeColors.brandSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <FileText size={24} color={themeColors.brand} />
                </View>
                <Text style={[styles.emptyMuroText, { fontFamily: 'Inter_700Bold' }]}>Sin postulaciones aún</Text>
                <Text style={[styles.emptyMuroSub, { fontFamily: 'Inter_500Medium' }]}>Cuando te postules a eventos aparecerán aquí.</Text>
              </View>
            ) : (
              <>
              {[...myApplications]
                .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0) || b.id - a.id)
                .slice(0, showAllApps ? undefined : 3)
                .map(app => {
                const statusMap = {
                  accepted: { tone: 'success', Icon: Check,  label: 'Aceptado' },
                  rejected: { tone: 'danger',  Icon: X,      label: 'Rechazado' },
                  pending:  { tone: 'warning', Icon: Clock,  label: 'Pendiente' },
                };
                const sc = statusMap[app.status] || statusMap.pending;
                return (
                  <View key={app.id} style={styles.appItem}>
                    <View style={styles.appItemTop}>
                      <Text style={[styles.appEventName, { fontFamily: 'Inter_700Bold' }]} numberOfLines={1}>
                        {app.event?.name || 'Evento'}
                      </Text>
                      <UIBadge tone={sc.tone}>
                        <sc.Icon size={11} />
                        <Text style={{ fontFamily: 'Inter_700Bold', marginLeft: 2, fontSize: 11 }}>{sc.label}</Text>
                      </UIBadge>
                    </View>
                    {app.event?.date && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Calendar size={11} color={themeColors.textMuted} />
                          <Text style={[styles.appEventMeta, { fontFamily: 'Inter_500Medium' }]}>{formatDate(app.event.date)}</Text>
                        </View>
                        {app.event?.location ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <MapPin size={11} color={themeColors.textMuted} />
                            <Text style={[styles.appEventMeta, { fontFamily: 'Inter_500Medium' }]} numberOfLines={1}>{app.event.location}</Text>
                          </View>
                        ) : null}
                      </View>
                    )}
                  </View>
                );
              })}
              {myApplications.length > 3 && (
                <TouchableOpacity
                  onPress={() => setShowAllApps(v => !v)}
                  activeOpacity={0.7}
                  style={{
                    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                    marginTop: 8, paddingVertical: 10,
                    borderTopWidth: 0.5, borderTopColor: themeColors.divider,
                  }}
                >
                  <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 13, color: themeColors.brand }}>
                    {showAllApps ? 'Ver menos' : `Ver todas (${myApplications.length})`}
                  </Text>
                  {showAllApps
                    ? <ChevronUp size={16} color={themeColors.brand} />
                    : <ChevronDown size={16} color={themeColors.brand} />}
                </TouchableOpacity>
              )}
              </>
            )}
          </View>
        )}

        {/* ACCIONES — estilo unificado */}
        <View style={{ marginTop: 8 }}>
          <ActionRow
            tone="brand"
            icon={<Heart />}
            title="Siguiendo"
            subtitle={favoritesCount > 0
              ? `Sigues a ${favoritesCount} ${favoritesCount === 1 ? 'artista o evento' : 'artistas y eventos'}`
              : 'Sigue artistas y eventos para verlos aquí'}
            badge={favoritesCount > 0 ? favoritesCount : null}
            onPress={() => navigation.navigate('Favorites')}
            themeColors={themeColors}
            themeSpacing={themeSpacing}
          />
          <ActionRow
            tone="brand"
            icon={<Bookmark />}
            title="Guardados"
            subtitle="Publicaciones y eventos que has guardado"
            onPress={() => navigation.navigate('SavedPosts')}
            themeColors={themeColors}
            themeSpacing={themeSpacing}
          />
          <ActionRow
            tone="brand"
            icon={<BadgeCheck />}
            title="Tienda de Decoraciones"
            subtitle="Frames de avatar y badges"
            onPress={() => navigation.navigate('Badges')}
            themeColors={themeColors}
            themeSpacing={themeSpacing}
          />
          <ActionRow
            tone="warning"
            icon={<Star />}
            title="Valoraciones pendientes"
            subtitle={pendingReviewsCount > 0
              ? `Tienes ${pendingReviewsCount} ${pendingReviewsCount === 1 ? 'valoración' : 'valoraciones'} por hacer`
              : 'No tienes valoraciones pendientes'}
            badge={pendingReviewsCount > 0 ? pendingReviewsCount : null}
            onPress={() => navigation.navigate('PendingReviews')}
            themeColors={themeColors}
            themeSpacing={themeSpacing}
          />
          <ActionRow
            tone="neutral"
            icon={<SettingsIcon />}
            title="Ajustes"
            subtitle="Apariencia, tema y cuenta"
            onPress={() => navigation.navigate('Settings')}
            themeColors={themeColors}
            themeSpacing={themeSpacing}
          />
          <ActionRow
            tone="danger"
            icon={<LogOut />}
            title="Cerrar sesión"
            onPress={handleLogout}
            themeColors={themeColors}
            themeSpacing={themeSpacing}
          />
        </View>

        <View style={{ height: 40 }} />
      </View>

      {/* MODAL AÑADIR MEDIA - bottom sheet con swipe */}
      <Modal visible={showAddModal} transparent animationType="none" onRequestClose={closeSheet} statusBarTranslucent>
        <View style={styles.modalRoot}>
          {/* Overlay oscuro */}
          <TouchableOpacity style={StyleSheet.absoluteFillObject} activeOpacity={1} onPress={closeSheet} />

          {/* Sheet animado */}
          <Animated.View style={[
            styles.modalBox,
            { backgroundColor: themeColors.surface, transform: [{ translateY: sheetY }] },
          ]}>

            {/* Zona handle con PanResponder */}
            <View style={styles.sheetHandleArea} collapsable={false} {...panResponder.panHandlers}>
              <View style={[styles.sheetHandle, { backgroundColor: themeColors.border }]} />
              <Text style={[styles.modalTitle, { fontFamily: 'Inter_800ExtraBold', color: themeColors.text }]}>Añadir al muro</Text>
              <Text style={[styles.modalSubtitle, { fontFamily: 'Inter_500Medium', color: themeColors.textMuted }]}>
                Comparte fotos, vídeos o audio con el mundo
              </Text>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: themeSpacing.lg, paddingBottom: themeSpacing.lg, gap: themeSpacing.md }}
            >
              {/* Tipo */}
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {[
                  { k: 'photo', Icon: ImageIcon, label: 'Foto' },
                  { k: 'video', Icon: Film,      label: 'Vídeo' },
                  { k: 'audio', Icon: Headphones, label: 'Audio' },
                ].map(t => (
                  <UIChip
                    key={t.k}
                    label={t.label}
                    leadingIcon={<t.Icon />}
                    selected={newType === t.k}
                    onPress={() => {
                      if (t.k !== newType) {
                        setNewType(t.k);
                        setSelectedFile(null);
                        unloadPreviewSound();
                      }
                    }}
                  />
                ))}
              </View>

              {/* Selector de archivo + previsualización */}
              <View>
                <Text style={[styles.fieldLabel, { marginBottom: 6, fontFamily: 'Inter_700Bold' }]}>Archivo *</Text>
                {!selectedFile ? (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={pickFile}
                    style={{
                      paddingVertical: themeSpacing.xl,
                      paddingHorizontal: themeSpacing.md,
                      borderRadius: 12,
                      borderWidth: 2,
                      borderStyle: 'dashed',
                      borderColor: themeColors.border,
                      backgroundColor: themeColors.surfaceAlt,
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <View style={{
                      width: 48, height: 48, borderRadius: 24,
                      backgroundColor: themeColors.brandSoft,
                      alignItems: 'center', justifyContent: 'center', marginBottom: 6,
                    }}>
                      <MediaIcon type={newType} size={22} color={themeColors.brand} />
                    </View>
                    <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: themeColors.text, textAlign: 'center' }}>
                      {newType === 'photo' ? 'Selecciona una foto de tu galería' :
                       newType === 'video' ? 'Selecciona un vídeo de tu galería' :
                       'Selecciona un archivo de audio'}
                    </Text>
                    <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: themeColors.textMuted }}>
                      Pulsa para abrir el selector
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ gap: 8 }}>
                    {newType === 'photo' && (
                      <Image
                        source={{ uri: selectedFile.uri }}
                        style={{ width: '100%', height: 180, borderRadius: 12, backgroundColor: themeColors.surfaceAlt }}
                        resizeMode="cover"
                      />
                    )}
                    {newType === 'video' && (
                      <MediaVideo
                        uri={selectedFile.uri}
                        style={{ width: '100%', height: 180, borderRadius: 12, backgroundColor: themeColors.surfaceAlt }}
                      />
                    )}
                    {newType === 'audio' && (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={togglePreviewSound}
                        style={{
                          flexDirection: 'row', alignItems: 'center', gap: themeSpacing.sm,
                          padding: themeSpacing.md,
                          borderRadius: 12,
                          backgroundColor: themeColors.brandSoft,
                        }}
                      >
                        <View style={{
                          width: 44, height: 44, borderRadius: 22,
                          backgroundColor: themeColors.brand,
                          alignItems: 'center', justifyContent: 'center',
                        }}>
                          {previewPlaying
                            ? <Pause size={20} color="#fff" fill="#fff" />
                            : <Play size={20} color="#fff" fill="#fff" />}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 14, color: themeColors.text }} numberOfLines={1}>
                            {selectedFile.name}
                          </Text>
                          <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: themeColors.textMuted }}>
                            {previewPlaying ? 'Reproduciendo…' : 'Toca para reproducir'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    )}

                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: themeSpacing.sm,
                      paddingTop: 4,
                    }}>
                      <Text
                        style={{ flex: 1, fontFamily: 'Inter_500Medium', fontSize: 12, color: themeColors.textMuted }}
                        numberOfLines={1}
                      >
                        {selectedFile.name}
                      </Text>
                      <UIButton variant="outline" size="sm" iconLeft={<Pencil />} onPress={pickFile}>
                        Cambiar
                      </UIButton>
                      <UIButton
                        variant="ghost"
                        size="sm"
                        iconLeft={<X />}
                        onPress={() => { setSelectedFile(null); unloadPreviewSound(); }}
                        style={{ borderWidth: 1, borderColor: themeColors.dangerSoft }}
                      >
                        <Text style={{ color: themeColors.danger, fontFamily: 'Inter_700Bold', fontSize: 13 }}>Quitar</Text>
                      </UIButton>
                    </View>
                  </View>
                )}
              </View>

              {/* Título */}
              <View>
                <Text style={[styles.fieldLabel, { marginBottom: 6, fontFamily: 'Inter_700Bold' }]}>Título *</Text>
                <UIInput
                  value={newTitle}
                  onChangeText={setNewTitle}
                  placeholder="Nombre del contenido"
                  returnKeyType="next"
                />
              </View>

              {/* Descripción */}
              <View>
                <Text style={[styles.fieldLabel, { marginBottom: 6, fontFamily: 'Inter_700Bold' }]}>Descripción</Text>
                <UIInput
                  value={newDesc}
                  onChangeText={setNewDesc}
                  placeholder="Descripción opcional..."
                  multiline
                  numberOfLines={3}
                />
              </View>

              {/* Botones */}
              <View style={{ flexDirection: 'row', gap: themeSpacing.sm, marginTop: themeSpacing.sm }}>
                <UIButton variant="ghost" style={{ flex: 1 }} onPress={closeSheet}>
                  Cancelar
                </UIButton>
                <UIButton
                  variant="primary"
                  style={{ flex: 1 }}
                  iconLeft={<Upload />}
                  loading={uploadingMedia}
                  disabled={uploadingMedia || !selectedFile}
                  onPress={handleAddMedia}
                >
                  Subir al muro
                </UIButton>
              </View>
            </ScrollView>

            {/* Safe area bottom */}
            <View style={{ height: 24 }} />
          </Animated.View>
        </View>
      </Modal>

    </ScrollView>
    </View>
  );
};

/**
 * Genera los estilos del ProfileScreen a partir del theme actual,
 * de modo que toda la pantalla siga el modo claro/oscuro y los tokens del sistema de diseño.
 */
const makeStyles = (c, s, r) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.bg },
  content: { padding: s.lg },

  // HEADER (banner brand con portada + avatar)
  header: {
    backgroundColor: c.brand,
    paddingTop: 64,
    paddingBottom: s['2xl'],
    alignItems: 'center',
    gap: s.sm,
    position: 'relative',
  },
  coverWrap: { position: 'absolute', top: 0, left: 0, right: 0, height: 150 },
  coverImage: { width: '100%', height: '100%' },
  coverPlaceholder: { width: '100%', height: '100%', backgroundColor: c.brandHover },
  coverOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.35)' },
  coverLoading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' },
  coverEditChip: {
    position: 'absolute',
    top: 56,
    right: s.md,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: s.md,
    paddingVertical: 6,
    borderRadius: r.md,
  },
  coverEditChipText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  avatarImage: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: c.surface,
    backgroundColor: c.surface,
  },
  backBtn: {
    position: 'absolute',
    top: 56,
    left: s.lg,
    paddingHorizontal: s.md,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: r.xl,
  },
  backBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  avatarWrapper: { position: 'relative', marginBottom: 4 },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 3,
    borderColor: c.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '800' },
  avatarEditBtn: {
    position: 'absolute',
    bottom: 0,
    right: -4,
    backgroundColor: c.surface,
    borderRadius: 12,
    width: 26,
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.border,
  },
  avatarEditText: { fontSize: 12 },
  userName: { fontSize: 22, fontWeight: '800', color: '#fff' },
  roleBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: s.md,
    paddingVertical: 4,
    borderRadius: r.xl,
  },
  roleText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  verifiedBadge: {
    backgroundColor: c.success,
    paddingHorizontal: s.md,
    paddingVertical: 3,
    borderRadius: r.xl,
  },
  verifiedText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  // CARDS
  card: {
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: s.lg,
    marginBottom: s.lg,
    borderWidth: 1,
    borderColor: c.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: s.md,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: c.text },

  // BOTONES EDITAR / GUARDAR / CANCELAR
  editBtn: {
    backgroundColor: c.brandSoft,
    paddingHorizontal: s.md,
    paddingVertical: 6,
    borderRadius: r.xl,
  },
  editBtnText: { color: c.brandSoftFg, fontSize: 13, fontWeight: '700' },
  editActions: { flexDirection: 'row', gap: s.sm },
  cancelBtn: {
    backgroundColor: c.surfaceAlt,
    paddingHorizontal: s.md,
    paddingVertical: 6,
    borderRadius: r.xl,
  },
  cancelBtnText: { color: c.textMuted, fontSize: 13, fontWeight: '600' },
  saveBtn: {
    backgroundColor: c.brand,
    paddingHorizontal: s.md,
    paddingVertical: 6,
    borderRadius: r.xl,
    minWidth: 70,
    alignItems: 'center',
  },
  saveBtnText: { color: c.textOnBrand, fontSize: 13, fontWeight: '700' },

  // FORMULARIO EDICIÓN
  editForm: { gap: 4 },
  fieldLabel: { fontSize: 12, color: c.textMuted, fontWeight: '600', marginTop: 10, marginBottom: 4 },
  fieldInput: {
    backgroundColor: c.surfaceAlt,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: r.sm,
    paddingHorizontal: s.md,
    paddingVertical: 10,
    fontSize: 14,
    color: c.text,
  },
  fieldTextArea: { height: 90, textAlignVertical: 'top' },

  // FILAS INFO
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 9,
    borderBottomWidth: 0.5,
    borderBottomColor: c.divider,
  },
  infoLabel: { fontSize: 13, color: c.textMuted, fontWeight: '500', flex: 1 },
  infoValue: { fontSize: 13, color: c.text, fontWeight: '600', flex: 2, textAlign: 'right' },
  bioValue: { textAlign: 'right', lineHeight: 18 },

  // GÉNEROS
  genresRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  genreChip: { paddingHorizontal: s.md, paddingVertical: 4, borderRadius: r.xl },
  genreChipText: { fontSize: 12, fontWeight: '600' },

  // MURO MEDIA
  addBtn: {
    backgroundColor: c.brandSoft,
    paddingHorizontal: s.md,
    paddingVertical: 6,
    borderRadius: r.xl,
  },
  addBtnText: { color: c.brandSoftFg, fontSize: 13, fontWeight: '700' },
  emptyMuro: { alignItems: 'center', paddingVertical: 24 },
  emptyMuroIcon: { fontSize: 36, marginBottom: 8 },
  emptyMuroText: { fontSize: 15, fontWeight: '700', color: c.text, marginBottom: 4 },
  emptyMuroSub: { fontSize: 13, color: c.textMuted, textAlign: 'center' },
  mediaCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: s.md,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: c.divider,
  },
  mediaIconBox: {
    width: 44,
    height: 44,
    borderRadius: r.md,
    backgroundColor: c.brandSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaIcon: { fontSize: 22 },
  mediaInfo: { flex: 1 },
  mediaTitle: { fontSize: 14, fontWeight: '700', color: c.text, marginBottom: 2 },
  mediaDesc: { fontSize: 12, color: c.textMuted, marginBottom: 2 },
  mediaDate: { fontSize: 11, color: c.textMuted },

  // MURO v2 - tarjeta con miniatura
  mediaCardV2: {
    backgroundColor: c.surface,
    borderRadius: r.lg,
    overflow: 'hidden',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: c.border,
  },
  mediaThumb: { width: '100%', height: 220, backgroundColor: c.bgInverted },
  mediaThumbPlaceholder: {
    width: '100%',
    height: 140,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaThumbPlaceholderIcon: { fontSize: 36, marginBottom: 4 },
  mediaThumbPlaceholderText: { color: c.textMuted, fontSize: 12, fontWeight: '600' },
  mediaCardBody: { padding: s.md },
  mediaCardHeader: { flexDirection: 'row', alignItems: 'center', gap: s.sm, marginBottom: 4 },
  mediaCardEmoji: { fontSize: 18 },
  mediaAudioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s.md,
    paddingVertical: 18,
    paddingHorizontal: s.md,
    backgroundColor: c.brandSoft,
  },
  mediaAudioBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: c.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaAudioBtnText: { color: c.textOnBrand, fontSize: 18, fontWeight: '800' },
  mediaAudioLabel: { fontSize: 13, color: c.text, fontWeight: '600' },

  // SELECTOR DE ARCHIVO en modal
  filePickBox: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: c.borderStrong,
    borderRadius: r.lg,
    paddingVertical: 24,
    paddingHorizontal: s.lg,
    alignItems: 'center',
    backgroundColor: c.surfaceAlt,
    marginBottom: 4,
  },
  filePickIcon: { fontSize: 36, marginBottom: 8 },
  filePickText: { fontSize: 14, fontWeight: '700', color: c.text, textAlign: 'center', marginBottom: 4 },
  filePickHint: { fontSize: 12, color: c.textMuted },

  filePreviewBox: {
    borderRadius: r.lg,
    overflow: 'hidden',
    backgroundColor: c.surfaceAlt,
    borderWidth: 1,
    borderColor: c.border,
    marginBottom: 4,
  },
  filePreviewImage: { width: '100%', height: 200, backgroundColor: c.bgInverted },
  filePreviewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    gap: s.sm,
  },
  filePreviewName: { flex: 1, fontSize: 12, color: c.text, fontWeight: '600' },
  filePreviewBtn: {
    paddingVertical: 6,
    paddingHorizontal: s.md,
    borderRadius: r.sm,
    backgroundColor: c.surfaceHover,
  },
  filePreviewBtnText: { fontSize: 12, fontWeight: '700', color: c.text },
  filePreviewBtnDanger: { backgroundColor: c.dangerSoft },

  audioPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s.md,
    paddingVertical: 16,
    paddingHorizontal: s.md,
    backgroundColor: c.brandSoft,
  },
  audioPreviewIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioPreviewIconText: { color: c.textOnBrand, fontSize: 18, fontWeight: '800' },
  audioPreviewName: { fontSize: 13, fontWeight: '700', color: c.text },
  audioPreviewHint: { fontSize: 11, color: c.textMuted, marginTop: 2 },

  // EVENTOS PROMOTOR
  eventCard: {
    paddingVertical: s.md,
    borderBottomWidth: 0.5,
    borderBottomColor: c.divider,
  },
  eventCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  eventCardName: { fontSize: 14, fontWeight: '700', color: c.text, flex: 1, marginRight: 8 },
  eventCardMeta: { fontSize: 12, color: c.textMuted, marginTop: 2 },
  statusBadge: { paddingHorizontal: s.sm, paddingVertical: 3, borderRadius: r.xl },
  statusActive: { backgroundColor: c.successSoft },
  statusInactive: { backgroundColor: c.surfaceAlt },
  statusText: { fontSize: 11, fontWeight: '700', color: c.success },

  // POSTULACIONES ARTISTA
  appItem: {
    backgroundColor: c.surfaceAlt,
    borderRadius: r.sm,
    padding: s.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: c.border,
  },
  appItemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  appEventName: { fontSize: 14, fontWeight: '700', color: c.text, flex: 1, marginRight: 8 },
  appStatusBadge: { paddingHorizontal: s.sm, paddingVertical: 3, borderRadius: r.xl },
  appStatusText: { fontSize: 11, fontWeight: '700' },
  appEventMeta: { fontSize: 12, color: c.textMuted },

  // CERRAR SESIÓN
  logoutBtn: {
    backgroundColor: c.dangerSoft,
    borderRadius: r.lg,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  logoutBtnText: { color: c.danger, fontSize: 15, fontWeight: '700' },

  // VALORACIONES PENDIENTES (entrada al inbox)
  pendingReviewsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    paddingVertical: 14,
    paddingHorizontal: s.lg,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: c.warningSoft,
  },
  pendingReviewsLeft: { flexDirection: 'row', alignItems: 'center', gap: s.md, flex: 1 },
  pendingReviewsIcon: { fontSize: 26 },
  pendingReviewsTitle: { fontSize: 14, fontWeight: '800', color: c.text, marginBottom: 2 },
  pendingReviewsSub: { fontSize: 12, color: c.textMuted },
  pendingReviewsBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    paddingHorizontal: 8,
    backgroundColor: c.warning,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingReviewsBadgeText: { color: '#fff', fontWeight: '800', fontSize: 12 },

  // FAVORITOS (entrada en perfil)
  favoritesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    paddingVertical: 14,
    paddingHorizontal: s.lg,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: c.dangerSoft,
  },
  favoritesBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    paddingHorizontal: 8,
    backgroundColor: c.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoritesBadgeText: { color: '#fff', fontWeight: '800', fontSize: 12 },

  // MODAL BOTTOM SHEET
  modalRoot: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: c.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: s['2xl'],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 24,
  },
  sheetHandleArea: {
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 16,
  },
  sheetHandle: {
    width: 48,
    height: 5,
    borderRadius: 3,
    backgroundColor: c.borderStrong,
    marginBottom: 14,
  },
  modalTitle: { fontSize: 19, fontWeight: '800', color: c.text, textAlign: 'center', marginBottom: 4 },
  modalSubtitle: { fontSize: 13, color: c.textMuted, textAlign: 'center' },
  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 16, marginTop: 16 },
  typeChip: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: r.lg,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeChipActive: { backgroundColor: c.brandSoft, borderColor: c.brand },
  typeChipEmoji: { fontSize: 24 },
  typeChipText: { fontSize: 12, color: c.textMuted, fontWeight: '700' },
  typeChipTextActive: { color: c.brandSoftFg },
  sheetActions: {
    flexDirection: 'row',
    gap: s.md,
    marginTop: 24,
  },
  sheetCancelBtn: {
    flex: 1,
    backgroundColor: c.surfaceAlt,
    borderRadius: r.lg,
    paddingVertical: 15,
    alignItems: 'center',
  },
  sheetCancelText: { color: c.text, fontSize: 15, fontWeight: '700' },
  sheetConfirmBtn: {
    flex: 2,
    backgroundColor: c.brand,
    borderRadius: r.lg,
    paddingVertical: 15,
    alignItems: 'center',
  },
  sheetConfirmText: { color: c.textOnBrand, fontSize: 15, fontWeight: '700' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
});

export default ProfileScreen;
