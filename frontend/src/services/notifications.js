import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { notificationsAPI } from './api';

/**
 * Servicio de notificaciones push.
 *
 * IMPORTANTE: Las push notifications con expo-notifications requieren un
 * development build a partir de SDK 53. En Expo Go, las notificaciones LOCALES
 * funcionan pero las REMOTAS no se entregan. El sistema de inbox in-app
 * (notificaciones almacenadas en BD y consultadas vía polling) sigue funcionando
 * sin push y proporciona el mismo valor para el demo.
 */

// Configurar cómo se muestran las notificaciones cuando la app está en primer plano
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Configura el canal de notificaciones en Android (necesario para que se muestren)
 */
const setupAndroidChannel = async () => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Notificaciones',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#285A48',
      sound: 'default',
    });
  }
};

/**
 * Solicita permisos y obtiene el Expo Push Token del dispositivo
 * Devuelve null si no hay permisos o estamos en simulador.
 */
export const requestPushPermissionsAndGetToken = async () => {
  await setupAndroidChannel();

  if (!Device.isDevice) {
    console.log('[notifications] Las push solo funcionan en dispositivos físicos');
    return null;
  }

  // Comprobar permisos actuales
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // Si aún no se han concedido, pedirlos
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('[notifications] Permisos de notificación denegados');
    return null;
  }

  try {
    // En Expo Go (sin EAS projectId) esto puede fallar; lo tratamos con try/catch
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData?.data;
    if (token) {
      console.log('[notifications] Expo push token:', token);
    }
    return token || null;
  } catch (e) {
    console.log('[notifications] No se pudo obtener token Expo:', e?.message || e);
    return null;
  }
};

/**
 * Registra el token con el backend
 */
export const registerPushTokenWithBackend = async (token) => {
  if (!token) return false;
  try {
    const res = await notificationsAPI.registerToken(token);
    return !!res.success;
  } catch (e) {
    console.log('[notifications] Error registrando token:', e?.message || e);
    return false;
  }
};

/**
 * Flujo completo: pedir permisos, obtener token y registrarlo en backend.
 * Llamar tras el login.
 */
export const setupPushNotifications = async () => {
  const token = await requestPushPermissionsAndGetToken();
  if (!token) return null;
  await registerPushTokenWithBackend(token);
  return token;
};

/**
 * Devuelve la respuesta a una notificación si la app se abrió desde una.
 */
export const getLastNotificationResponse = async () => {
  return await Notifications.getLastNotificationResponseAsync();
};

/**
 * Suscribe listeners de notificaciones.
 * - onReceive: notificación recibida con app en foreground
 * - onResponse: usuario tocó una notificación (foreground o background)
 *
 * Devuelve función de cleanup.
 */
export const addNotificationListeners = ({ onReceive, onResponse }) => {
  const receiveSub = onReceive
    ? Notifications.addNotificationReceivedListener(onReceive)
    : null;
  const responseSub = onResponse
    ? Notifications.addNotificationResponseReceivedListener(onResponse)
    : null;

  return () => {
    if (receiveSub) receiveSub.remove();
    if (responseSub) responseSub.remove();
  };
};

/**
 * Mapea el payload data de una notificación a una acción de navegación.
 * Llamar cuando el usuario toca una notificación.
 */
export const navigateFromNotification = (data, navigation) => {
  if (!data || !navigation) return;

  const type = data.type;

  switch (type) {
    case 'message':
      if (data.conversation_id) {
        navigation.navigate('ChatTab', {
          screen: 'ChatDetail',
          params: {
            conversationId: data.conversation_id,
            otherUser: {
              id: data.sender_id,
              name: data.sender_name,
            },
          },
        });
      }
      break;
    case 'application_new':
    case 'application_accepted':
    case 'application_rejected':
      if (data.event_id) {
        navigation.navigate('ApplicationsTab', {
          screen: 'EventDetail',
          params: { eventId: data.event_id },
        });
      }
      break;
    case 'review_received':
      // Llevar al perfil del usuario para ver su nueva valoración
      navigation.navigate('ProfileTab');
      break;
    case 'review_pending':
      // Llevar a la lista de valoraciones pendientes
      navigation.navigate('ProfileTab', { screen: 'PendingReviews' });
      break;
    case 'event_match':
      // Llevar al detalle del evento que hace match
      if (data.event_id) {
        navigation.navigate('HomeTab', {
          screen: 'EventDetail',
          params: { eventId: data.event_id },
        });
      }
      break;
    case 'event_cancelled':
      // Llevar al tab de postulaciones del artista (o detalle si existe)
      if (data.event_id) {
        navigation.navigate('ApplicationsTab', {
          screen: 'EventDetail',
          params: { eventId: data.event_id },
        });
      } else {
        navigation.navigate('ApplicationsTab');
      }
      break;
    default:
      // Sin acción
      break;
  }
};
