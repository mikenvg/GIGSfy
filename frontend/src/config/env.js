// Configuración centralizada de entorno.
// Expo SDK 54 expone automáticamente las variables con prefijo EXPO_PUBLIC_.
// Define EXPO_PUBLIC_API_HOST en un archivo .env (ver .env.example).
// El fallback permite seguir trabajando en LAN sin configurar nada.

const DEFAULT_HOST = 'http://192.168.1.44:8000';

// Host del backend SIN el sufijo /api (para resolver URLs de archivos)
export const API_HOST = process.env.EXPO_PUBLIC_API_HOST || DEFAULT_HOST;

// URL base de la API REST (con /api)
export const API_URL = `${API_HOST}/api`;

// Extrae el host "bruto" (protocolo + dominio + puerto) del API_HOST configurado
const hostOnly = API_HOST.replace(/^https?:\/\//i, '');

/**
 * Resuelve la URL absoluta de un archivo de media a partir de su file_url o file_path.
 * Centraliza la lógica que antes estaba duplicada en ProfileScreen y PostCard.
 */
export const resolveMediaUrl = (fileUrl, filePath) => {
  if (!fileUrl && !filePath) return null;
  // Si el archivo está en nuestro storage, se construye siempre con API_HOST
  // para que siga funcionando aunque cambie la IP del servidor.
  let url = filePath ? `/storage/${filePath}` : fileUrl;
  // Prefijar host si es una ruta relativa
  if (!/^https?:\/\//i.test(url)) {
    url = `${API_HOST}${url.startsWith('/') ? '' : '/'}${url}`;
  }
  // Sustituir hosts locales por el host configurado (común cuando APP_URL no está bien puesto)
  url = url.replace('localhost:8000', hostOnly).replace('127.0.0.1:8000', hostOnly);
  return url;
};
