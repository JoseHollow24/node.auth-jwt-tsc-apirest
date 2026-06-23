# Capítulo 03 — Configuración del Entorno

## Variables de entorno (`.env`)

El proyecto usa variables de entorno para separar la **configuración sensible** del código. Nunca hardcodeas una contraseña o secreto directamente en el código.

### Archivo `.env.template` (plantilla pública)

```env
PORT=
JWT_SECRET=
POSTGRES_USER=
POSTGRES_PASSWORD=
POSTGRES_DB=
DATABASE_URL=
```

Este archivo está en el repositorio y sirve como guía de qué variables necesitas configurar.

### Archivo `.env` (tu configuración local)

```env
PORT=3000
JWT_SECRET="mysecret"
POSTGRES_USER="josesaurio"
POSTGRES_PASSWORD="123456"
POSTGRES_DB="mydb"
DATABASE_URL="postgresql://josesaurio:123456@localhost:5432/mydb"
```

> **IMPORTANTE:** El archivo `.env` **no debe subirse a git** porque contiene credenciales. Está en el `.gitignore`.

### ¿Qué significa cada variable?

| Variable | Qué hace |
|----------|----------|
| `PORT` | Puerto en el que escucha el servidor Express (3000 por defecto) |
| `JWT_SECRET` | Clave secreta para firmar y verificar los tokens JWT. Debe ser una cadena larga y aleatoria en producción |
| `POSTGRES_USER` | Usuario de PostgreSQL |
| `POSTGRES_PASSWORD` | Contraseña del usuario de PostgreSQL |
| `POSTGRES_DB` | Nombre de la base de datos |
| `DATABASE_URL` | URL completa de conexión a PostgreSQL que usa Prisma |

### Formato de `DATABASE_URL`

```
postgresql://USUARIO:CONTRASEÑA@HOST:PUERTO/NOMBRE_BD
postgresql://josesaurio:123456@localhost:5432/mydb
```

---

## Docker — PostgreSQL en contenedor

En lugar de instalar PostgreSQL directamente en tu máquina, el proyecto usa **Docker** para correr la base de datos en un contenedor aislado.

### Archivo `docker-compose.yml`

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:14.23
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    ports:
      - "5432:5432"
    volumes:
      - './postgres:/var/lib/postgresql/data'
```

### ¿Qué hace cada parte?

```yaml
image: postgres:14.23       # Versión específica de PostgreSQL
restart: always             # El contenedor se reinicia si se cae
environment:                # Lee las variables del .env
  POSTGRES_USER: ...
  POSTGRES_PASSWORD: ...
  POSTGRES_DB: ...
ports:
  - "5432:5432"             # Expone el puerto de PostgreSQL al host
                            # formato: "puerto_host:puerto_contenedor"
volumes:
  - './postgres:/var/lib/postgresql/data'
                            # Guarda los datos en la carpeta ./postgres
                            # Si el contenedor se borra, los datos persisten
```

### Comandos Docker esenciales

```bash
# Levantar la base de datos en segundo plano
docker-compose up -d

# Ver si el contenedor está corriendo
docker-compose ps

# Detener el contenedor
docker-compose down

# Ver logs del contenedor
docker-compose logs postgres
```

> **Tip:** El flag `-d` es "detached mode" — el contenedor corre en segundo plano y no bloquea la terminal.

---

## Cómo carga las variables de entorno en el código

El paquete `dotenv` lee el archivo `.env` y carga sus valores en `process.env`.

En `server.ts` (el primer archivo que se ejecuta):

```typescript
import "dotenv/config";  // ← Esto debe ser la PRIMERA línea
import app from "./app.js";

const PORT = process.env.PORT || 3000;  // Ahora process.env.PORT está disponible
```

En `models/user.ts`:

```typescript
import "dotenv/config";
// ...
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
```

> **¿Por qué importar `dotenv/config` en varios archivos?**
> Técnicamente solo necesitas cargarlo una vez al inicio, pero importarlo en los archivos que lo usan es una práctica defensiva por si alguno se ejecuta de forma aislada.

---

## Configuración de Prisma CLI

El archivo `prisma.config.ts` configura cómo la **herramienta de línea de comandos** de Prisma se conecta a la base de datos:

```typescript
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
```

Esto es lo que permite que comandos como `npx prisma migrate dev` sepan a qué base de datos conectarse.

---

## Configuración de TypeScript (`tsconfig.json`)

```json
{
  "exclude": ["node_modules", "dist"],
  "include": ["src"],
  "compilerOptions": {
    "rootDir": "src",        // Código fuente
    "outDir": "dist/",       // Código compilado
    "module": "nodenext",    // ES Modules nativos de Node
    "target": "esnext",      // Última versión de JavaScript
    "strict": true,          // Modo estricto (recomienda TypeScript)
    "sourceMap": true,       // Para debug (mapea JS compilado → TS original)
    "declaration": true,     // Genera archivos .d.ts
    "noUncheckedIndexedAccess": true,    // Acceso a arrays/objetos más seguro
    "exactOptionalPropertyTypes": true,  // Propiedades opcionales más estrictas
    "verbatimModuleSyntax": true,        // Imports de tipos deben usar "import type"
    "skipLibCheck": true                 // Evita revisar tipos de node_modules
  }
}
```

### Lo más importante a entender:

**`strict: true`** activa varias verificaciones de TypeScript a la vez. Entre ellas, no puedes usar variables sin inicializar, no puedes tener `null` o `undefined` sin verificar, etc. Hace el código más seguro.

**`module: "nodenext"`** le dice al compilador que use ES Modules nativos de Node.js. Por eso los imports llevan extensión `.js`.

**`sourceMap: true`** genera archivos `.map` que permiten que cuando hay un error en el código compilado (`.js`), el stack trace muestre la línea del archivo original `.ts`.

---

[← Anterior: Arquitectura](./02-arquitectura.md) | [Siguiente: Base de Datos →](./04-base-de-datos.md)
