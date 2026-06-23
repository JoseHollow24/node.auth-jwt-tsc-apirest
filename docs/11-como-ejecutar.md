# Capítulo 11 — Cómo Ejecutar el Proyecto

Guía paso a paso para tener el proyecto corriendo desde cero.

---

## Requisitos previos

Asegúrate de tener instalado:

| Herramienta | Versión mínima | Cómo verificar |
|-------------|----------------|----------------|
| Node.js | 18+ | `node --version` |
| npm | 8+ | `npm --version` |
| Docker | 20+ | `docker --version` |
| Docker Compose | 2+ | `docker-compose --version` |

---

## Paso 1: Clonar o posicionarse en el proyecto

```bash
cd node-jwt-typescript
```

---

## Paso 2: Instalar dependencias

```bash
npm install
```

Esto instala todo lo que está en `package.json`: Express, Prisma, bcrypt, jsonwebtoken, TypeScript, etc.

---

## Paso 3: Configurar variables de entorno

Copia la plantilla y edítala:

```bash
# En Linux/Mac
cp .env.template .env

# En Windows (PowerShell)
Copy-Item .env.template .env
```

Edita el archivo `.env` con tus valores:

```env
PORT=3000
JWT_SECRET="una_clave_super_secreta_y_larga_aqui"
POSTGRES_USER="josesaurio"
POSTGRES_PASSWORD="123456"
POSTGRES_DB="mydb"
DATABASE_URL="postgresql://josesaurio:123456@localhost:5432/mydb"
```

> **Importante:** El `DATABASE_URL` debe coincidir con el `POSTGRES_USER`, `POSTGRES_PASSWORD` y `POSTGRES_DB` que configuraste. El formato es: `postgresql://USUARIO:PASSWORD@localhost:5432/NOMBRE_BD`

---

## Paso 4: Levantar la base de datos con Docker

```bash
docker-compose up -d
```

Esto descarga la imagen de PostgreSQL 14 (si no la tienes) y crea el contenedor.

**Verifica que esté corriendo:**

```bash
docker-compose ps
```

Deberías ver algo como:

```
NAME                    STATUS
node-jwt-typescript-postgres-1   Up 30 seconds
```

---

## Paso 5: Ejecutar las migraciones de Prisma

Las migraciones crean la tabla `User` en PostgreSQL:

```bash
npx prisma migrate deploy
```

Si es la primera vez, también puedes usar:

```bash
npx prisma migrate dev
```

**Verifica que la tabla existe:**

```bash
npx prisma studio
```

Esto abre una interfaz web en `http://localhost:5555` donde puedes ver y editar los datos de la BD.

---

## Paso 6: Iniciar el servidor

### Modo desarrollo (con recarga automática)

```bash
npm run dev
```

Usa `tsx watch` que detecta cambios en los archivos `.ts` y reinicia el servidor automáticamente. Ideal mientras desarrollas.

### Modo producción

```bash
# 1. Compilar TypeScript a JavaScript
npm run build

# 2. Iniciar el servidor compilado
npm start
```

---

## Verificar que funciona

### Con curl

```bash
# Registrar un usuario
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456"}'
```

Deberías ver:
```json
{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."}
```

```bash
# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456"}'
```

```bash
# Listar usuarios (reemplaza <TOKEN> con el token obtenido)
curl http://localhost:3000/users \
  -H "Authorization: Bearer <TOKEN>"
```

---

## Qué hace cada script de npm

```json
"scripts": {
  "dev":   "tsx watch src/server.ts",
  "build": "rimraf ./dist && tsc",
  "start": "node dist/server.js"
}
```

| Script | Comando | Qué hace |
|--------|---------|----------|
| `npm run dev` | `tsx watch src/server.ts` | Ejecuta TypeScript directamente sin compilar, con hot reload |
| `npm run build` | `rimraf ./dist && tsc` | Borra `dist/` y compila TypeScript → JavaScript |
| `npm start` | `node dist/server.js` | Ejecuta el JavaScript compilado |

### ¿Por qué `rimraf` en el build?

`rimraf` es una herramienta que borra carpetas de forma segura (cross-platform). El `dist/` se borra primero para asegurarse de que no queden archivos obsoletos de compilaciones anteriores.

---

## Comandos de Prisma útiles

```bash
# Abrir interfaz visual de la BD
npx prisma studio

# Crear una nueva migración (cuando cambias schema.prisma)
npx prisma migrate dev --name descripcion_del_cambio

# Aplicar migraciones pendientes (producción)
npx prisma migrate deploy

# Regenerar el cliente de Prisma (si cambias schema.prisma)
npx prisma generate

# Ver estado de migraciones
npx prisma migrate status

# Resetear la BD (BORRA TODOS LOS DATOS - solo desarrollo)
npx prisma migrate reset
```

---

## Solución de problemas comunes

### "Cannot connect to the database"

```
Error: P1001: Can't reach database server at `localhost:5432`
```

**Solución:** El contenedor de Docker no está corriendo.
```bash
docker-compose up -d
```

---

### "Environment variable not found: DATABASE_URL"

**Solución:** El archivo `.env` no existe o `DATABASE_URL` no está definido.
```bash
# Verifica que el .env existe y tiene el valor
cat .env | grep DATABASE_URL
```

---

### "Table 'User' does not exist"

**Solución:** Las migraciones no se han ejecutado.
```bash
npx prisma migrate deploy
```

---

### El token da 403 en rutas protegidas

Posibles causas:
1. El token venció (después de 1 hora)
2. El `JWT_SECRET` en `.env` cambió desde que se generó el token
3. El formato del header es incorrecto (debe ser `Bearer <token>`, con espacio)

**Solución:** Haz login nuevamente para obtener un token fresco.

---

### "tsx: command not found"

**Solución:** Las dependencias no están instaladas.
```bash
npm install
```

---

## Estructura de carpetas después del build

```
dist/
├── controllers/
│   ├── authController.js
│   ├── authController.js.map
│   └── usersControllers.js
│   └── usersControllers.js.map
├── models/
│   ├── user.interface.js
│   ├── user.js
│   └── jwt.interface.js
├── routes/
│   ├── authRoutes.js
│   └── userRoutes.js
├── services/
│   ├── auth.service.js
│   └── password.services.js
├── app.js
└── server.js
```

Los archivos `.js.map` son los source maps que permiten debuggear el código compilado apuntando al `.ts` original.

---

## Resumen de comandos para empezar rápido

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar .env (editar con tus valores)
cp .env.template .env

# 3. Levantar PostgreSQL
docker-compose up -d

# 4. Crear tablas en la BD
npx prisma migrate deploy

# 5. Iniciar servidor en modo dev
npm run dev

# El servidor está en http://localhost:3000
```

---

[← Anterior: Flujo Completo](./10-flujo-completo.md) | [← Volver al Índice](./README.md)
