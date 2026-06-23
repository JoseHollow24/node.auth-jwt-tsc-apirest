import { hashPassword, comparePassword } from '../services/password.services.js';
import prisma from '../models/user.js';
import { generateToken } from '../services/auth.service.js';
export const register = async (req, res) => {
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
    }
    catch (error) {
        if (error?.code === 'P2002') {
            res.status(400).json({ message: 'El email ya está registrado' });
            return;
        }
        res.status(500).json({ message: 'hubo un error en el registro' });
        return;
    }
};
export const login = async (req, res) => {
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
    }
    catch (error) {
        console.error(error);
    }
};
//# sourceMappingURL=authController.js.map