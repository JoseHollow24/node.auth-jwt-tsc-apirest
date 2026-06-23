# Capítulo 07 — Controladores

Los controladores son el **cerebro** de la aplicación. Su trabajo es:
1. Recibir la petición (request)
2. Validar los datos de entrada
3. Llamar a los servicios o al modelo para hacer el trabajo
4. Enviar la respuesta (response)

---

## `authController.ts` — Registro y Login

```typescript
import type { Request, Response } from 'express';
import { hashPassword, comparePassword } from '../services/password.services.js';
import prisma from '../models/user.js';
import { generateToken } from '../services/auth.service.js';
```

Las importaciones dicen mucho sobre responsabilidades:
- `hashPassword` / `comparePassword` → del servicio de passwords
- `prisma` → para interactuar con la BD
- `generateToken` → del servicio de JWT

---

### `register` — Registro de usuario

```typescript
export const register = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  try {
    if (!email) {
      res.status(400).json({ message: 'Email es obligatorio' });
      return;
    }
    if (!password) {
      res.status(400).json({ message: 'Password es obligatorio' });
      return;
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
      },
    });

    const token = generateToken(user);
    res.status(201).json({ token });

  } catch (error: any) {
    if (error?.code === 'P2002') {
      res.status(400).json({ message: 'El email ya está registrado' });
      return;
    }
    res.status(500).json({ message: 'hubo un error en el registro' });
  }
};
```

**Flujo paso a paso:**

```
1. Desestructura email y password del body
      ↓
2. Valida que email exista (400 si no)
      ↓
3. Valida que password exista (400 si no)
      ↓
4. Hashea la contraseña con bcrypt (async)
      ↓
5. Crea el usuario en la BD con Prisma (async)
      ↓
6. Genera un JWT con el usuario creado
      ↓
7. Responde 201 con { token }
      ↓
   Si hay error:
   - P2002 → email duplicado → 400
   - Otro → error del servidor → 500
```

**¿Por qué `return` después de `res.status().json()`?**

En Express 5, ya no genera error doble-respuesta automáticamente, pero el `return` es necesario para detener la ejecución de la función. Sin él, el código continuaría ejecutando las líneas siguientes después de enviar la respuesta de error.

---

### `login` — Inicio de sesión

```typescript
export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  try {
    if (!email) {
      res.status(400).json({ message: 'Email es obligatorio' });
      return;
    }
    if (!password) {
      res.status(400).json({ message: 'Password es obligatorio' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(400).json({ message: 'Usuario no encontrado' });
      return;
    }

    const passwordMatch = await comparePassword(password, user.password);
    if (!passwordMatch) {
      res.status(401).json({ message: 'usuaruio y contraseñas no coinciden' });
      return;
    }

    const token = generateToken(user);
    res.status(200).json({ token });

  } catch (error: any) {
    console.error(error);
  }
};
```

**Flujo paso a paso:**

```
1. Desestructura email y password del body
      ↓
2. Valida que email exista (400 si no)
      ↓
3. Valida que password exista (400 si no)
      ↓
4. Busca usuario por email en BD (findUnique)
      ↓
5. Si no existe → 400
      ↓
6. Compara la contraseña enviada con el hash guardado
      ↓
7. Si no coincide → 401
      ↓
8. Genera JWT y responde 200 con { token }
```

**¿Por qué usar `prisma.user.findUnique` y no `findFirst`?**

`findUnique` es para campos marcados como `@unique` en el schema (como `email`). Es más eficiente porque sabe que solo puede haber un resultado. `findFirst` escanea toda la tabla.

---

## `usersControllers.ts` — CRUD de Usuarios

```typescript
import type { Request, Response } from "express";
import { hashPassword } from "../services/password.services.js";
import prisma from "../models/user.js";
```

Nota que este controlador no importa `generateToken` porque las operaciones CRUD no generan tokens, solo el registro y login lo hacen.

---

### `createUser` — Crear usuario

```typescript
export const createUser = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  try {
    if (!email) {
      res.status(400).json({ message: 'Email es obligatorio' });
      return;
    }
    if (!password) {
      res.status(400).json({ message: 'Password es obligatorio' });
      return;
    }
    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword }
    });
    res.status(201).json(user);
  } catch (error: any) {
    if (error?.code === 'P2002') {
      res.status(400).json({ message: 'El email ya está registrado' });
      return;
    }
    res.status(500).json({ message: 'hubo un error, intente mas tarde' });
  }
}
```

Similar a `register`, pero:
- Devuelve el objeto `user` completo (no un token)
- Requiere autenticación previa (el middleware ya se encargó de eso)

---

### `getAllUsers` — Listar usuarios

```typescript
export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const users = await prisma.user.findMany();
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: 'hubo un error, intente mas tarde' });
  }
}
```

El más simple: `findMany()` sin filtros devuelve todos los registros de la tabla.

---

### `getUserById` — Obtener usuario por ID

```typescript
export const getUserById = async (req: Request, res: Response): Promise<void> => {
  const userId = parseInt(req.params.id as string, 10);

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    
    if (!user) {
      res.status(404).json({ message: 'Usuario no encontrado' });
      return;
    }

    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: 'hubo un error, intente mas tarde' });
  }
}
```

**`parseInt(req.params.id as string, 10)`**

Los parámetros de URL siempre llegan como `string`. Como el ID en la BD es un `Int`, hay que convertirlo. `parseInt("1", 10)` convierte el string `"1"` al número `1`. El segundo argumento `10` indica base decimal.

---

### `updateUser` — Actualizar usuario

```typescript
export const updateUser = async (req: Request, res: Response): Promise<void> => {
  const userId = parseInt(req.params.id as string, 10);
  const { email, password } = req.body;

  try {
    let dataToUpdate: any = { ...req.body };

    if (password) {
      const hashedPassword = await hashPassword(password);
      dataToUpdate.password = hashedPassword;
    }
    if (email) {
      dataToUpdate.email = email;
    }
    
    const user = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate
    });
    
    if (!user) {
      res.status(404).json({ message: 'Usuario no encontrado' });
      return;
    }

    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: 'hubo un error, intente mas tarde' });
  }
}
```

**¿Qué hace `{ ...req.body }`?**

El spread operator (`...`) copia todas las propiedades del body en un nuevo objeto. Esto permite enviar solo los campos que quieres actualizar (email, password, o ambos).

**¿Por qué re-hashear la contraseña?**

Si el usuario quiere cambiar su contraseña, la nueva contraseña llega en texto plano y hay que hashearla antes de guardarla, igual que en el registro.

> **Nota:** El check `if(!user)` después de `prisma.user.update` es redundante — si el usuario no existe, Prisma lanzaría una excepción `P2025` antes de llegar ahí. Es un hábito defensivo del código.

---

### `deleteUser` — Eliminar usuario

```typescript
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  const userId = parseInt(req.params.id as string, 10);
  try {
    await prisma.user.delete({
      where: { id: userId }
    });
    res.status(200).json({ 
      message: `Usuario ${userId} a sido eliminado correctamente` 
    }).end();
  } catch (error) {
    res.status(500).json({ message: 'hubo un error, intente mas tarde' });
  }
}
```

`prisma.user.delete` elimina el registro. Si el usuario no existe, Prisma lanza error `P2025`.

El `.end()` al final es opcional pero cierra explícitamente el stream de respuesta.

---

## Tipos de Express: `Request` y `Response`

```typescript
export const register = async (req: Request, res: Response): Promise<void>
```

- `Request` — tipado de Express para el objeto de petición. Incluye `req.body`, `req.params`, `req.headers`, etc.
- `Response` — tipado de Express para el objeto de respuesta. Incluye `res.status()`, `res.json()`, etc.
- `Promise<void>` — la función es async pero no retorna un valor útil (devuelve `undefined`).

El `import type` es una importación solo de tipos (se elimina en la compilación), lo cual es buena práctica con `verbatimModuleSyntax: true` en tsconfig.

---

[← Anterior: Rutas y Endpoints](./06-rutas-y-endpoints.md) | [Siguiente: Servicios →](./08-servicios.md)
