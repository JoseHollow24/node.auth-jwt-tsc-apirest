# Capítulo 05 — Autenticación con JWT

## ¿Qué es un JWT?

JWT son las siglas de **JSON Web Token**. Es un estándar (RFC 7519) para transmitir información de forma segura entre dos partes como un objeto JSON compacto y firmado digitalmente.

En términos prácticos: es una **cadena de texto** que el servidor genera cuando el usuario se autentica, y que el cliente envía en cada petición siguiente para demostrar que es quien dice ser.

Un JWT tiene este aspecto:
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJ1c2VyQGV4YW1wbGUuY29tIiwiaWF0IjoxNjAwMDAwMDAwLCJleHAiOjE2MDAwMDM2MDB9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
```

No te asustes. Está compuesto por tres partes separadas por puntos (`.`):

---

## Estructura de un JWT

```
HEADER.PAYLOAD.SIGNATURE
```

### 1. Header (Cabecera)
Codificado en Base64, contiene el tipo de token y el algoritmo de firma:
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```
`HS256` significa HMAC-SHA256, que es el algoritmo de firma.

### 2. Payload (Carga útil)
También en Base64. Contiene los **claims** (datos del usuario):
```json
{
  "id": 1,
  "email": "user@example.com",
  "iat": 1600000000,
  "exp": 1600003600
}
```
- `iat` = "issued at" (cuándo se creó el token, en Unix timestamp)
- `exp` = "expiration" (cuándo vence)

> **IMPORTANTE:** El payload está en Base64, que es solo una codificación, **NO una encriptación**. Cualquiera puede decodificarlo. Por eso **nunca metas datos sensibles como contraseñas** en el payload.

### 3. Signature (Firma)
Esta es la parte que hace al JWT seguro:
```
HMACSHA256(
  base64UrlEncode(header) + "." + base64UrlEncode(payload),
  JWT_SECRET
)
```
La firma usa el `JWT_SECRET` (que solo conoce el servidor) para garantizar que el token no fue modificado. Si alguien cambia el payload, la firma ya no coincide y el token es rechazado.

---

## JWT en este proyecto

### Generación del token (`src/services/auth.service.ts`)

```typescript
import type { User } from '../models/user.interface.js'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret'

export const generateToken = (user: User): string => {
  return jwt.sign(
    { id: user.id, email: user.email },  // payload
    JWT_SECRET,                           // secreto
    { expiresIn: '1h' }                  // opciones: vence en 1 hora
  )
}
```

**¿Qué hace `jwt.sign()`?**
1. Toma el payload `{ id, email }` y lo codifica en Base64
2. Lo firma con `JWT_SECRET` usando HS256
3. Devuelve la cadena JWT completa

**¿Por qué solo `id` y `email` en el payload?**
Son los datos mínimos necesarios para identificar al usuario. No se incluye `password` porque sería una vulnerabilidad de seguridad.

**¿Por qué `expiresIn: '1h'`?**
Los tokens deben tener una fecha de expiración. Si un token es robado, al menos dejará de ser válido después de una hora. En producción puedes usar tiempos más cortos (15min) combinados con refresh tokens.

---

### Validación del token (middleware en `src/routes/userRoutes.ts`)

```typescript
const autenticationToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'No autorizado' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.log('Error de autenticación:', err);
      return res.status(403).json({ message: 'No tienes derecho' });
    }
    next();
  });
}
```

**Paso 1: Extraer el token del header**
```typescript
const authHeader = req.headers['authorization'];
// authHeader podría ser: "Bearer eyJhbGc..."

const token = authHeader && authHeader.split(' ')[1];
// split(' ') → ["Bearer", "eyJhbGc..."]
// [1] → "eyJhbGc..."
```

El formato estándar es `Authorization: Bearer <token>`. El `split(' ')[1]` extrae solo la parte del token.

**Paso 2: Verificar que existe**
```typescript
if (!token) {
  return res.status(401).json({ message: 'No autorizado' });
}
```
`401 Unauthorized` = no enviaste credenciales.

**Paso 3: Verificar que es válido**
```typescript
jwt.verify(token, JWT_SECRET, (err, user) => {
  if (err) {
    return res.status(403).json({ message: 'No tienes derecho' });
  }
  next();
});
```
`jwt.verify()` intenta decodificar y validar el token. Si:
- El token fue modificado → error
- El token venció → error  
- El secreto no coincide → error

`403 Forbidden` = enviaste credenciales pero no son válidas.

Si todo está bien, llama a `next()` para pasar al controlador.

---

## Diferencia entre 401 y 403

| Código | Nombre | Cuándo usarlo |
|--------|--------|---------------|
| `401` | Unauthorized | No enviaste token (falta autenticación) |
| `403` | Forbidden | Enviaste token pero no es válido (no tienes permiso) |

---

## Cómo enviar el token en una petición

Una vez que el usuario tiene su token (del login o registro), debe enviarlo en cada petición a rutas protegidas:

```http
GET /users HTTP/1.1
Host: localhost:3000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Con cURL:
```bash
curl -H "Authorization: Bearer <tu_token>" http://localhost:3000/users
```

Con fetch en el frontend:
```javascript
const response = await fetch('http://localhost:3000/users', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

---

## ¿JWT vs Sesiones de servidor?

| | JWT | Sesiones |
|-|-----|---------|
| ¿Dónde se guarda el estado? | En el cliente (token) | En el servidor (memoria/DB) |
| ¿Escalable? | Sí (stateless) | Más difícil con múltiples servidores |
| ¿Se puede revocar? | No fácilmente | Sí, borrando la sesión |
| ¿Tamaño? | Más grande (cadena Base64) | Solo un ID de sesión |

JWT es ideal para APIs REST y arquitecturas de microservicios porque el servidor no necesita guardar estado.

---

[← Anterior: Base de Datos](./04-base-de-datos.md) | [Siguiente: Rutas y Endpoints →](./06-rutas-y-endpoints.md)
