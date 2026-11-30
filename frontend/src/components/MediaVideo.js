import React, { useEffect } from 'react';
import { useVideoPlayer, VideoView } from 'expo-video';

/**
 * Vídeo con expo-video.
 * - Por defecto: controles nativos, sin autoplay (muro de perfil, previsualización).
 * - autoPlay: reproduce mientras `active` sea true y pausa cuando deja de serlo (feed).
 */
const MediaVideo = ({
  uri,
  style,
  autoPlay = false,
  active = true,
  muted = false,
  loop = false,
  nativeControls = true,
  contentFit = 'cover',
}) => {
  const player = useVideoPlayer(uri ? { uri } : null, (p) => {
    p.loop = loop;
    p.muted = muted;
  });

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  useEffect(() => {
    if (!autoPlay) return;
    try {
      if (active) player.play();
      else player.pause();
    } catch {}
  }, [player, autoPlay, active]);

  return <VideoView player={player} style={style} nativeControls={nativeControls} contentFit={contentFit} />;
};

export default MediaVideo;
