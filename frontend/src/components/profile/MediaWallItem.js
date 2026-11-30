import React from 'react';
import { View, Text, Image, TouchableOpacity, Alert } from 'react-native';
import MediaVideo from '../MediaVideo';
import useAudioToggle from '../../hooks/useAudioToggle';
import { Play, Pause } from 'lucide-react-native';
import { resolveMediaUrl } from '../../config/env';
import MediaIcon from './MediaIcon';

const resolveUrl = (item) => resolveMediaUrl(item?.file_url, item?.file_path);

/**
 * Tarjeta del muro de contenido: renderiza foto, vídeo o audio según el tipo.
 * Gestiona su propia reproducción de audio y limpia el recurso al desmontar.
 */
const MediaWallItem = ({ item, styles, formatDate, themeColors }) => {
  const url = resolveUrl(item);
  const { playing: audioPlaying, toggle } = useAudioToggle();

  const toggleAudio = async () => {
    if (!url) return;
    try {
      await toggle(url);
    } catch {
      Alert.alert('Error', 'No se pudo reproducir el audio.');
    }
  };

  return (
    <View style={styles.mediaCardV2}>
      {item.type === 'photo' && url && (
        <Image source={{ uri: url }} style={styles.mediaThumb} resizeMode="cover" />
      )}
      {item.type === 'video' && url && (
        <MediaVideo uri={url} style={styles.mediaThumb} />
      )}
      {item.type === 'audio' && (
        <TouchableOpacity
          style={[styles.mediaAudioRow, { backgroundColor: themeColors.brandSoft }]}
          onPress={toggleAudio}
          activeOpacity={0.8}
        >
          <View style={[styles.mediaAudioBtn, { backgroundColor: themeColors.brand }]}>
            {audioPlaying
              ? <Pause size={20} color="#fff" fill="#fff" />
              : <Play size={20} color="#fff" fill="#fff" />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.mediaAudioLabel, { color: themeColors.text, fontFamily: 'Inter_700Bold' }]}>
              {audioPlaying ? 'Reproduciendo…' : 'Toca para reproducir'}
            </Text>
          </View>
        </TouchableOpacity>
      )}
      {!url && item.type !== 'audio' && (
        <View style={[styles.mediaThumbPlaceholder, { backgroundColor: themeColors.surfaceAlt }]}>
          <MediaIcon type={item.type} size={28} color={themeColors.textMuted} />
          <Text style={[styles.mediaThumbPlaceholderText, { color: themeColors.textMuted, fontFamily: 'Inter_500Medium', marginTop: 6 }]}>Sin archivo</Text>
        </View>
      )}
      <View style={styles.mediaCardBody}>
        <View style={[styles.mediaCardHeader, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
          <View style={{
            width: 28, height: 28, borderRadius: 14,
            backgroundColor: themeColors.brandSoft,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <MediaIcon type={item.type} size={14} color={themeColors.brand} />
          </View>
          <Text style={[styles.mediaTitle, { fontFamily: 'Inter_700Bold', flex: 1 }]} numberOfLines={2}>{item.title}</Text>
        </View>
        {item.description ? (
          <Text style={[styles.mediaDesc, { fontFamily: 'Inter_500Medium' }]}>{item.description}</Text>
        ) : null}
        <Text style={[styles.mediaDate, { fontFamily: 'Inter_500Medium' }]}>{formatDate(item.created_at || item.date)}</Text>
      </View>
    </View>
  );
};

export default MediaWallItem;
