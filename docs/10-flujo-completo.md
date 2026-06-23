# Capítulo 10 — Flujo Completo de una Petición

Este capítulo traza el camino completo de dos peticiones: un **registro** y una **petición protegida**, desde que el cliente las envía hasta que recibe la respuesta.

---

## Flujo 1: Registro de usuario (`POST /auth/register`)

### El cliente envía:

```http
POST http://localhost:3000/auth/register
Content-Type: application/json

{
  "email": "usuario@ejemplo.com",
  "password": "miContraseña123"
}
```

---

### Paso 1: `server.ts` — El punto de entrada

```typescript
// server.ts
import "dotenv/config";       // ← 1. Carga el .env
import app from "./app.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {      // ← 2. El servidor ya está escuchando
  console.log(`Server is running on port ${PORT}`);
})
```

El servidor ya estaba corriendo. Recibe la petición HTTP en el puerto 3000.

---

### Paso 2: `app.ts` — Middlewares y enrutamiento

```typescript
// app.ts
const app = express();

app.use(express.json());           // ← 3. Parsea el body JSON
app.use('/auth', authRoutes);      // ← 4. El path '/auth/register' coincide
app.use('/users', userRoutes);
```

`express.json()` convierte el body de la petición (que llega como texto) en un objeto JavaScript. Sin esto, `req.body` sería `undefined`.

Express revisa qué ruta coincide con `/auth/register` y lo delega a `authRoutes`.

---

### Paso 3: `authRoutes.ts` — Encuentra el handler

```typescript
// authRoutes.ts
router.post('/register', register);   // ← 5. POST /register coincide
```

La petición era `POST` a `/auth/register`. Express quita el prefijo `/auth` y busca `/register` dentro de `authRoutes`. Encuentra el handler: la función `register`.

No hay middleware de autenticación aquí (es una ruta pública).

---

### Paso 4: `authController.ts` — La lógica de negocio

```typescript
// authController.ts
export const register = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;   // ← 6. Extrae datos del body
  
  // ← 7. Validaciones
  if (!email) { res.status(400)...; return; }
  if (!password) { res.status(400)...; return; }
  
  // ← 8. Llama al servicio de password
  const hashedPassword = await hashPassword(password);
```

---

### Paso 5: `password.services.ts` — Hashing

```typescript
// password.services.ts
export const hashPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, SALT_ROUNDS);  // ← 9. bcrypt hashea
}
```

bcrypt toma `"miContraseña123"` y produce algo como:
```
$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
```

El proceso tarda ~100ms intencionalmente (10 rounds).

---

### Paso 6: De vuelta en `authController.ts` — Guarda en BD

```typescript
  const user = await prisma.user.create({    // ← 10. Crea en PostgreSQL
    data: {
      email: "usuario@ejemplo.com",
      password: "$2b$10$N9q..."             // el hash, nunca el original
    },
  });
  // user = { id: 1, email: "usuario@ejemplo.com", password: "$2b$10$..." }
```

---

### Paso 7: `models/user.ts` → PostgreSQL

```typescript
// models/user.ts - la instancia de Prisma
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
```

Prisma traduce el método `prisma.user.create()` a SQL y lo ejecuta:
```sql
INSERT INTO "User" (email, password) VALUES ('usuario@ejemplo.com', '$2b$10$...')
RETURNING *;
```

PostgreSQL guarda el registro y devuelve el usuario creado con su `id` autoincremental.

---

### Paso 8: De vuelta en `authController.ts` — Genera el token

```typescript
  const token = generateToken(user);    // ← 11. Llama al servicio de JWT
```

---

### Paso 9: `auth.service.ts` — Genera el JWT

```typescript
// auth.service.ts
export const generateToken = (user: User): string => {
  return jwt.sign(
    { id: 1, email: "usuario@ejemplo.com" },  // payload
    "mysecret",                                 // JWT_SECRET
    { expiresIn: '1h' }                        // vence en 1 hora
  )
  // ← 12. Devuelve "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

### Paso 10: El controlador responde

```typescript
  res.status(201).json({ token });    // ← 13. Respuesta al cliente
```

---

### El cliente recibe:

```json
HTTP/1.1 201 Created
Content-Type: application/json

{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Resumen visual del flujo de registro:**

```
Cliente
  │
  │ POST /auth/register { email, password }
  ▼
server.ts (escucha el puerto 3000)
  │
  ▼
app.ts → express.json() → app.use('/auth', authRoutes)
  │
  ▼
authRoutes.ts → router.post('/register', register)
  │
  ▼
authController.ts → register()
  │                    │
  │              hashPassword()  ← password.services.ts
  │                    │
  │              prisma.user.create()  ← models/user.ts → PostgreSQL
  │                    │
  │              generateToken()  ← auth.service.ts
  │
  ▼
res.status(201).json({ token })
  │
  ▼
Cliente recibe { token: "eyJ..." }
```

---

## Flujo 2: Petición protegida (`GET /users`)

El usuario ya tiene su token del paso anterior.

### El cliente envía:

```http
GET http://localhost:3000/users
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

### Pasos 1-3: (iguales al flujo anterior)

El servidor recibe la petición → `app.ts` la parsea → `app.use('/users', userRoutes)` la delega.

---

### Paso 4: `userRoutes.ts` — El middleware primero

```typescript
// userRoutes.ts
router.get('/', autenticationToken, getAllUsers);
```

Express ejecuta los handlers en orden. Primero ejecuta `autenticationToken`:

```typescript
const autenticationToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  // authHeader = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  
  const token = authHeader && authHeader.split(' ')[1];
  // token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  
  if (!token) {
    return res.status(401).json({ message: 'No autorizado' });
    // No llegamos aquí porque sí hay token
  }
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'No tienes derecho' });
      // No llegamos aquí porque el token es válido
    }
    next();  // ← El token es válido, continúa al siguiente handler
  });
}
```

`jwt.verify()` verifica que:
1. El token no fue modificado (la firma coincide con `JWT_SECRET`)
2. El token no ha vencido (compara `exp` con la hora actual)

Si todo está bien, llama a `next()` que pasa al siguiente handler: `getAllUsers`.

---

### Paso 5: `usersControllers.ts` — La lógica

```typescript
export const getAllUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany();  // ← Consulta PostgreSQL
    res.status(200).json(users);                 // ← Responde con la lista
  } catch (error) {
    res.status(500).json({ message: 'hubo un error' });
  }
}
```

Prisma ejecuta:
```sql
SELECT * FROM "User";
```

Y devuelve un array de usuarios.

---

### El cliente recibe:

```json
HTTP/1.1 200 OK
Content-Type: application/json

[
  {
    "id": 1,
    "email": "usuario@ejemplo.com",
    "password": "$2b$10$..."
  }
]
```

---

## Flujo 3: Token inválido o vencido

Si el cliente envía un token incorrecto o vencido:

```http
GET http://localhost:3000/users
Authorization: Bearer token_invalido_aqui
```

El middleware `autenticationToken` llama a `jwt.verify()`. Como el token es inválido, el callback recibe un error:

```typescript
jwt.verify(token, JWT_SECRET, (err, user) => {
  if (err) {
    // err podría ser:
    // JsonWebTokenError: invalid signature
    // TokenExpiredError: jwt expired
    console.log('Error de autenticación:', err);
    return res.status(403).json({ message: 'No tienes derecho' });
    // ← La ejecución para aquí, nunca llega al controlador
  }
  next();
});
```

El controlador `getAllUsers` nunca se ejecuta. El cliente recibe:

```json
HTTP/1.1 403 Forbidden
{
  "message": "No tienes derecho"
}
```

---

## El ciclo de vida completo de un usuario

```
1. POST /auth/register
   → Se crea el usuario en BD
   → Se devuelve token JWT (vence en 1h)

2. Cliente guarda el token (localStorage, cookie, etc.)

3. GET /users (con token)
   → Middleware verifica el token
   → Se devuelven todos los usuarios

4. [1 hora después] GET /users (con token vencido)
   → Middleware rechaza con 403
   → Cliente debe hacer login nuevamente

5. POST /auth/login
   → Se verifica email y contraseña
   → Se devuelve nuevo token JWT (otra hora más)

6. El ciclo continúa...
```

---

[← Anterior: Modelos e Interfaces](./09-modelos-e-interfaces.md) | [Siguiente: Cómo Ejecutar →](./11-como-ejecutar.md)
