# Capítulo 06 — Rutas y Endpoints

## Mapa de rutas completo

El servidor corre en `http://localhost:3000`.

| Método | Endpoint | Auth requerida | Descripción |
|--------|----------|----------------|-------------|
| `POST` | `/auth/register` | No | Registrar nuevo usuario |
| `POST` | `/auth/login` | No | Iniciar sesión |
| `POST` | `/users` | Sí (JWT) | Crear usuario (admin) |
| `GET` | `/users` | Sí (JWT) | Listar todos los usuarios |
| `GET` | `/users/:id` | Sí (JWT) | Obtener usuario por ID |
| `PUT` | `/users/:id` | Sí (JWT) | Actualizar usuario |
| `DELETE` | `/users/:id` | Sí (JWT) | Eliminar usuario |

---

## Rutas Públicas (`src/routes/authRoutes.ts`)

```typescript
import express from "express";
import { login, register } from "../controllers/authController.js";

const router = express.Router();

router.post('/register', register);
router.post('/login', login);

export default router;
```

Estas rutas se montan en `/auth` (en `app.ts`), por eso son `/auth/register` y `/auth/login`.

No tienen middleware de autenticación porque son las rutas de **acceso público** — son las que el usuario usa antes de tener un token.

---

## Rutas Protegidas (`src/routes/userRoutes.ts`)

```typescript
router.post('/', autenticationToken, createUser);
router.get('/', autenticationToken, getAllUsers);
router.get('/:id', autenticationToken, getUserById);
router.put('/:id', autenticationToken, updateUser);
router.delete('/:id', autenticationToken, deleteUser);
```

Estas rutas se montan en `/users`. Todas pasan por el middleware `autenticationToken` antes de llegar al controlador.

---

## Documentación de cada endpoint

---

### `POST /auth/register`

Crea un nuevo usuario en el sistema.

**Request Body:**
```json
{
  "email": "usuario@ejemplo.com",
  "password": "miContraseña123"
}
```

**Respuesta exitosa (201):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errores posibles:**

| Código | Condición | Respuesta |
|--------|-----------|-----------|
| `400` | Falta email | `{ "message": "Email es obligatorio" }` |
| `400` | Falta password | `{ "message": "Password es obligatorio" }` |
| `400` | Email ya existe | `{ "message": "El email ya está registrado" }` |
| `500` | Error del servidor | `{ "message": "hubo un error en el registro" }` |

---

### `POST /auth/login`

Autentica a un usuario existente y devuelve un token.

**Request Body:**
```json
{
  "email": "usuario@ejemplo.com",
  "password": "miContraseña123"
}
```

**Respuesta exitosa (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errores posibles:**

| Código | Condición | Respuesta |
|--------|-----------|-----------|
| `400` | Falta email | `{ "message": "Email es obligatorio" }` |
| `400` | Falta password | `{ "message": "Password es obligatorio" }` |
| `400` | Usuario no existe | `{ "message": "Usuario no encontrado" }` |
| `401` | Contraseña incorrecta | `{ "message": "usuaruio y contraseñas no coinciden" }` |

---

### `GET /users`

Devuelve la lista de todos los usuarios.

**Headers requeridos:**
```
Authorization: Bearer <token>
```

**Respuesta exitosa (200):**
```json
[
  {
    "id": 1,
    "email": "usuario@ejemplo.com",
    "password": "$2b$10$..." 
  },
  {
    "id": 2,
    "email": "otro@ejemplo.com",
    "password": "$2b$10$..."
  }
]
```

> **Nota de seguridad:** Esta respuesta devuelve el hash de la contraseña. En un sistema de producción, deberías excluir ese campo. Se puede hacer con `select: { id: true, email: true }` en la query de Prisma.

**Errores posibles:**

| Código | Condición | Respuesta |
|--------|-----------|-----------|
| `401` | Sin token | `{ "message": "No autorizado" }` |
| `403` | Token inválido/vencido | `{ "message": "No tienes derecho" }` |
| `500` | Error del servidor | `{ "message": "hubo un error, intente mas tarde" }` |

---

### `GET /users/:id`

Obtiene un usuario específico por su ID.

**Parámetros de URL:**
- `:id` — ID numérico del usuario

**Ejemplo:** `GET /users/1`

**Headers requeridos:**
```
Authorization: Bearer <token>
```

**Respuesta exitosa (200):**
```json
{
  "id": 1,
  "email": "usuario@ejemplo.com",
  "password": "$2b$10$..."
}
```

**Errores posibles:**

| Código | Condición | Respuesta |
|--------|-----------|-----------|
| `401` | Sin token | `{ "message": "No autorizado" }` |
| `403` | Token inválido | `{ "message": "No tienes derecho" }` |
| `404` | Usuario no encontrado | `{ "message": "Usuario no encontrado" }` |
| `500` | Error del servidor | `{ "message": "hubo un error, intente mas tarde" }` |

---

### `POST /users`

Crea un nuevo usuario (requiere autenticación).

**Headers requeridos:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "email": "nuevo@ejemplo.com",
  "password": "contraseña123"
}
```

**Respuesta exitosa (201):**
```json
{
  "id": 3,
  "email": "nuevo@ejemplo.com",
  "password": "$2b$10$..."
}
```

---

### `PUT /users/:id`

Actualiza los datos de un usuario.

**Ejemplo:** `PUT /users/1`

**Headers requeridos:**
```
Authorization: Bearer <token>
```

**Request Body** (campos opcionales):
```json
{
  "email": "nuevo_email@ejemplo.com",
  "password": "nuevaContraseña"
}
```

**Respuesta exitosa (200):**
```json
{
  "id": 1,
  "email": "nuevo_email@ejemplo.com",
  "password": "$2b$10$..."
}
```

> Si envías `password`, se hasheará automáticamente antes de guardarse.

---

### `DELETE /users/:id`

Elimina un usuario del sistema.

**Ejemplo:** `DELETE /users/1`

**Headers requeridos:**
```
Authorization: Bearer <token>
```

**Respuesta exitosa (200):**
```json
{
  "message": "Usuario 1 a sido eliminado correctamente"
}
```

---

## Cómo probar los endpoints

### Con cURL

```bash
# Registrar usuario
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456"}'

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456"}'

# Obtener usuarios (reemplaza <TOKEN> con el token del login)
curl http://localhost:3000/users \
  -H "Authorization: Bearer <TOKEN>"

# Obtener usuario por ID
curl http://localhost:3000/users/1 \
  -H "Authorization: Bearer <TOKEN>"
```

### Con Thunder Client / Postman

1. Registra un usuario con `POST /auth/register`
2. Copia el `token` de la respuesta
3. En las siguientes peticiones, agrega el header:
   - Key: `Authorization`
   - Value: `Bearer <token_copiado>`

---

## Cómo Express conecta rutas y controladores

En `app.ts`:
```typescript
app.use('/auth', authRoutes);    // todas las rutas de authRoutes.ts quedan bajo /auth
app.use('/users', userRoutes);   // todas las rutas de userRoutes.ts quedan bajo /users
```

En `userRoutes.ts`:
```typescript
router.get('/', autenticationToken, getAllUsers);   // GET /users
router.get('/:id', autenticationToken, getUserById); // GET /users/1, /users/42, etc.
```

Express combina el prefijo del `app.use` con la ruta del `router.get`, resultando en el endpoint final.

---

[← Anterior: Autenticación JWT](./05-autenticacion-jwt.md) | [Siguiente: Controladores →](./07-controladores.md)
