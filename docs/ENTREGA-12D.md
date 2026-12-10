# Lista de control — entrega 12/12 23:59

> Actualizada por Devin durante el trabajo. Sirve para retomar la tarea en cualquier sesión sin pérdida de contexto.

## Hecho

- [x] Repo sincronizado en GitHub (mikenvg/gigsfy), sin cambios locales pendientes al empezar.
- [x] Backup previo en `C:\laragon\www\TFC_backup_20261210\` (`gigsfy_before_a_b_c.sql` + `frontend_before_abc.tar`). MySQL arrancado manualmente con `mysqld --defaults-file=my.ini` (Laragon no estaba iniciado).
- [x] (C parcial) `database/seeders/DemoSeeder.php` creado: orquesta todos los seeders en orden con una sola línea: `php artisan migrate:fresh --seed --seeder=DemoSeeder`.
- [x] (C parcial) `DemoEngagementSeeder` ya no usa IDs hardcodeados (busca por email); `EventSeeder` usa fechas dinámicas.

## En curso / pendiente (en orden)

- [ ] (C) Verificar DemoSeeder en BD limpia `gigsfy_demotest` (corriendo en segundo plano, log en `/tmp/demoseed.log` del PC): comprobar counts de users/events/media/applications/comments/likes, luego `DROP DATABASE gigsfy_demotest`.
- [ ] (A) Recuperar contraseña:
  - Backend: `PasswordResetController` con `POST /api/forgot-password` (genera código 6 dígitos, guarda hash en `password_reset_tokens`, envía email) y `POST /api/reset-password` (valida código + email, actualiza contraseña). Tests feature.
  - Mail: `MAIL_MAILER=log` en dev; documentar en README config con Mailpit de Laragon (ya instalado, puerto 1025) o Gmail. **Preguntar a Miguel si quiere email real con Gmail (necesita contraseña de aplicación).**
  - Frontend: enlace "¿Olvidaste tu contraseña?" en LoginScreen, ForgotPasswordScreen (email) y ResetPasswordScreen (email+código+nueva contraseña); rutas en App.js fuera del auth guard.
- [ ] (B) Mapa de eventos: toggle mapa/lista en EventsListScreen con react-native-maps; markers de eventos con coordenadas; callout → detalle. Verificar que los eventos demo tienen lat/lng.
- [ ] Tests backend (`php artisan test` con PHP 8.3), tests frontend (`npx jest` con node-v22), export iOS (`npx expo export --platform ios`).
- [ ] Commit + push a origin main.
- [ ] Actualizar README (sección demo reproducible + recuperación contraseña) y ROADMAP (marcar A/B/C hechos).
- [ ] Memoria final 20-25 págs en `docs/memoria/` (empezada en el clon de la VM en `~/repos/gigsfy/docs/memoria/01-introduccion-y-objetivos.md` — copiar al PC si se retoma ahí). Apartados: introducción, objetivos, requisitos, diseño (diagramas), implementación, pruebas, conclusiones, líneas futuras.
- [ ] Vídeo de la app (lo graba Miguel; guion ya entregado en sesión anterior, actualizar con mapa y reset de contraseña).

## Decisiones tomadas

- Alcance acordado con Miguel: A (recuperar contraseña) + B (mapa eventos) + C (seeder único). Sin chat en tiempo real; despliegue no necesario para la entrega.
- Reset de contraseña por código de 6 dígitos (mejor UX móvil que enlace) usando la tabla `password_reset_tokens` existente.

## Entorno (gotchas)

- MySQL no arranca solo: si el puerto 3306 no responde, lanzar `cd /c/laragon/bin/mysql/mysql-8.4.3-winx64 && ./bin/mysqld.exe --defaults-file=my.ini --console` en segundo plano.
- PHP correcto: `C:\laragon\bin\php\php-8.3.30-Win32-vs16-x64\php.exe`. Node correcto: `C:\laragon\bin\nodejs\node-v22`. No hay python en PATH (sí en `/c/laragon/bin/python/python-3.13`).
- Backend se sirve con `backend-fresh\start-backend.bat` (HTTP Range). Frontend: `npx expo start -c`.
