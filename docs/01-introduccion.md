# Capítulo 01 — Introducción al Proyecto

## ¿Qué es este proyecto?

Este proyecto es una **API REST** de autenticación y gestión de usuarios. Fue construido con Node.js, TypeScript y PostgreSQL, y usa **JWT (JSON Web Tokens)** para proteger sus rutas.

En palabras simples: es un backend que permite a los usuarios registrarse, iniciar sesión, y una vez autenticados, gestionar (crear, leer, actualizar, eliminar) otros usuarios.

---

## ¿Para qué sirve?

Este tipo de sistema es la base de casi cualquier aplicación web moderna. Antes de que un usuario pueda acceder a datos o hacer operaciones, debe identificarse. Ese proceso se llama **autenticación**.

Este proyecto resuelve exactamente eso:

1. Un usuario se registra con su email y contraseña.
2. El servidor devuelve un **token JWT** (una llave temporal).
3. El usuario envía ese token en cada petición para demostrar que es quien dice ser.
4. Si el token es válido, el servidor permite el acceso. Si no, lo rechaza.

---

## ¿Qué problema resuelve JWT?

Antes de JWT, los sistemas usaban **sesiones del servidor**: el servidor guardaba en memoria quién estaba conectado. El problema es que eso no escala bien cuando tienes muchos servidores.

Con JWT, el servidor **no guarda nada**. El token ya contiene la información del usuario. El servidor solo verifica si el token es válido usando una clave secreta. Esto lo hace más ligero y escalable.

---

## Stack tecnológico y por qué se eligió

| Tecnología | Versión | Rol | Por qué |
|------------|---------|-----|---------|
| Node.js | - | Runtime | Eficiente para APIs con I/O |
| TypeScript | 6.x | Lenguaje | Tipado estático, menos bugs |
| Express | 5.x | Framework HTTP | Minimalista y flexible |
| Prisma | 7.x | ORM | Queries tipadas, migraciones automáticas |
| PostgreSQL | 14.x | Base de datos | Robusta y relacional |
| bcrypt | 6.x | Hash de contraseñas | Algoritmo seguro con salt |
| jsonwebtoken | 9.x | JWT | Estándar de la industria |
| Docker | - | Contenedor de BD | Entorno de BD reproducible |

---

## ¿Qué aprenderás estudiando este proyecto?

- Cómo estructurar un proyecto Node.js con TypeScript de forma organizada
- Cómo conectar una base de datos PostgreSQL usando Prisma como ORM
- Cómo nunca guardar contraseñas en texto plano (bcrypt)
- Cómo generar y validar tokens JWT
- Cómo proteger rutas con middleware de autenticación
- Cómo separar responsabilidades: rutas, controladores, servicios, modelos

---

## Conceptos clave que debes conocer antes de continuar

### API REST
Una API REST es un conjunto de endpoints HTTP que reciben peticiones y devuelven respuestas en JSON. Cada endpoint tiene un método HTTP (`GET`, `POST`, `PUT`, `DELETE`) que indica qué operación hace.

### Middleware
En Express, un middleware es una función que se ejecuta **entre** que llega la petición y que se envía la respuesta. Se puede usar para validar autenticación, parsear el body, etc.

### ORM (Object Relational Mapper)
Un ORM traduce entre objetos de código (TypeScript) y filas de una base de datos SQL. En lugar de escribir `SELECT * FROM users`, escribes `prisma.user.findMany()`.

### Hash de contraseña
Hashear una contraseña significa convertirla en una cadena irreversible. Nunca se guarda la contraseña original. Cuando el usuario hace login, se hashea lo que escribe y se compara con el hash guardado.

---

[Siguiente: Arquitectura del Proyecto →](./02-arquitectura.md)
