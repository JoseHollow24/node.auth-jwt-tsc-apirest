# Capítulo 08 — Servicios

Los servicios contienen **lógica de negocio reutilizable** que no está atada a una ruta o controlador específico. Son funciones puras que hacen una cosa y la hacen bien.

En este proyecto hay dos servicios:
1. `password.services.ts` — Todo lo relacionado con contraseñas
2. `auth.service.ts` — Todo lo relacionado con tokens JWT

---

## `password.services.ts` — Servicio de Contraseñas

```typescript
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

export const hashPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, SALT_ROUNDS);
}

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(password, hash);
}
```

### ¿Qué es bcrypt?

bcrypt es un **algoritmo de hashing** diseñado específicamente para contraseñas. A diferencia de algoritmos como MD5 o SHA256 (que son rápidos por diseño), bcrypt es **intencionalmente lento**, lo que lo hace resistente a ataques de fuerza bruta.

### ¿Qué es un "salt"?

Un salt es un valor aleatorio que se añade a la contraseña antes de hashearla. Sirve para dos cosas:

1. **Evitar rainbow tables**: Una rainbow table es una lista precalculada de hashes. Sin salt, dos usuarios con la misma contraseña tendrían el mismo hash. Con salt, aunque tengan la misma contraseña, sus hashes son diferentes.

2. **Añadir aleatoriedad**: Aunque el atacante sepa el algoritmo, sin el salt no puede precalcular los hashes.

### ¿Qué son los `SALT_ROUNDS`?

```typescript
const SALT_ROUNDS = 10;
```

`SALT_ROUNDS` (también llamado "cost factor") controla cuántas veces se aplica el algoritmo de hashing. Cada incremento duplica el tiempo de cómputo:

| Rounds | Tiempo aproximado | Recomendación |
|--------|-------------------|---------------|
| 8 | ~40ms | Mínimo aceptable |
| 10 | ~100ms | Estándar (este proyecto) |
| 12 | ~400ms | Para datos muy sensibles |
| 14 | ~1.5s | Muy lento para UX |

10 rounds es el balance estándar entre seguridad y rendimiento.

---

### `hashPassword(password)`

```typescript
export const hashPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, SALT_ROUNDS);
}
```

**¿Qué hace `bcrypt.hash()`?**

1. Genera un salt aleatorio
2. Combina el salt con la contraseña
3. Aplica el algoritmo de hashing 2^10 (1024) veces
4. Devuelve una cadena que incluye el algoritmo, los rounds, el salt y el hash:

```
$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
 ↑   ↑  ↑──────────────────────────────────────────────────────
 │   │  salt (22 chars) + hash (31 chars)
 │   SALT_ROUNDS
 versión de bcrypt
```

Esta cadena contiene **toda la información necesaria para verificar la contraseña**, por eso `comparePassword` no necesita que le pases el salt.

---

### `comparePassword(password, hash)`

```typescript
export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(password, hash);
}
```

**¿Qué hace `bcrypt.compare()`?**

1. Extrae el salt del hash almacenado
2. Hashea la contraseña enviada usando ese mismo salt y los mismos rounds
3. Compara el resultado con el hash almacenado
4. Devuelve `true` si coinciden, `false` si no

**¿Por qué no podemos simplemente comparar los strings directamente?**

Porque un hash es de una sola vía. No puedes "deshacer" un hash para obtener la contraseña original. La única forma de saber si coinciden es hashear la nueva contraseña con los mismos parámetros y comparar los resultados.

---

## `auth.service.ts` — Servicio de Autenticación

```typescript
import type { User } from '../models/user.interface.js'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret'

export const generateToken = (user: User): string => {
  return jwt.sign(
    { id: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: '1h' }
  )
}
```

### `generateToken(user)`

Recibe un objeto `User` y genera un JWT firmado.

**Parámetros de `jwt.sign()`:**

1. **Payload** `{ id: user.id, email: user.email }` — Los datos que quieres incluir en el token. Solo `id` y `email`; nunca el `password`.

2. **Secret** `JWT_SECRET` — La clave secreta para firmar el token. Si alguien tiene esta clave, puede generar tokens válidos. Por eso debe ser larga, aleatoria y nunca exponerse.

3. **Options** `{ expiresIn: '1h' }` — Opciones del token. `expiresIn` acepta:
   - `'1h'` — 1 hora
   - `'30m'` — 30 minutos
   - `'7d'` — 7 días
   - `3600` — 3600 segundos

### `JWT_SECRET || 'default-secret'`

Si `process.env.JWT_SECRET` no está definido (no hay `.env`), usa `'default-secret'` como fallback. Esto es solo para que el código no crashee en desarrollo, pero en producción **siempre debe estar definido**. Un secreto débil o predecible es una vulnerabilidad grave.

---

## ¿Por qué separar en servicios?

Imagina que el registro y la actualización de usuario necesitan hashear la contraseña. Sin un servicio, tendrías el mismo código de bcrypt en dos lugares:

```typescript
// authController.ts
const hashedPassword = await bcrypt.hash(password, 10);

// usersControllers.ts
const hashedPassword = await bcrypt.hash(password, 10);
```

Con el servicio, ambos controladores importan `hashPassword`:

```typescript
import { hashPassword } from '../services/password.services.js';

// authController.ts
const hashedPassword = await hashPassword(password);

// usersControllers.ts
const hashedPassword = await hashPassword(password);
```

**Beneficios:**
- Si cambias los `SALT_ROUNDS`, solo lo cambias en un lugar
- Si cambias de bcrypt a argon2 (otro algoritmo), solo tocas el servicio
- El código de los controladores es más limpio y legible

---

## Funciones async y await

Ambos servicios son `async` porque las operaciones de bcrypt y JWT son operaciones que pueden tardar (especialmente el hashing de bcrypt con 10 rounds).

```typescript
// Sin async/await (callback style - más difícil de leer)
bcrypt.hash(password, SALT_ROUNDS, (err, hash) => {
  // usar hash aquí
});

// Con async/await (más limpio)
const hash = await bcrypt.hash(password, SALT_ROUNDS);
// usar hash aquí
```

`async/await` es azúcar sintáctica sobre Promises, pero hace el código mucho más legible y fácil de debuggear.

---

[← Anterior: Controladores](./07-controladores.md) | [Siguiente: Modelos e Interfaces →](./09-modelos-e-interfaces.md)
