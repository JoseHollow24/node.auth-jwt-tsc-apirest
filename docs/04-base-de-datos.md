# Capítulo 04 — Base de Datos con Prisma

## ¿Qué es Prisma?

Prisma es un **ORM (Object Relational Mapper)**. Su trabajo es hacer de puente entre tu código TypeScript y tu base de datos PostgreSQL.

Sin Prisma, harías queries SQL manuales así:
```sql
SELECT * FROM "User" WHERE email = 'user@email.com';
```

Con Prisma, lo haces así en TypeScript:
```typescript
const user = await prisma.user.findUnique({ where: { email } });
```

Prisma te da:
- **Queries completamente tipadas** (TypeScript sabe exactamente qué campos devuelve)
- **Autocompletado** en tu editor
- **Migraciones automáticas** cuando cambias el schema
- **Validación en tiempo de compilación** (no puedes buscar por un campo que no existe)

---

## El Schema (`prisma/schema.prisma`)

El schema es la **fuente de verdad** de tu base de datos. Aquí defines qué tablas existen y qué columnas tienen.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
}

model User {
  id       Int    @id @default(autoincrement())
  email    String @unique
  password String
}
```

### Desglose línea por línea:

**`generator client`**: Le dice a Prisma que genere un cliente de JavaScript/TypeScript. Esto es lo que te permite usar `prisma.user.findMany()` en tu código.

**`datasource db`**: Especifica que la base de datos es PostgreSQL. La URL de conexión viene del `prisma.config.ts`.

**`model User`**: Define la tabla `User` con tres columnas:

| Campo | Tipo | Decorador | Significado |
|-------|------|-----------|-------------|
| `id` | `Int` | `@id @default(autoincrement())` | Clave primaria, se incrementa automáticamente (1, 2, 3...) |
| `email` | `String` | `@unique` | No pueden existir dos usuarios con el mismo email |
| `password` | `String` | - | Almacena el hash de la contraseña |

---

## Migraciones

Una migración es un archivo SQL que registra **qué cambió** en la base de datos y **cuándo**. Prisma las genera automáticamente.

### Archivo de migración

El archivo en `prisma/migrations/20260623182824_user_mydb/migration.sql` contiene el SQL que Prisma ejecutó para crear la tabla:

```sql
-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
```

### Comandos de Prisma más importantes

```bash
# Crea una migración nueva y la aplica (modo desarrollo)
npx prisma migrate dev --name nombre_de_la_migracion

# Aplica migraciones en producción
npx prisma migrate deploy

# Genera el cliente de Prisma (después de cambiar el schema)
npx prisma generate

# Abre Prisma Studio (interfaz visual de la BD)
npx prisma studio

# Ver el estado de las migraciones
npx prisma migrate status
```

> **¿Cuándo usar `migrate dev` vs `migrate deploy`?**
> - `migrate dev`: En tu máquina local. Puede hacer cambios destructivos y borra datos de prueba.
> - `migrate deploy`: En producción. Solo aplica migraciones pendientes, no crea nuevas.

---

## La conexión a la base de datos (`src/models/user.ts`)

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

### ¿Qué está pasando aquí? (Explicación detallada)

Este archivo configura la conexión a la base de datos usando tres capas:

#### 1. `Pool` de `pg`
```typescript
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
```

Un **pool de conexiones** es un conjunto de conexiones abiertas a la base de datos que se reutilizan. En lugar de abrir y cerrar una conexión por cada query (lo cual es costoso), el pool mantiene varias conexiones listas para usar.

`pg` es el driver oficial de PostgreSQL para Node.js. El `Pool` maneja esto automáticamente.

#### 2. `PrismaPg` (adaptador)
```typescript
const adapter = new PrismaPg(pool);
```

`PrismaPg` es el **adaptador** que permite a Prisma usar el pool de `pg` en lugar de crear sus propias conexiones. Esto da más control sobre cómo se gestionan las conexiones.

#### 3. `PrismaClient`
```typescript
const prisma = new PrismaClient({ adapter });
```

`PrismaClient` es el objeto principal de Prisma con el que interactúas en tu código. Le pasamos el adaptador para que use el pool que configuramos.

#### ¿Por qué `export default prisma`?

Se exporta como **singleton** — una sola instancia compartida por toda la aplicación. Esto es importante porque si cada archivo creara su propio `PrismaClient`, terminarías con decenas de pools de conexión abiertos, lo que satura la base de datos.

---

## Cómo se usa Prisma en los controladores

Una vez que tienes la instancia de Prisma, puedes hacer operaciones CRUD completas:

```typescript
import prisma from '../models/user.js';

// Crear un usuario
const user = await prisma.user.create({
  data: { email, password: hashedPassword }
});

// Buscar un usuario por email
const user = await prisma.user.findUnique({
  where: { email }
});

// Buscar un usuario por ID
const user = await prisma.user.findUnique({
  where: { id: userId }
});

// Obtener todos los usuarios
const users = await prisma.user.findMany();

// Actualizar un usuario
const user = await prisma.user.update({
  where: { id: userId },
  data: { email, password: hashedPassword }
});

// Eliminar un usuario
await prisma.user.delete({
  where: { id: userId }
});
```

---

## Error P2002: Email duplicado

Cuando intentas crear un usuario con un email que ya existe, Prisma lanza un error con código `P2002` (violación de restricción única). El controlador lo captura así:

```typescript
} catch (error: any) {
  if (error?.code === 'P2002') {
    res.status(400).json({ message: 'El email ya está registrado' });
    return;
  }
  res.status(500).json({ message: 'hubo un error en el registro' });
}
```

Prisma usa códigos de error específicos para que puedas manejar cada caso de forma granular.

---

[← Anterior: Configuración del Entorno](./03-configuracion-entorno.md) | [Siguiente: Autenticación JWT →](./05-autenticacion-jwt.md)
