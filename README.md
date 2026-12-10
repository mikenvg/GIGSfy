# GIGSfy

Aplicación móvil que conecta **artistas** (músicos, DJs, bandas) con **salas y promotores**. Los artistas publican su contenido (fotos, vídeos y audios) y se postulan a eventos; los promotores publican eventos, revisan postulaciones y contactan con los artistas por chat.

Proyecto de Fin de Ciclo (FP Grado Superior DAM). Presentación: **22 de diciembre de 2026**.

---

## Stack

| Capa | Tecnología |
| --- | --- |
| Backend | PHP 8.3, Laravel 10, Laravel Sanctum 3 (tokens Bearer), Eloquent ORM |
| Base de datos | MySQL 8.4 (Laragon). Tests con SQLite en memoria |
| App móvil | React Native 0.88, React 19, Expo SDK 58, React Navigation 7 |
| Media | `expo-video`, `expo-audio`, `expo-image-picker`, `expo-document-picker` |
| Otros (app) | Axios, AsyncStorage, Context API, `expo-location`, `react-native-maps`, `expo-notifications`, `expo-linear-gradient`, `lucide-react-native`, Inter |
| Calidad | PHPUnit 10 (backend), Jest + React Native Testing Library (frontend), Scribe (docs de la API), Laravel Pint |

## Estructura

```
TFC/
├── backend-fresh/   # API REST Laravel 10
│   ├── app/Http/Controllers   # 14 controladores
│   ├── app/Http/Requests      # Form Requests (validación)
│   ├── app/Http/Resources     # API Resources (respuestas homogéneas)
│   ├── app/Policies           # Autorización
│   ├── app/Services           # FeedService, EventMatchingService…
│   ├── database/migrations
│   ├── database/seeders       # Seeders de demo + demo-media/ (fotos, vídeos, audios, avatares, portadas)
│   ├── server-dev.php         # Router de desarrollo con soporte HTTP Range (streaming de vídeo/audio)
│   └── start-backend.bat      # Arranque en Windows con el PHP 8.3 de Laragon
├── frontend/        # App Expo / React Native
│   ├── App.js                 # Navegación + barra inferior flotante
│   └── src/{screens,components,context,hooks,services,theme,config}
└── docs/
    ├── ROADMAP.md             # Estado y pendientes hasta el 22/12
    ├── decisiones.md          # ADRs (decisiones técnicas justificadas)
    └── ESQUEMAS_PROYECTO.md
```

## Funcionalidades

- **Autenticación:** registro, login y logout con Sanctum; onboarding inicial; rate limiting (5 intentos/min en auth, 60 peticiones/min en la API). Recuperación de contraseña por código de 6 dígitos enviado por email (caduca en 60 min, revoca las sesiones al cambiarla).
- **Feed:** publicaciones de fotos, vídeos y audios + eventos, ordenadas por puntuación:
  `score = 0.30·recencia + 0.20·match de géneros + 0.20·favorito + 0.15·popularidad + 0.15·relación`.
  Pestañas Para ti / Siguiendo / Cerca (radio de 50 km con Haversine). Paginación por cursor de 20 en 20. Vídeos en autoplay silenciado; tocar activa el sonido.
- **Interacción:** likes, comentarios con respuestas, guardar publicaciones (sección Guardados), compartir, seguir artistas/eventos. Likes, comentarios y guardados usan relaciones polimórficas (posts y eventos).
- **Perfiles:** muro de contenido del artista (foto, vídeo, audio), perfil público de artista y de promotor, avatares/logos, seguidores y valoraciones.
- **Eventos:** crear (botón "Crear evento" en el perfil del promotor), editar, cancelar, portada y tipo (DJ Set, Concierto, Festival, Showcase…), detalle con mapa, búsqueda con filtros y **mapa general** con pines coloreados por tipo.
- **Postulaciones:** el artista se postula; el promotor acepta o rechaza. En el perfil, "Mis postulaciones" muestra las 3 últimas y se despliega.
- **Matching:** aviso a los artistas cuyos géneros encajan con un evento nuevo.
- **Chat:** conversaciones 1 a 1 con badge Artista/Promotor y contador de no leídos (polling).
- **Notificaciones** dentro de la app y **valoraciones** tras los eventos.
- **Decoraciones:** marcos y badges que se desbloquean con las valoraciones.
- **Diseño:** paleta corporativa verde (`#091413`, `#285A48`, `#408A71`, `#B0E4CC`), fondo degradado, barra de estado transparente, modo oscuro.

## Puesta en marcha (Windows + Laragon)

Requisitos: Laragon con **PHP 8.3** y **MySQL 8.4**, **Node 22**, Composer, la app **Expo Go** en el móvil (misma cuenta de Expo en PC y móvil) y PC y móvil en la misma red Wi-Fi (o el hotspot del móvil).

> El `php` del PATH puede ser otra versión sin `pdo_mysql`/`mbstring`. Usa el de Laragon:
> `C:\laragon\bin\php\php-8.3.30-Win32-vs16-x64\php.exe`

### 1. Backend

```powershell
cd backend-fresh
composer install
copy .env.example .env        # ajusta DB_DATABASE=gigsfy, DB_USERNAME=root, APP_URL=http://<IP-del-PC>:8000
php artisan key:generate
php artisan migrate
php artisan storage:link
php artisan db:seed           # badges
.\start-backend.bat           # sirve en http://0.0.0.0:8000 (deja la ventana abierta)
```

`start-backend.bat` usa `server-dev.php` en lugar de `php artisan serve` porque el servidor de Artisan no soporta peticiones HTTP Range, necesarias para reproducir vídeo y audio en iOS.

### 2. Datos de demo

Un solo comando reconstruye toda la demo (usuarios, media real, portadas, avatares, coordenadas, postulaciones, comentarios y likes) sobre una base de datos vacía:

```powershell
php artisan migrate:fresh --seed --seeder=DemoSeeder
```

`DemoSeeder` orquesta todos los seeders en orden de dependencias. Ejecutado así ya no hace falta nada más; si se quieren lanzar por separado, el orden es: `BadgeSeeder` → `UserSeeder` → `DemoUsersSeeder` → `VigoUsersSeeder` → `FinalUsersSeeder` → `EventSeeder` → `DemoEventCoordsSeeder` → `ApplicationSeeder` → `DemoMediaSeeder` → `DemoEventCoversSeeder` → `DemoAvatarsSeeder` → `DemoEngagementSeeder`.

Créditos de las imágenes libres: `database/seeders/demo-media/avatars/CREDITS.txt`.

### 3. App móvil

```cmd
cd frontend
set PATH=C:\laragon\bin\nodejs\node-v22;%PATH%
npm install
copy .env.example .env        # EXPO_PUBLIC_API_HOST=http://<IP-del-PC>:8000
npx expo start -c
```

Escanea el QR con la cámara del iPhone (Expo Go). Si la IP del PC cambia, actualiza `APP_URL` en `backend-fresh/.env` y `EXPO_PUBLIC_API_HOST` en `frontend/.env`, y reinicia ambos.

## Cuentas de demo

Contraseña: `demo1234`

| Rol | Email | Qué enseñar |
| --- | --- | --- |
| Artista | xoan.doval@gigsfy.com | Muro con media y postulaciones en los tres estados |
| Artista | dj.ariza@demo.com | El muro más completo (7 medias) |
| Artista | lucia.vales@gigsfy.com | Media y postulaciones |
| Promotor | fabrica.chocolate@gigsfy.com | Varios eventos y postulaciones pendientes para aceptar/rechazar |
| Promotor | sala.arena@gigsfy.com | Evento con postulaciones |
| Promotor | master.vigo@gigsfy.com | Evento con postulaciones |

Datos cargados: 41 usuarios (22 artistas, 19 promotores), 108 medias (45 fotos, 36 vídeos, 27 audios), 25 eventos, ~105 postulaciones, ~418 comentarios y ~2.800 likes.

## Tests

```powershell
# Backend (20 tests, SQLite en memoria)
cd backend-fresh
C:\laragon\bin\php\php-8.3.30-Win32-vs16-x64\php.exe artisan test

# Frontend (6 suites, 17 tests)
cd frontend
npx jest
```

Documentación de la API: `php artisan scribe:generate` y abre `/docs`.

## API (resumen)

Todas las rutas salvo registro y login requieren `Authorization: Bearer <token>`. Respuestas con el formato `{ success, data | message, errors }`.

| Área | Rutas principales |
| --- | --- |
| Auth | `POST /api/register`, `POST /api/login`, `POST /api/logout`, `POST /api/forgot-password`, `POST /api/reset-password`, `GET/PUT /api/user`, `POST /api/user/profile-image` |
| Feed | `GET /api/feed`, `GET /api/discovery` |
| Media | `GET/POST /api/media`, `POST /api/media/reorder`, `DELETE /api/media/{id}`, `GET /api/users/{id}/media` |
| Eventos | `GET/POST /api/events`, `GET/PUT/DELETE /api/events/{id}`, `POST /api/events/{id}/cancel` |
| Postulaciones | `POST /api/events/{id}/apply`, `GET /api/events/{id}/applications`, `PATCH /api/events/{id}/applications/{appId}` |
| Interacción | `POST /api/posts/{type}/{id}/like`, `POST /api/posts/{type}/{id}/save`, `GET /api/saved-posts`, `GET/POST /api/posts/{type}/{id}/comments`, `DELETE /api/comments/{id}` |
| Favoritos | `POST /api/favorites/toggle`, `GET /api/favorites/{ids,artists,events}` |
| Chat | `GET/POST /api/conversations`, `GET/POST /api/conversations/{id}/messages`, `POST /api/conversations/{id}/read` |
| Notificaciones | `GET /api/notifications`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all` |
| Valoraciones | `GET /api/reviews/pending`, `POST /api/reviews`, `GET /api/users/{userId}/reviews` |
| Decoraciones | `GET /api/badges`, `GET /api/badges/my`, `POST /api/badges/{id}/equip` |

## Limitaciones conocidas

- El backend corre en local (PC + Wi-Fi); no está desplegado.
- Las notificaciones push no funcionan en Expo Go (requieren build propia con EAS). Las notificaciones dentro de la app sí.
- El chat usa polling (12–15 s), no WebSockets.
- Los emails en desarrollo se capturan con Mailpit (Laragon): arráncalo con `C:\laragon\bin\mailpit\1.22.3\mailpit.exe` y abre http://localhost:8025 para verlos. Para email real hay que configurar un SMTP en `MAIL_*` del `.env`.

El plan para cerrarlas está en [docs/ROADMAP.md](docs/ROADMAP.md). Las decisiones técnicas están en [docs/decisiones.md](docs/decisiones.md).
