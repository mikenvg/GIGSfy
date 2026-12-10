# Registro de Decisiones Técnicas (ADR)

> Este documento recoge las decisiones de arquitectura y diseño del proyecto **GIGSfy**, junto con su justificación.
> Sirve de apoyo para la memoria técnica y, sobre todo, para responder con solvencia en la defensa oral.
> Formato: cada decisión indica **contexto**, **decisión** y **motivo**.

---

## ADR-001 · Stack tecnológico: Laravel + React Native (Expo)

- **Contexto:** se necesita una app móvil multiplataforma (iOS/Android) con un backend que exponga una API REST.
- **Decisión:** backend en **Laravel 11 + MySQL** con **Sanctum** para autenticación por tokens; frontend en **React Native con Expo (SDK 54)**.
- **Motivo:**
  - Laravel aporta un ecosistema maduro (ORM Eloquent, migraciones, validación, testing integrado) que acelera el desarrollo y facilita las buenas prácticas.
  - Expo permite desarrollar para iOS y Android desde una sola base de código y probar en dispositivos reales al instante con Expo Go, sin configurar entornos nativos.
  - Sanctum es la solución oficial de Laravel para SPA/móvil con tokens, más simple que OAuth completo y suficiente para el caso de uso.

---

## ADR-002 · Autenticación mediante tokens Bearer (Sanctum)

- **Contexto:** una app móvil no comparte cookies de sesión de forma cómoda con el backend.
- **Decisión:** autenticación por **token Bearer** almacenado en `AsyncStorage`, añadido automáticamente por un interceptor de Axios.
- **Motivo:** los tokens son el estándar para clientes móviles; el interceptor centraliza la lógica y evita repetir cabeceras en cada petición. El interceptor de respuesta gestiona el 401 (token expirado) de forma global.

---

## ADR-003 · Configuración de entorno centralizada (variables EXPO_PUBLIC_)

- **Contexto:** la URL del backend estaba **hardcodeada** (`http://192.168.1.42:8000`) y duplicada en tres archivos, lo que impedía cambiar de entorno (LAN ↔ producción) sin editar código.
- **Decisión:** centralizar la configuración en `src/config/env.js`, leyendo `process.env.EXPO_PUBLIC_API_HOST` (soporte nativo de Expo SDK 54) con un fallback a la IP LAN. Se añaden archivos `.env` (ignorado por git) y `.env.example` (plantilla versionada).
- **Motivo:** separa configuración de código (principio 12-factor), permite un despliegue a producción sin tocar el código y elimina la duplicación de la lógica de resolución de URLs de media.

---

## ADR-004 · Testing como pilar de calidad

- **Contexto:** el proyecto no tenía pruebas automatizadas, lo que dificulta detectar regresiones y transmite inmadurez.
- **Decisión:** **PHPUnit** para pruebas de backend (feature tests de los endpoints críticos con base de datos SQLite en memoria) y **Jest + React Native Testing Library** para el frontend.
- **Motivo:** las pruebas garantizan que los flujos clave (auth, eventos, seguir usuarios, feed) siguen funcionando tras cada cambio; SQLite en memoria hace los tests rápidos y aislados sin tocar la BD de desarrollo.

---

## ADR-005 · Feed algorítmico con puntuación ponderada

- **Contexto:** mostrar contenido relevante a cada usuario (artista o promotor) en lugar de un listado cronológico plano.
- **Decisión:** cada ítem recibe un **score** = 0.30·recencia + 0.20·match(géneros/ubicación) + 0.20·favorito + 0.15·popularidad + 0.15·relación previa. Filtros: *Para ti* / *Siguiendo* / *Cerca*.
- **Motivo:** un feed ponderado demuestra lógica de negocio propia y es un elemento diferenciador frente a un CRUD básico. El filtro *Cerca* usa la fórmula de Haversine sobre coordenadas reales.

---

## ADR-006 · Contrato de respuesta uniforme y manejo global de errores

- **Contexto:** cada controlador construía el JSON a mano, con formatos ligeramente distintos y sin un tratamiento común de errores (404, 401, 422, 500).
- **Decisión:** helper `App\Support\ApiResponse` con `success()`/`error()` que fuerza el contrato `{ success, message, data|errors }`, y un `renderable` en `App\Exceptions\Handler` que traduce todas las excepciones de rutas `api/*` a ese mismo contrato.
- **Motivo:** el frontend puede tratar éxitos y errores de forma homogénea; en producción no se filtran trazas internas (solo con `app.debug`).

---

## ADR-007 · Validación con Form Requests

- **Contexto:** la validación vivía inline en los controladores con `Validator::make`, duplicada y difícil de testear.
- **Decisión:** clases `App\Http\Requests\*` (`RegisterRequest`, `LoginRequest`, `StoreEventRequest`, `UpdateEventRequest`, `CancelEventRequest`, `UpdateApplicationRequest`). Al lanzar `ValidationException`, el handler global devuelve el error 422 con el contrato uniforme.
- **Motivo:** controladores más delgados, reglas reutilizables y validación testeable de forma aislada.

---

## ADR-008 · Autorización mediante Policies

- **Contexto:** los permisos de eventos se comprobaban con `if ($event->promotor_id !== $user->id)` repetido en cada método.
- **Decisión:** `App\Policies\EventPolicy` (create/update/delete/cancel/manageApplications) registrada en `AuthServiceProvider` y usada con `$user->can()/cannot()`.
- **Motivo:** centraliza las reglas de autorización, es la práctica idiomática de Laravel y facilita añadir roles/permisos en el futuro.

---

## ADR-009 · Rate limiting en autenticación

- **Contexto:** login y registro estaban expuestos a fuerza bruta sin límite.
- **Decisión:** limitador `auth` (5 intentos/min por email+IP) definido en `RouteServiceProvider` y aplicado a `/login` y `/register` con `throttle:auth`.
- **Motivo:** mitigación estándar de ataques de credenciales; cubierto por `SecurityTest`.

---

## ADR-010 · API Resources para serialización controlada

- **Contexto:** las respuestas volcaban el modelo Eloquent completo, exponiendo campos sensibles como `expo_push_token`.
- **Decisión:** `UserResource` y `EventResource` como capa explícita de serialización (backward-compatible con el frontend), y `expo_push_token` añadido a `$hidden` del modelo `User`.
- **Motivo:** control de los campos expuestos y mejora de privacidad sin romper el contrato existente.

---

## ADR-011 · Capa de servicios (FeedService)

- **Contexto:** `FeedController` tenía ~320 líneas mezclando HTTP con la lógica del algoritmo de feed (candidatos, scoring, filtros, paginación).
- **Decisión:** extraer toda la lógica a `App\Services\FeedService::build()`, dejando el controlador como una fina capa HTTP.
- **Motivo:** separación de responsabilidades, lógica testeable y reutilizable; cubierto por `FeedTest`.

---

## ADR-012 · Documentación de API con Scribe

- **Contexto:** la API no tenía documentación navegable.
- **Decisión:** `knuckleswtf/scribe` genera docs en `/docs`, colección Postman y spec OpenAPI. Se desactivan las "response calls" reales para no depender de una BD en marcha durante la generación; los artefactos generados se ignoran en git y se regeneran con `php artisan scribe:generate`.
- **Motivo:** documentación profesional y navegable, muy valorada en la defensa, sin ensuciar el repositorio con ficheros generados.

---

## ADR-013 · Testing del backend con SQLite en memoria

- **Contexto:** no había pruebas y se necesitaba una base rápida y aislada.
- **Decisión:** `phpunit.xml` usa `DB_CONNECTION=sqlite` / `:memory:` con `RefreshDatabase`. `EventFactory` creada y `UserFactory` genera el hash con `Hash::make` cacheado para respetar `BCRYPT_ROUNDS` de test.
- **Motivo:** suite rápida (~1s) que no toca la BD de desarrollo; 20 tests cubren auth, eventos, seguridad y feed.

---

## ADR-014 · Recuperación de contraseña por código de 6 dígitos

- **Contexto:** no existía flujo de "olvidé mi contraseña". El mecanismo estándar de Laravel envía un enlace pensado para web.
- **Decisión:** `POST /api/forgot-password` genera un código numérico de 6 dígitos que se guarda hasheado en `password_reset_tokens` (caduca a los 60 min) y se envía por email con una plantilla corporativa; `POST /api/reset-password` verifica el código, actualiza la contraseña y revoca todos los tokens de Sanctum del usuario. Ambas rutas van bajo `throttle:auth` y `forgot-password` siempre responde éxito para no permitir enumerar cuentas registradas.
- **Motivo:** en una app móvil el código es mejor UX que el enlace (no depende de deep links ni del navegador). El hash del código y la expiración mantienen el mismo nivel de seguridad que el broker nativo. Se descartó `Password::` de Laravel porque su flujo está orientado a URLs web. En desarrollo el email se captura con Mailpit (Laragon, puerto 1025), configurable a SMTP real en producción.

---

## ADR-015 · Mapa de eventos con pines por tipo

- **Contexto:** el mapa solo existía en el detalle del evento y la mayoría de eventos no tenían coordenadas.
- **Decisión:** alternador lista/mapa en `SearchEventsScreen` que pinta los eventos filtrados con `react-native-maps` (pin coloreado por tipo de evento y navegación al detalle desde el callout), encuadrando automáticamente los resultados con `fitToCoordinates`. `DemoEventCoordsSeeder` asigna coordenadas por ciudad con un desplazamiento determinista para que los pines no se solapen.
- **Motivo:** aprovecha las coordenadas y la librería ya integradas; el mapa reutiliza los mismos filtros de la lista sin duplicar lógica. Se descartó clustering por innecesario con el volumen de eventos de la demo.

---

## ADR-016 · Demo reproducible con un solo comando (DemoSeeder)

- **Contexto:** los datos de demo se habían construido iterando seeders a mano durante meses; reconstruir la BD en otro PC era frágil (IDs de usuario hardcodeados, avatares referenciados por id, fechas de eventos fijas de 2025).
- **Decisión:** `DemoSeeder` orquesta todos los seeders en orden de dependencias (`php artisan migrate:fresh --seed --seeder=DemoSeeder`). Se corrigieron las fragilidades: `DemoEngagementSeeder` busca usuarios por email, los avatares se indexan por email (fallback por id) y las fechas de eventos son dinámicas relativas a hoy.
- **Motivo:** instalación de demo reproducible en un PC limpio en un comando — imprescindible para la entrega y para cualquier reinstalación futura.

---

## Plantilla para nuevas decisiones

```
## ADR-00X · Título

- **Contexto:** ¿qué problema o necesidad surge?
- **Decisión:** ¿qué se decidió hacer?
- **Motivo:** ¿por qué esa opción y no otras? ¿qué alternativas se descartaron?
```
