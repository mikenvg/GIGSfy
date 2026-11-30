import { useCallback, useEffect, useRef, useState } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

/**
 * Reproduce/pausa un audio remoto o local con expo-audio.
 * Crea el reproductor la primera vez y lo libera al desmontar o con release().
 */
export default function useAudioToggle() {
  const playerRef = useRef(null);
  const subRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  const release = useCallback(() => {
    subRef.current?.remove();
    subRef.current = null;
    try { playerRef.current?.remove(); } catch {}
    playerRef.current = null;
    setPlaying(false);
  }, []);

  const toggle = useCallback(async (uri) => {
    if (!uri) return;
    if (!playerRef.current) {
      await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      const player = createAudioPlayer({ uri });
      subRef.current = player.addListener('playbackStatusUpdate', (s) => {
        if (s.didJustFinish) {
          setPlaying(false);
          player.seekTo(0).catch(() => {});
        }
      });
      playerRef.current = player;
    }
    const player = playerRef.current;
    if (player.playing) {
      player.pause();
      setPlaying(false);
    } else {
      player.play();
      setPlaying(true);
    }
  }, []);

  useEffect(() => release, [release]);

  return { playing, toggle, release };
}
