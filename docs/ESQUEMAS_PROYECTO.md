# 📋 Esquemas y Arquitectura del TFC

## 🏗️ Arquitectura General

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Native  │    │   Laravel API   │    │   MySQL DB      │
│   (Frontend)    │◄──►│   (Backend)     │◄──►│   (Database)    │
│                 │    │                 │    │                 │
│ • Login/Registro│    │ • REST Endpoints│    │ • Users         │
│ • Lista Eventos │    │ • Auth (Sanctum)│    │ • Events        │
│ • Detalle Evento│    │ • Validaciones  │    │ • Applications  │
│ • Perfil Usuario│    │ • Relaciones    │    │ • Messages      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📱 Pantallas Implementadas

### 1. Login / Registro
- **Funcionalidad**: Autenticación de usuarios
- **Roles**: Artista / Promotor
- **Validaciones**: Email, contraseña mínima 6 caracteres
- **Estado**: ✅ Completado con datos mock

### 2. Lista de Eventos
- **Funcionalidad**: Catálogo de eventos disponibles
- **Filtros**: Por tipo (Festival, Concierto, Showcase)
- **Búsqueda**: Por nombre, descripción o ubicación
- **Estado**: ✅ Completado con datos mock

### 3. Detalle de Evento
- **Funcionalidad**: Información completa del evento
- **Inscripción**: Solo para artistas
- **Gestión**: Ver aplicaciones (solo promotores)
- **Estado**: ✅ Completado con datos mock

### 4. Perfil de Usuario
- **Funcionalidad**: Información personal y profesional
- **Estadísticas**: Eventos participados, valoración
- **Configuración**: Notificaciones, perfil público
- **Estado**: ✅ Completado con datos mock

## 🔌 Endpoints API

### Autenticación
```
POST /api/register     - Registro de usuarios
POST /api/login        - Inicio de sesión
POST /api/logout       - Cierre de sesión
GET  /api/user         - Perfil de usuario
PUT  /api/user         - Actualizar perfil
```

### Eventos
```
GET    /api/events           - Listar eventos (con filtros)
GET    /api/events/{id}      - Detalle de evento
POST   /api/events           - Crear evento (promotores)
PUT    /api/events/{id}      - Actualizar evento
DELETE /api/events/{id}      - Eliminar evento
POST   /api/events/{id}/apply - Inscribirse a evento
GET    /api/events/{id}/applications - Ver aplicaciones
```

## 🗄️ Modelo de Datos

### Users (Usuarios)
```sql
- id (PK)
- name (string)
- email (unique)
- password (hashed)
- role (enum: artista, promotor)
- phone (nullable)
- location (nullable)
- bio (text, nullable)
- genres (json, nullable) - Para artistas
- avatar (string, nullable)
- verified (boolean, default: false)
- timestamps
```

### Events (Eventos)
```sql
- id (PK)
- name (string)
- description (text)
- date (date)
- time (string)
- location (string)
- type (string) - Festival, Concierto, Showcase
- requirements (text, nullable)
- capacity (integer, nullable)
- budget (decimal, nullable)
- image (string, nullable)
- status (enum: active, cancelled, completed)
- promotor_id (FK → users)
- timestamps
```

### Applications (Solicitudes)
```sql
- id (PK)
- message (text, nullable)
- status (enum: pending, accepted, rejected)
- event_id (FK → events)
- artist_id (FK → users)
- timestamps
- unique(event_id, artist_id)
```

## 🔄 Flujo Funcional Demo

### 1. Flujo de Artista
```
1. Login/Registro → Elige rol "Artista"
2. Dashboard → Ve lista de eventos disponibles
3. Toca evento → Ve detalles completos
4. "Inscribirme" → Envía solicitud con mensaje
5. Confirmación → Ve estado "Ya estás inscrito"
```

### 2. Flujo de Promotor
```
1. Login/Registro → Elige rol "Promotor"
2. Dashboard → Ve lista de eventos (puede crear)
3. Toca evento → Ve detalles y aplicaciones
4. Gestiona solicitudes → Acepta/rechaza artistas
5. Ver estadísticas → Eventos activos, completados
```

## 🎨 UI/UX Design System

### Colores
- **Primary**: #6366f1 (Indigo)
- **Success**: #10b981 (Green)
- **Warning**: #f59e0b (Amber)
- **Error**: #ef4444 (Red)
- **Background**: #f8fafc (Slate-50)
- **Surface**: #ffffff (White)

### Tipografía
- **Títulos**: 24px, Bold, #1e293b
- **Subtítulos**: 18px, SemiBold, #1e293b
- **Body**: 14px, Regular, #64748b
- **Labels**: 12px, Medium, #64748b

### Componentes
- **Cards**: Bordes redondeados 16px, sombra sutil
- **Buttons**: Bordes redondeados 12px, altura 48px
- **Inputs**: Bordes redondeados 12px, padding 16px
- **Chips**: Bordes redondeados 20px, padding 8px

## 📊 Datos de Demo

### Eventos Mock
1. **Festival de Música Independiente**
   - Fecha: 15/06/2024, Madrid
   - Presupuesto: €1,500
   - Capacidad: 10 artistas
   - 7 aplicaciones (4 aceptadas, 3 pendientes)

2. **Noche Acústica**
   - Fecha: 28/05/2024, Barcelona
   - Presupuesto: €300
   - Capacidad: 3 artistas
   - 2 aplicaciones (1 aceptada, 1 pendiente)

3. **Showcase de DJs Electrónicos**
   - Fecha: 10/07/2024, Valencia
   - Presupuesto: €800
   - Capacidad: 5 artistas
   - 4 aplicaciones (2 aceptadas, 2 pendientes)

## 🚀 Tecnologías Implementadas

### Frontend (React Native + Expo)
- ✅ Navigation con React Navigation
- ✅ Gestión de estado con Context API
- ✅ Peticiones HTTP con Axios
- ✅ Componentes UI nativos
- ✅ Diseño responsive

### Backend (Laravel)
- ✅ API RESTful
- ✅ Autenticación con Sanctum
- ✅ Validaciones de formularios
- ✅ Relaciones Eloquent
- ✅ Migraciones de base de datos

### Base de Datos (MySQL)
- ✅ Diseño relacional
- ✅ Índices optimizados
- ✅ Restricciones de integridad
- ✅ Tipos de datos apropiados

## 🎯 MVP para Tutoría - Checklist

### ✅ Completado
- [x] Estructura del proyecto completa
- [x] Backend Laravel con endpoints definidos
- [x] Frontend React Native con 4 pantallas
- [x] Flujo funcional artista completo
- [x] Datos mock para demostración
- [x] Diseño UI/UX consistente
- [x] Documentación técnica

### 🔄 Para la tutoría
1. **Mostrar estructura del proyecto**
2. **Demostrar flujo en Expo Go**
3. **Explicar arquitectura MVC**
4. **Mostrar endpoints API**
5. **Presentar modelo de datos**

### 🚀 Próximos pasos (post-tutoría)
- [ ] Conectar frontend con backend real
- [ ] Implementar chat mensajería
- [ ] Sistema de valoraciones
- [ ] Notificaciones push
- [ ] Subida de archivos multimedia
- [ ] Geolocalización de eventos
