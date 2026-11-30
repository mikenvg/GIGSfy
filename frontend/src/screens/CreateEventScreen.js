import React, { useState } from 'react';
import {
  View, ScrollView, ActivityIndicator, Alert, Image, TouchableOpacity,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import {
  ImagePlus, X as XIcon, Pencil, MapPin, Locate, Calendar, Clock,
  Wallet, Users, FileText, ListChecks, Tag, Save, PartyPopper,
} from 'lucide-react-native';
import { Screen, Header, Text, Card, Input, Button, Chip, Badge } from '../components/ui';
import { useTheme } from '../theme';
import { eventsAPI } from '../services/api';
import DateField from '../components/DateField';

const EVENT_TYPES = ['Festival', 'Concierto', 'Showcase'];

const SectionCard = ({ title, icon, children }) => {
  const { colors, spacing } = useTheme();
  return (
    <Card variant="elevated" padding="md">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
        {icon ? (
          <View style={{
            width: 32, height: 32, borderRadius: 16,
            backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center',
          }}>
            {React.cloneElement(icon, { size: 16, color: colors.brand })}
          </View>
        ) : null}
        <Text variant="h3">{title}</Text>
      </View>
      <View style={{ gap: spacing.md }}>{children}</View>
    </Card>
  );
};

const CreateEventScreen = ({ navigation, route }) => {
  const { colors, spacing, radii } = useTheme();
  const editingEvent = route?.params?.event || null;
  const isEditing = !!editingEvent;

  const [saving, setSaving] = useState(false);
  const [imageAsset, setImageAsset] = useState(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [existingImageUrl] = useState(editingEvent?.image_url || null);
  const [coords, setCoords] = useState(
    editingEvent?.latitude != null && editingEvent?.longitude != null
      ? { latitude: Number(editingEvent.latitude), longitude: Number(editingEvent.longitude) }
      : null
  );
  const [loadingCoords, setLoadingCoords] = useState(false);

  const [form, setForm] = useState({
    name: editingEvent?.name || '',
    type: editingEvent?.type || '',
    date: editingEvent?.date ? String(editingEvent.date).slice(0, 10) : '',
    time: editingEvent?.time || '',
    location: editingEvent?.location || '',
    description: editingEvent?.description || '',
    requirements: editingEvent?.requirements || '',
    budget: editingEvent?.budget != null ? String(editingEvent.budget) : '',
    capacity: editingEvent?.capacity != null ? String(editingEvent.capacity) : '',
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const useCurrentLocation = async () => {
    setLoadingCoords(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso denegado', 'Activa el acceso a la ubicación para usar esta función.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const next = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setCoords(next);
      if (!form.location.trim()) {
        try {
          const places = await Location.reverseGeocodeAsync(next);
          const p = places?.[0];
          if (p) {
            const text = [p.name || p.street, p.city || p.region].filter(Boolean).join(', ');
            if (text) set('location', text);
          }
        } catch {}
      }
      Alert.alert('Ubicación capturada', 'Las coordenadas se guardarán con el evento.');
    } catch (e) {
      Alert.alert('Error', e?.message || 'No se pudo obtener la ubicación.');
    } finally {
      setLoadingCoords(false);
    }
  };

  const pickImage = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permiso necesario', 'Necesitamos acceso a tus fotos para añadir una imagen al evento.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.85,
      });
      if (!result.canceled && result.assets?.[0]) {
        setImageAsset(result.assets[0]);
        setRemoveExistingImage(false);
      }
    } catch (e) {
      Alert.alert('Error', e?.message || 'No se pudo abrir el selector de imágenes.');
    }
  };

  const validate = () => {
    if (!form.name.trim()) return 'El nombre del evento es obligatorio.';
    if (!form.type) return 'Selecciona el tipo de evento.';
    if (!form.date.trim()) return 'La fecha es obligatoria.';
    if (!form.location.trim()) return 'La ubicación es obligatoria. Formato: Sala, Ciudad';
    if (!form.description.trim()) return 'La descripción es obligatoria.';
    return null;
  };

  const handleSubmit = async () => {
    const error = validate();
    if (error) { Alert.alert('Campos incompletos', error); return; }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        date: form.date.trim(),
        time: form.time.trim() || '00:00',
        location: form.location.trim(),
        description: form.description.trim(),
      };
      payload.requirements = form.requirements.trim() || '';
      payload.budget = form.budget ? parseFloat(form.budget) : '';
      payload.capacity = form.capacity ? parseInt(form.capacity, 10) : '';
      if (coords) {
        payload.latitude = coords.latitude;
        payload.longitude = coords.longitude;
      }

      let response;
      if (isEditing) {
        if (removeExistingImage && !imageAsset) payload._removeImage = true;
        response = await eventsAPI.updateEvent(editingEvent.id, payload, imageAsset);
      } else {
        if (!payload.requirements) delete payload.requirements;
        if (payload.budget === '') delete payload.budget;
        if (payload.capacity === '') delete payload.capacity;
        response = await eventsAPI.createEvent(payload, imageAsset);
      }

      if (response?.success) {
        Alert.alert(
          isEditing ? '¡Evento actualizado!' : '¡Evento creado!',
          isEditing ? 'Los cambios se han guardado.' : 'Tu evento ya está publicado.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } else {
        Alert.alert('Error', response?.message || 'No se pudo guardar el evento.');
      }
    } catch (e) {
      const msg = e?.errors ? Object.values(e.errors).flat().join('\n') : (e?.message || 'No se pudo guardar el evento.');
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  const showImage = imageAsset || (existingImageUrl && !removeExistingImage);
  const imageUri = imageAsset?.uri || existingImageUrl;

  return (
    <Screen>
      <Header
        title={isEditing ? 'Editar evento' : 'Nuevo evento'}
        showBack
        onBack={() => navigation.goBack()}
        right={
          <Button
            size="sm"
            variant="primary"
            loading={saving}
            onPress={handleSubmit}
          >
            {isEditing ? 'Guardar' : 'Publicar'}
          </Button>
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Imagen de portada */}
        <SectionCard title="Imagen de portada" icon={<ImagePlus />}>
          {showImage ? (
            <View>
              <Image
                source={{ uri: imageUri }}
                style={{
                  width: '100%', height: 180, borderRadius: 12,
                  backgroundColor: colors.surfaceAlt,
                }}
                resizeMode="cover"
              />
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={<Pencil />}
                  onPress={pickImage}
                  style={{ flex: 1 }}
                >
                  Cambiar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  iconLeft={<XIcon />}
                  onPress={() => {
                    setImageAsset(null);
                    if (existingImageUrl) setRemoveExistingImage(true);
                  }}
                  style={{ flex: 1, borderWidth: 1, borderColor: colors.dangerSoft }}
                >
                  <Text style={{ color: colors.danger, fontFamily: 'Inter_700Bold' }}>Quitar</Text>
                </Button>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={pickImage}
              style={{
                height: 160,
                borderRadius: 12,
                borderWidth: 2,
                borderStyle: 'dashed',
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: spacing.md,
                gap: 6,
              }}
            >
              <View style={{
                width: 44, height: 44, borderRadius: 22,
                backgroundColor: colors.brandSoft,
                alignItems: 'center', justifyContent: 'center',
                marginBottom: 6,
              }}>
                <ImagePlus size={20} color={colors.brand} />
              </View>
              <Text variant="bodyStr">Toca para añadir una imagen</Text>
              <Text variant="caption" tone="muted">JPG / PNG / WEBP · máx. 5 MB</Text>
            </TouchableOpacity>
          )}
        </SectionCard>

        {/* Tipo */}
        <SectionCard title="Tipo de evento" icon={<Tag />}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {EVENT_TYPES.map(t => (
              <Chip
                key={t}
                label={t}
                selected={form.type === t}
                onPress={() => set('type', t)}
              />
            ))}
          </View>
        </SectionCard>

        {/* Información básica */}
        <SectionCard title="Información básica" icon={<FileText />}>
          <View>
            <Text variant="overline" tone="muted" style={{ marginBottom: 6 }}>Nombre del evento *</Text>
            <Input
              placeholder="Ej: Festival de Jazz 2025"
              value={form.name}
              onChangeText={v => set('name', v)}
            />
          </View>

          <View>
            <Text variant="overline" tone="muted" style={{ marginBottom: 6 }}>Descripción *</Text>
            <Input
              placeholder="Describe el evento, ambiente, estilo musical..."
              value={form.description}
              onChangeText={v => set('description', v)}
              multiline
              numberOfLines={4}
            />
          </View>

          <View>
            <Text variant="overline" tone="muted" style={{ marginBottom: 6 }}>Requisitos para artistas</Text>
            <Input
              iconLeft={<ListChecks />}
              placeholder="Ej: Experiencia mínima 2 años, equipo propio..."
              value={form.requirements}
              onChangeText={v => set('requirements', v)}
              multiline
              numberOfLines={3}
            />
          </View>
        </SectionCard>

        {/* Fecha y lugar */}
        <SectionCard title="Fecha y lugar" icon={<Calendar />}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Text variant="overline" tone="muted" style={{ marginBottom: 6 }}>Fecha *</Text>
              <DateField
                value={form.date}
                onChange={v => set('date', v)}
                placeholder="Selecciona la fecha"
                minimumDate={new Date(Date.now() + 86400000)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="overline" tone="muted" style={{ marginBottom: 6 }}>Hora</Text>
              <DateField
                mode="time"
                iconLeft="🕐"
                value={form.time}
                onChange={v => set('time', v)}
                placeholder="--:--"
              />
            </View>
          </View>

          <View>
            <Text variant="overline" tone="muted" style={{ marginBottom: 6 }}>Ubicación * (Sala, Ciudad)</Text>
            <Input
              iconLeft={<MapPin />}
              placeholder="Sala Razzmatazz, Barcelona"
              value={form.location}
              onChangeText={v => set('location', v)}
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={useCurrentLocation}
            disabled={loadingCoords}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              paddingVertical: 12,
              borderRadius: radii.md,
              backgroundColor: colors.brandSoft,
            }}
          >
            {loadingCoords ? (
              <ActivityIndicator color={colors.brand} size="small" />
            ) : (
              <>
                <Locate size={16} color={colors.brand} />
                <Text style={{ color: colors.brand, fontFamily: 'Inter_700Bold', fontSize: 13 }}>
                  {coords
                    ? `Coordenadas guardadas (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`
                    : 'Usar mi ubicación actual'}
                </Text>
              </>
            )}
          </TouchableOpacity>
          {coords ? (
            <TouchableOpacity onPress={() => setCoords(null)} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
              <Text variant="caption" tone="danger" style={{ fontFamily: 'Inter_700Bold' }}>Quitar coordenadas</Text>
            </TouchableOpacity>
          ) : null}
        </SectionCard>

        {/* Económico */}
        <SectionCard title="Datos económicos" icon={<Wallet />}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Text variant="overline" tone="muted" style={{ marginBottom: 6 }}>Caché (€)</Text>
              <Input
                placeholder="500"
                value={form.budget}
                onChangeText={v => set('budget', v)}
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="overline" tone="muted" style={{ marginBottom: 6 }}>Plazas artistas</Text>
              <Input
                iconLeft={<Users />}
                placeholder="3"
                value={form.capacity}
                onChangeText={v => set('capacity', v)}
                keyboardType="numeric"
              />
            </View>
          </View>
        </SectionCard>

        <Button
          variant="primary"
          fullWidth
          loading={saving}
          iconLeft={isEditing ? <Save /> : <PartyPopper />}
          onPress={handleSubmit}
        >
          {isEditing ? 'Guardar cambios' : 'Publicar evento'}
        </Button>
      </ScrollView>
    </Screen>
  );
};

export default CreateEventScreen;
