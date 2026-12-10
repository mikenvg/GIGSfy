import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config/env';

// Configuración base de la API (centralizada en config/env)
const API_BASE_URL = API_URL;

// Crear instancia de axios
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Interceptor para añadir token a las peticiones
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para manejar errores
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (error.response?.status === 401) {
      // Token inválido o expirado
      await AsyncStorage.removeItem('token');
      // Aquí podrías redirigir al login
    }
    return Promise.reject(error.response?.data || error);
  }
);

// API de Autenticación
export const authAPI = {
  login: async (email, password) => {
    return await api.post('/login', { email, password });
  },

  register: async (userData) => {
    return await api.post('/register', userData);
  },

  logout: async () => {
    return await api.post('/logout');
  },

  forgotPassword: async (email) => {
    return await api.post('/forgot-password', { email });
  },

  resetPassword: async (email, code, password, passwordConfirmation) => {
    return await api.post('/reset-password', {
      email,
      code,
      password,
      password_confirmation: passwordConfirmation,
    });
  },

  getProfile: async () => {
    return await api.get('/user');
  },

  updateProfile: async (userData) => {
    return await api.put('/user', userData);
  },

  /**
   * Sube avatar o portada del usuario autenticado.
   * type: 'avatar' | 'cover'
   * imageAsset: { uri, fileName?, mimeType? } o null si remove=true
   */
  uploadProfileImage: async (type, imageAsset, remove = false) => {
    const fd = new FormData();
    fd.append('type', type);
    if (remove) {
      fd.append('remove', '1');
    } else if (imageAsset?.uri) {
      const fileName = imageAsset.fileName || imageAsset.uri.split('/').pop() || `${type}_${Date.now()}.jpg`;
      const ext = (fileName.split('.').pop() || 'jpg').toLowerCase();
      const mime = imageAsset.mimeType || (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');
      fd.append('image', { uri: imageAsset.uri, name: fileName, type: mime });
    }
    return await api.post('/user/profile-image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

/**
 * Construye un FormData para crear/actualizar evento con imagen opcional.
 * imageAsset es el objeto que devuelve expo-image-picker (uri, mimeType, fileName...).
 */
const buildEventFormData = (eventData = {}, imageAsset = null) => {
  const fd = new FormData();
  Object.entries(eventData || {}).forEach(([key, value]) => {
    if (key === '_removeImage') {
      if (value) fd.append('remove_image', '1');
      return;
    }
    if (value === undefined || value === null) return;
    fd.append(key, typeof value === 'number' ? String(value) : value);
  });
  if (imageAsset?.uri) {
    const uri = imageAsset.uri;
    const fileName = imageAsset.fileName || uri.split('/').pop() || `event_${Date.now()}.jpg`;
    const ext = (fileName.split('.').pop() || 'jpg').toLowerCase();
    const type = imageAsset.mimeType || (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');
    fd.append('image', { uri, name: fileName, type });
  }
  return fd;
};

// API de Eventos
export const eventsAPI = {
  getEvents: async (filters = {}) => {
    const params = new URLSearchParams(filters);
    return await api.get(`/events?${params}`);
  },

  getEvent: async (id) => {
    return await api.get(`/events/${id}`);
  },

  createEvent: async (eventData, imageAsset = null) => {
    if (imageAsset) {
      const fd = buildEventFormData(eventData, imageAsset);
      return await api.post('/events', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return await api.post('/events', eventData);
  },

  updateEvent: async (id, eventData, imageAsset = null) => {
    if (imageAsset || eventData?._removeImage) {
      const fd = buildEventFormData(eventData, imageAsset);
      // Laravel: PUT no acepta multipart limpio; usar POST + _method=PUT
      fd.append('_method', 'PUT');
      return await api.post(`/events/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return await api.put(`/events/${id}`, eventData);
  },

  deleteEvent: async (id) => {
    return await api.delete(`/events/${id}`);
  },

  applyToEvent: async (eventId, message = '') => {
    return await api.post(`/events/${eventId}/apply`, { message });
  },

  getEventApplications: async (eventId) => {
    return await api.get(`/events/${eventId}/applications`);
  },

  updateApplication: async (eventId, appId, status) => {
    return await api.patch(`/events/${eventId}/applications/${appId}`, { status });
  },

  cancelEvent: async (eventId, reason = '') => {
    return await api.post(`/events/${eventId}/cancel`, { reason });
  },
};

// API de Usuarios
export const usersAPI = {
  getArtists: async (params = {}) => {
    const query = new URLSearchParams(params);
    return await api.get(`/users/artists?${query}`);
  },
};

// API de Media
export const mediaAPI = {
  getMyMedia: async () => {
    return await api.get('/media');
  },

  uploadMedia: async (type, title, description, file = null) => {
    if (file) {
      const formData = new FormData();
      formData.append('type', type);
      formData.append('title', title);
      if (description) formData.append('description', description);
      formData.append('file', { uri: file.uri, name: file.name || 'upload', type: file.mimeType || 'application/octet-stream' });
      return await api.post('/media', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    }
    return await api.post('/media', { type, title, description });
  },

  deleteMedia: async (id) => {
    return await api.delete(`/media/${id}`);
  },

  getUserMedia: async (userId) => {
    return await api.get(`/users/${userId}/media`);
  },

  reorder: async (ids) => {
    return await api.post('/media/reorder', { ids });
  },
};

// API de Chat / Mensajería
export const chatAPI = {
  // Listar todas las conversaciones del usuario
  getConversations: async () => {
    return await api.get('/conversations');
  },

  // Crear u obtener conversación con otro usuario (idempotente)
  getOrCreate: async (userId) => {
    return await api.post('/conversations', { user_id: userId });
  },

  // Total de mensajes no leídos (para badge)
  getUnreadCount: async () => {
    return await api.get('/conversations/unread-count');
  },

  // Mensajes de una conversación
  getMessages: async (conversationId) => {
    return await api.get(`/conversations/${conversationId}/messages`);
  },

  // Enviar mensaje
  sendMessage: async (conversationId, content) => {
    return await api.post(`/conversations/${conversationId}/messages`, { content });
  },

  // Marcar como leídos
  markRead: async (conversationId) => {
    return await api.post(`/conversations/${conversationId}/read`);
  },
};

// API de Notificaciones
export const notificationsAPI = {
  // Listar notificaciones del usuario
  getNotifications: async (limit = 50) => {
    return await api.get(`/notifications?limit=${limit}`);
  },

  // Total de notificaciones no leídas (para badge)
  getUnreadCount: async () => {
    return await api.get('/notifications/unread-count');
  },

  // Marcar una notificación como leída
  markRead: async (id) => {
    return await api.post(`/notifications/${id}/read`);
  },

  // Marcar todas como leídas
  markAllRead: async () => {
    return await api.post('/notifications/read-all');
  },

  // Eliminar una notificación
  deleteNotification: async (id) => {
    return await api.delete(`/notifications/${id}`);
  },

  // Registrar token Expo Push
  registerToken: async (token) => {
    return await api.post('/notifications/register-token', { token });
  },

  // Eliminar token (logout)
  unregisterToken: async () => {
    return await api.post('/notifications/unregister-token');
  },

  // Activar/desactivar notificaciones
  toggleEnabled: async (enabled) => {
    return await api.post('/notifications/toggle-enabled', { enabled });
  },
};

// API de Valoraciones / Reviews
export const reviewsAPI = {
  // Reviews que el usuario tiene pendientes de hacer
  getPending: async () => {
    return await api.get('/reviews/pending');
  },

  // Total de pendientes (badge)
  getPendingCount: async () => {
    return await api.get('/reviews/pending-count');
  },

  // Crear una valoración
  create: async ({ event_id, target_id, rating, comment }) => {
    return await api.post('/reviews', { event_id, target_id, rating, comment });
  },

  // Reviews recibidas por un usuario (perfil público)
  getForUser: async (userId) => {
    return await api.get(`/users/${userId}/reviews`);
  },
};

// API de Feed algorítmico
export const feedAPI = {
  // filter: 'foryou' (default) | 'following' | 'nearby'
  getFeed: async ({ cursor = 0, limit = 20, filter = 'foryou' } = {}) => {
    const qs = new URLSearchParams({ cursor: String(cursor), limit: String(limit), filter });
    return await api.get(`/feed?${qs.toString()}`);
  },
  getDiscovery: async ({ radiusKm } = {}) => {
    const qs = new URLSearchParams();
    if (radiusKm != null) qs.set('radius_km', String(radiusKm));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return await api.get(`/discovery${suffix}`);
  },
};

// API de Posts (likes + comments polimórficos)
// type: 'media' | 'event' | 'comment'
export const postsAPI = {
  toggleLike: async (type, id) => {
    return await api.post(`/posts/${type}/${id}/like`);
  },
  toggleSave: async (type, id) => {
    return await api.post(`/posts/${type}/${id}/save`);
  },
  getSaved: async () => {
    return await api.get('/saved-posts');
  },
  getComments: async (type, id) => {
    return await api.get(`/posts/${type}/${id}/comments`);
  },
  // parentId opcional para responder a un comentario raíz
  addComment: async (type, id, body, parentId = null) => {
    const payload = { body };
    if (parentId) payload.parent_id = parentId;
    return await api.post(`/posts/${type}/${id}/comments`, payload);
  },
  deleteComment: async (commentId) => {
    return await api.delete(`/comments/${commentId}`);
  },
};

// API de Siguiendo (antes Favoritos)
export const favoritesAPI = {
  // Toggle seguir/dejar de seguir (type: 'artist' | 'event')
  toggle: async (type, id) => {
    return await api.post('/favorites/toggle', { type, id });
  },

  // IDs que el usuario sigue
  getIds: async () => {
    return await api.get('/favorites/ids');
  },

  // Listas completas
  getArtists: async () => {
    return await api.get('/favorites/artists');
  },

  getEvents: async () => {
    return await api.get('/favorites/events');
  },

  // Seguidores de un usuario
  getFollowersCount: async (userId) => {
    return await api.get(`/favorites/followers-count/${userId}`);
  },

  // Cuántos sigue el usuario autenticado
  getFollowingCount: async () => {
    return await api.get('/favorites/following-count');
  },
};

// API de Badges/Decoraciones
export const badgesAPI = {
  // Listar todos los badges disponibles
  getAll: async () => {
    return await api.get('/badges');
  },

  // Badges del usuario autenticado
  getMyBadges: async () => {
    return await api.get('/badges/my');
  },

  // Equipar un badge
  equip: async (badgeId) => {
    return await api.post(`/badges/${badgeId}/equip`);
  },

  // Desequipar un badge
  unequip: async (badgeId) => {
    return await api.post(`/badges/${badgeId}/unequip`);
  },

  // Desbloquear todos los badges disponibles según rating_count
  unlockAll: async () => {
    return await api.post('/badges/unlock-all');
  },
};

// API de prueba
export const testAPI = {
  testConnection: async () => {
    return await api.get('/test');
  },
};

export default api;
