# Roadmap GIGSfy · hasta la presentación (22 de diciembre de 2026)

> **Contexto:** FP Grado Superior DAM. Objetivo: una app que no se rompe en la demo, decisiones técnicas justificadas y una defensa sólida.
>
> **Estado a 11/12/2026:** versión de entrega. Recuperación de contraseña, mapa de eventos y demo reproducible implementados; quedan memoria, vídeo y ensayo. Despliegue, push reales y chat en tiempo real pasan a líneas futuras.

---

## Pendiente por prioridad

### Alta (antes de la entrega del 12/12 a las 23:59)

- [x] **Repositorio en GitHub** — proyecto subido con `.gitignore` sin secretos (`.env`), dependencias (`vendor`, `node_modules`) ni copias de seguridad.
- [x] **README y ROADMAP actualizados** con el estado real del proyecto.
- [x] **Instalación de demo reproducible** — `php artisan migrate:fresh --seed --seeder=DemoSeeder` reconstruye la BD de demo en un PC limpio con un solo comando.
- [x] **Recuperar contraseña** — código de 6 dígitos por email (pantallas de solicitud y reseteo, emails capturados con Mailpit en desarrollo).
- [x] **Mapa general de eventos** — alternador lista/mapa en la búsqueda con pines por tipo y navegación al detalle.
- [ ] **Memoria final** (20–25 págs) y **vídeo** de la aplicación.
- [ ] **Prueba completa en el iPhone** de los últimos cambios (reset de contraseña, mapa) y commit/push final.

### Líneas futuras (documentadas para la defensa, fuera del alcance de la entrega)

- [ ] **Despliegue del backend** — Laravel + MySQL en Railway / Render / VPS con HTTPS, para que la app no dependa del PC ni de la Wi-Fi. Media en almacenamiento persistente.
- [ ] **Notificaciones push reales** — build propia con EAS (Expo Go no las soporta). Las notificaciones dentro de la app ya funcionan.
- [ ] **Chat en tiempo real** — Laravel Reverb + `laravel-echo` en el cliente para sustituir el polling (12–15 s). Indicador "escribiendo…" y leídos en vivo.
- [ ] **Email transaccional real** — SMTP de producción para el reset de contraseña (en desarrollo se usa Mailpit).
- [ ] **Unificar librerías de interfaz** — retirar `react-native-elements` (obsoleta) y `react-native-paper` en favor del design system propio.
- [ ] **Refactor de `ProfileScreen`** (~60 KB) en subcomponentes y hooks.
- [ ] **Accesibilidad** — `accessibilityLabel` en botones de icono, tamaños táctiles y contraste.
- [ ] **Optimización** — caché de imágenes, lazy loading y tiempos de arranque.
- [ ] **Clustering del mapa** — cuando el volumen de eventos lo requiera.

### Documentación y defensa (después de la entrega, 12–22/12)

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
| 10/12 – 12/12 | Entrega: features de cierre (reset, mapa, demo reproducible), memoria y vídeo |
| 15/12 – 18/12 | Regresión en iPhone, pulido de la memoria y diagramas |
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
