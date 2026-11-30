import React from 'react';
import { Image as ImageIcon, Film, Headphones, Paperclip } from 'lucide-react-native';

/**
 * Icono representativo del tipo de media (foto/vídeo/audio/otro).
 */
const MediaIcon = ({ type, size = 18, color }) => {
  const Icon = type === 'photo' ? ImageIcon
    : type === 'video' ? Film
    : type === 'audio' ? Headphones
    : Paperclip;
  return <Icon size={size} color={color} />;
};

export default MediaIcon;
