# Capítulo 02 — Arquitectura del Proyecto

## Estructura de carpetas

```
node-jwt-typescript/
│
├── src/                          ← Todo el código fuente TypeScript
│   ├── controllers/              ← Lógica de negocio de cada recurso
│   │   ├── authController.ts     ← Registro y login
│   │   └── usersControllers.ts   ← CRUD de usuarios
│   │
│   ├── models/                   ← Tipos e instancia de base de datos
│   │   ├── user.interface.ts     ← Interface TypeScript del usuario
│   │   ├── jwt.interface.ts      ← Interface del payload JWT
│   │   └── user.ts               ← Instancia de Prisma (conexión BD)
│   │
│   ├── routes/                   ← Definición de endpoints HTTP
│   │   ├── authRoutes.ts         ← Rutas públicas (/auth/...)
│   │   └── userRoutes.ts         ← Rutas protegidas (/users/...)
│   │
│   ├── services/                 ← Lógica reutilizable
│   │   ├── auth.service.ts       ← Generación de tokens JWT
│   │   └── password.services.ts  ← Hash y comparación de contraseñas
│   │
│   ├── app.ts                    ← Configuración de Express (middlewares + rutas)
│   └── server.ts                 ← Punto de entrada (arranca el servidor)
│
├── prisma/                       ← Todo lo relacionado con la base de datos
│   ├── schema.prisma             ← Definición de tablas/modelos
│   └── migrations/               ← Historial de cambios en la BD
│       └── 20260623182824_user_mydb/
│           └── migration.sql
│
├── postgres/                     ← Datos de PostgreSQL (volumen Docker)
├── dist/                         ← Código compilado (generado por `npm run build`)
│
├── .env                          ← Variables de entorno (no subir a git)
├── .env.template                 ← Plantilla de variables de entorno
├── docker-compose.yml            ← Contenedor de PostgreSQL
├── prisma.config.ts              ← Configuración de Prisma CLI
├── tsconfig.json                 ← Configuración del compilador TypeScript
└── package.json                  ← Dependencias y scripts
```

---

## Patrón de arquitectura: Capas

Este proyecto usa un patrón por capas, donde cada capa tiene una responsabilidad específica y clara. Las capas se comunican hacia abajo (nunca hacia arriba).

```
┌─────────────────────────────────────────┐
│              HTTP Request               │
└────────────────────┬────────────────────┘
                     │
┌────────────────────▼────────────────────┐
│              ROUTES (rutas)             │  ← Recibe la petición y la dirige
│     authRoutes.ts / userRoutes.ts       │  ← También aplica middlewares
└────────────────────┬────────────────────┘
                     │
┌────────────────────▼────────────────────┐
│          CONTROLLERS (controladores)    │  ← Coordina la respuesta
│   authController.ts / usersControllers  │  ← Valida datos, llama servicios
└───────────┬────────────────┬────────────┘
            │                │
┌───────────▼──────┐  ┌──────▼───────────┐
│    SERVICES      │  │     MODELS       │
│  auth.service.ts │  │   user.ts        │  ← Habla con la base de datos
│  password.svc.ts │  │ (Prisma client)  │
└──────────────────┘  └──────────────────┘
                              │
┌─────────────────────────────▼───────────┐
│           PostgreSQL (Base de Datos)    │
└─────────────────────────────────────────┘
```

---

## ¿Por qué esta separación?

### Rutas (routes/)
Su único trabajo es decir: "cuando llegue una petición POST a `/auth/register`, ejecuta la función `register` del controlador". También aplican middlewares como la validación del token.

**No contienen lógica de negocio.**

### Controladores (controllers/)
Son el "coordinador". Reciben la petición, validan que los datos estén bien, llaman a los servicios o modelos para hacer el trabajo, y arman la respuesta final.

**No saben cómo se guarda en BD ni cómo se hashea una contraseña, eso es tarea de otros.**

### Servicios (services/)
Contienen lógica reutilizable que no está atada a una ruta o controlador específico. Por ejemplo: "hashear una contraseña" es algo que tanto el registro como la actualización de usuario necesitan.

**Son funciones puras y reutilizables.**

### Modelos (models/)
En este proyecto los modelos tienen dos responsabilidades:
- Las **interfaces** definen la forma de los datos en TypeScript.
- El archivo `user.ts` exporta la instancia de Prisma que conecta a PostgreSQL.

---

## Flujo de una petición (resumen visual)

```
Cliente
  │
  │  POST /auth/register { email, password }
  │
  ▼
Express (app.ts) ──→ authRoutes.ts ──→ authController.ts (register)
                                              │
                                    ┌─────────▼──────────┐
                                    │ hashPassword()      │ ← password.services.ts
                                    │ prisma.user.create()│ ← models/user.ts → BD
                                    │ generateToken()     │ ← auth.service.ts
                                    └─────────┬──────────┘
                                              │
                                    res.status(201).json({ token })
                                              │
  ◄───────────────────────────────────────────┘
```

---

## El punto de entrada: `server.ts` → `app.ts`

El proyecto arranca así:

1. `server.ts` carga las variables de entorno (`.env`) y llama a `app.listen()`.
2. `app.ts` configura Express: activa el middleware de JSON y registra las rutas.
3. Cada archivo de rutas conecta un prefijo de URL (`/auth`, `/users`) con sus controladores.

---

## TypeScript y ES Modules

El proyecto usa **ES Modules** (`"type": "module"` en package.json y `"module": "nodenext"` en tsconfig). Esto significa:

- Los imports deben llevar extensión `.js` aunque el archivo sea `.ts`. Ejemplo: `import prisma from '../models/user.js'`
- Esto puede parecer extraño al principio, pero es así como Node.js maneja los módulos nativos.

---

[← Anterior: Introducción](./01-introduccion.md) | [Siguiente: Configuración del Entorno →](./03-configuracion-entorno.md)
