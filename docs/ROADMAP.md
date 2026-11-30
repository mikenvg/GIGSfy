# Roadmap GIGSfy · hasta la presentación (22 de diciembre de 2026)

> **Contexto:** FP Grado Superior DAM. Objetivo: una app que no se rompe en la demo, decisiones técnicas justificadas y una defensa sólida.
>
> **Estado a 30/11/2026:** versión casi final. Backend y app completos para la demo; quedan despliegue, push reales, chat en tiempo real, recuperación de contraseña y documentación final.

---

## Pendiente por prioridad

### Alta (antes de la revisión / primera semana de diciembre)

- [x] **Repositorio en GitHub** — proyecto subido con `.gitignore` sin secretos (`.env`), dependencias (`vendor`, `node_modules`) ni copias de seguridad.
- [x] **README y ROADMAP actualizados** con el estado real del proyecto.
- [ ] **Flujo de trabajo con git hasta el 22/12** — commits pequeños y descriptivos (`feat:`, `fix:`, `docs:`); ramas `feature/*` para cambios grandes y `main` siempre estable.
- [ ] **Instalación de demo reproducible** — script o seeder único (`DemoSeeder`) que reconstruya la BD de demo en un PC limpio con un solo comando.
- [ ] **Prueba completa en el iPhone** de los últimos cambios (muro del artista, logo transparente, crear evento) y grabación del vídeo.

### Media (diciembre, semanas 1–2)

- [ ] **Despliegue del backend** — Laravel + MySQL en Railway / Render / VPS con HTTPS, para que la app no dependa del PC ni de la Wi-Fi. Media en almacenamiento persistente.
- [ ] **Notificaciones push reales** — build propia con EAS (Expo Go no las soporta). Las notificaciones dentro de la app ya funcionan.
- [ ] **Chat en tiempo real** — Laravel Reverb + `laravel-echo` en el cliente para sustituir el polling (12–15 s). Indicador "escribiendo…" y leídos en vivo. Si no da tiempo: línea futura.

### Baja (si sobra tiempo; si no, líneas futuras en la defensa)

- [ ] **Recuperar contraseña** — "¿Olvidaste tu contraseña?" con email y token (`Password::sendResetLink`).
- [ ] **Mapa general de eventos** — pines de todos los eventos cercanos con filtro por radio (hoy el mapa solo está en el detalle del evento).
- [ ] **Unificar librerías de interfaz** — retirar `react-native-elements` (obsoleta) y `react-native-paper` en favor del design system propio.
- [ ] **Refactor de `ProfileScreen`** (~60 KB) en subcomponentes y hooks.
- [ ] **Accesibilidad** — `accessibilityLabel` en botones de icono, tamaños táctiles y contraste.
- [ ] **Optimización** — caché de imágenes, lazy loading y tiempos de arranque.

### Documentación y defensa (diciembre, semanas 2–3)

- [ ] **Memoria técnica** — introducción, requisitos, diseño, implementación, pruebas, conclusiones y líneas futuras.
- [ ] **Diagramas** — E/R de la BD, arquitectura, casos de uso y secuencia (postularse a un evento).
- [ ] **Testing de regresión** — checklist de QA en iPhone de todos los flujos del guion.
- [ ] **Vídeo demo final** guionizado (artista + promotor, 7–8 min).
- [ ] **Guion de defensa** con preguntas previstas, apoyado en `docs/decisiones.md`.
- [ ] **Colchón** (19–21/12) — imprevistos y ensayo. Plan B: vídeo + demo desde el portátil con el hotspot del iPhone.

---

## Calendario hasta el 22/12

| Fechas | Foco |
| --- | --- |
| 30/11 – 07/12 | Prioridad alta: repo, instalación reproducible, prueba en iPhone, vídeo |
| 08/12 – 14/12 | Despliegue del backend, build EAS y push. Chat en tiempo real si da tiempo |
| 15/12 – 18/12 | Memoria, diagramas, regresión y prioridad baja que quepa |
| 19/12 – 21/12 | Colchón y ensayo de la defensa |
| **22/12** | **Presentación** |

---

## Hecho

### Cimientos
- [x] Variables de entorno: URL del backend centralizada en `frontend/src/config/env.js` (`EXPO_PUBLIC_API_HOST`).
- [x] Infraestructura de testing: PHPUnit (SQLite en memoria) y Jest + React Native Testing Library.
- [x] Documento de decisiones (ADR) en `docs/decisiones.md`.

### Backend
- [x] Form Requests para la validación.
- [x] API Resources para respuestas homogéneas.
- [x] Capa de servicios (`FeedService`, `EventMatchingService`, Haversine).
- [x] Manejo global de errores con el contrato `{ success, message, errors }`.
- [x] Seguridad: rate limiting en auth y API, Policies de autorización.
- [x] Tests de backend: 20 tests / 71 aserciones en verde.
- [x] Documentación de la API con Scribe.
- [x] Servidor de desarrollo con HTTP Range para streaming de vídeo/audio.

### Frontend
- [x] Migración a Expo SDK 58, React Native 0.88, React 19 y React Navigation 7.
- [x] Migración de `expo-av` a `expo-video` / `expo-audio`.
- [x] Error Boundary y skeleton loaders en la feed.
- [x] Tests de componentes: 6 suites / 17 tests en verde.
- [x] Onboarding inicial.

### Funcionalidad y UX
- [x] Feed con puntuación ponderada, pestañas Para ti / Siguiendo / Cerca y paginación por cursor.
- [x] Vídeos en autoplay silenciado y audio con play en la feed.
- [x] Likes, comentarios con respuestas, guardados (sección Guardados) y compartir.
- [x] Muro de contenido en el perfil propio y en el perfil público del artista.
- [x] Crear y editar eventos desde el perfil del promotor; portadas y tipo de evento.
- [x] Postulaciones con estados y lista desplegable en el perfil.
- [x] Chat con badge Artista/Promotor; notificaciones en la app; valoraciones.
- [x] Tienda de decoraciones con desbloqueo automático.
- [x] Rediseño con la paleta verde corporativa, fondo degradado, barra inferior flotante, barra de estado transparente y modo oscuro.
- [x] Logo transparente en login, registro y onboarding.

### Datos de demo
- [x] 41 usuarios con avatar/logo, 108 medias reales (fotos, vídeos, audios), 25 eventos con portada, ~105 postulaciones, ~418 comentarios y ~2.800 likes.
