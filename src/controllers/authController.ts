import type { Request, Response } from 'express';
import { hashPassword } from '../services/password.services.js';
import prisma from '../models/user.js';
import { generateToken } from '../services/auth.service.js';

export const register = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body

  try {
    const hashedPassword = await hashPassword(password)
    console.log(hashedPassword)

    const user = await prisma.create(
      {
        data: {
          email,
          password: hashedPassword,
        },
      }
    )

    const token = generateToken(user);

    res.status(201).json({ token });

  } catch (error) {
    //TODO: Arreglar esto, que usemos manejadores de error de prisma
    res.status(500).json({ message: 'hubo un error' });
  }
}