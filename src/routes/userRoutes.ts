import express from "express";
import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { createUser, getAllUsers, getUserById, updateUser, deleteUser } from "../controllers/usersControllers.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET as string;

//Middleware para validar que estamos autenticados
const autenticationToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if(!token) {
    return res.status(401).json({ message: 'No autorizado' });
  }
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if(err) {
      console.log('Error de autenticación:', err);
      return res.status(403).json({ message: 'No tienes derecho' })
    }
    next();
  })
}

router.post('/', autenticationToken, createUser);
router.get('/', autenticationToken, getAllUsers);
router.get('/:id', autenticationToken, getUserById);
router.put('/:id', autenticationToken, updateUser);
router.delete('/:id', autenticationToken, deleteUser);

export default router;