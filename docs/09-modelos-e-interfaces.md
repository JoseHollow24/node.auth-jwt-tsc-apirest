# Capítulo 09 — Modelos e Interfaces

La carpeta `src/models/` tiene tres archivos con responsabilidades distintas:

| Archivo | Tipo | Propósito |
|---------|------|-----------|
| `user.interface.ts` | Interface TypeScript | Define la forma del objeto User en el código |
| `jwt.interface.ts` | Interface TypeScript | Define la forma del payload JWT |
| `user.ts` | Instancia Prisma | Conexión a la base de datos |

---

## `user.interface.ts` — La forma del Usuario

```typescript
export interface User {
  id: number;
  email: string;
  password: string;
}
```

### ¿Qué es una interface en TypeScript?

Una interface es un **contrato de tipos**. No genera código JavaScript, solo existe en TypeScript para verificar que los objetos tienen la forma correcta en tiempo de compilación.

Esta interface dice: "un objeto `User` siempre tiene `id` (number), `email` (string) y `password` (string)".

### ¿Por qué definir una interface si Prisma ya genera tipos?

Prisma genera su propio tipo `User` a partir del schema. Entonces, ¿por qué existe esta interface?

Hay dos razones posibles:
1. **Antes de tener Prisma**: Cuando se empezó el proyecto con queries SQL directas, no había tipos automáticos.
2. **Para servicios**: El servicio `auth.service.ts` recibe un `User` como parámetro. Podría usar el tipo de Prisma, pero la interface propia es más explícita sobre qué campos necesita.

> **Nota para el futuro:** En un proyecto maduro con Prisma, generalmente se importa el tipo de `@prisma/client` directamente: `import type { User } from '@prisma/client'`. Pero ambos enfoques son válidos.

---

## `jwt.interface.ts` — El Payload del Token

```typescript
export interface JwtPayload {
  id: number;
  email: string;
}
```

Esta interface define qué datos van dentro del token JWT.

**¿Por qué no incluye `password`?**

El payload de un JWT no está encriptado, solo codificado en Base64. Cualquiera puede leer su contenido. Incluir la contraseña (ni siquiera el hash) sería una vulnerabilidad de seguridad.

**¿Dónde se usa esta interface?**

Actualmente está definida pero no se usa directamente en el código del proyecto. Podría usarse para tipar el resultado de `jwt.verify()`:

```typescript
// Uso potencial
const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
console.log(decoded.id);    // TypeScript sabe que existe .id
console.log(decoded.email); // TypeScript sabe que existe .email
```

---

## `user.ts` — La Instancia de Prisma (Conexión a BD)

```typescript
import "dotenv/config";
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

export default prisma;
```

Este archivo tiene una responsabilidad muy específica: **exportar una sola instancia de PrismaClient** para que toda la aplicación la comparta.

### Explicación línea por línea

**`import "dotenv/config"`**
Carga las variables de entorno del `.env`. Necesario aquí porque `DATABASE_URL` se usa en la siguiente línea.

**`const pool = new Pool({ connectionString: process.env.DATABASE_URL })`**
Crea un **pool de conexiones** de PostgreSQL usando el driver `pg`. Un pool es un conjunto de conexiones abiertas y listas para usarse. En lugar de abrir y cerrar una conexión por cada query (lento), el pool reutiliza conexiones existentes.

```
DATABASE_URL = "postgresql://josesaurio:123456@localhost:5432/mydb"
                              ↑         ↑          ↑        ↑    ↑
                           usuario   password    host    puerto  bd
```

**`const adapter = new PrismaPg(pool)`**
`PrismaPg` es el **adaptador** que conecta Prisma con el pool de `pg`. Sin el adaptador, Prisma crearía sus propias conexiones independientes del pool.

Esta arquitectura (Prisma + adaptador + pool de pg) es la forma recomendada cuando necesitas control fino sobre las conexiones (importante en ambientes de producción con muchas conexiones simultáneas).

**`const prisma = new PrismaClient({ adapter })`**
Crea el cliente de Prisma pasándole el adaptador. Este es el objeto que usas en los controladores: `prisma.user.findMany()`, `prisma.user.create()`, etc.

**`export default prisma`**
Exporta la instancia como **default export**. Esto permite importarla con cualquier nombre:

```typescript
import prisma from '../models/user.js';          // nombre estándar
import db from '../models/user.js';              // también válido
import myCustomDb from '../models/user.js';      // también válido
```

### ¿Por qué un singleton?

Si cada controlador creara su propio `PrismaClient`, terminarías con múltiples instancias, cada una con su propio pool de conexiones. En PostgreSQL, cada conexión consume memoria en el servidor. Con decenas de rutas, podrías agotar el límite de conexiones de PostgreSQL (por defecto 100).

Con el singleton, toda la aplicación comparte un solo pool, lo que es más eficiente.

---

## La diferencia entre Interface y Model en este proyecto

| | Interface | Model (user.ts) |
|--|-----------|-----------------|
| ¿Genera código JS? | No | Sí |
| ¿Existe en runtime? | No | Sí |
| Propósito | Verificación de tipos en compilación | Conexión y operaciones en BD |
| ¿Cuándo se usa? | En parámetros y retornos de funciones | En controladores para queries |

---

## Relación entre los modelos y el schema de Prisma

```
prisma/schema.prisma           src/models/
      │                              │
      │  model User {                │  interface User {
      │    id    Int  @id            │    id: number;
      │    email String @unique  →   │    email: string;
      │    password String           │    password: string;
      │  }                           │  }
      │                              │
      ↓                              ↓
PostgreSQL tabla "User"    TypeScript type safety
```

El schema de Prisma define la estructura real de la base de datos. La interface de TypeScript refleja esa misma estructura para que el compilador pueda verificar que estás usando los datos correctamente.

---

[← Anterior: Servicios](./08-servicios.md) | [Siguiente: Flujo Completo →](./10-flujo-completo.md)
