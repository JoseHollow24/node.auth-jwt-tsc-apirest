import { hashPassword } from "../services/password.services.js";
import prisma from "../models/user.js";
export const createUser = async (req, res) => {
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
                password: hashedPassword
            }
        });
        res.status(201).json(user);
    }
    catch (error) {
        if (error?.code === 'P2002') {
            res.status(400).json({ message: 'El email ya está registrado' });
            return;
        }
        res.status(500).json({ message: 'hubo un error, intente mas tarde' });
        return;
    }
};
export const getAllUsers = async (req, res) => {
    try {
        const users = await prisma.user.findMany();
        res.status(200).json(users);
    }
    catch (error) {
        res.status(500).json({ message: 'hubo un error, intente mas tarde' });
    }
};
export const getUserById = async (req, res) => {
    const userId = parseInt(req.params.id, 10);
    try {
        const user = await prisma.user.findUnique({
            where: {
                id: userId
            }
        });
        if (!user) {
            res.status(404).json({ message: 'Usuario no encontrado' });
            return;
        }
        res.status(200).json(user);
    }
    catch (error) {
        res.status(500).json({ message: 'hubo un error, intente mas tarde' });
    }
};
export const updateUser = async (req, res) => {
    const userId = parseInt(req.params.id, 10);
    const { email, password } = req.body;
    try {
        let dataToUpdate = { ...req.body };
        if (password) {
            const hashedPassword = await hashPassword(password);
            dataToUpdate.password = hashedPassword;
        }
        if (email) {
            dataToUpdate.email = email;
        }
        const user = await prisma.user.update({
            where: {
                id: userId
            },
            data: dataToUpdate
        });
        if (!user) {
            res.status(404).json({ message: 'Usuario no encontrado' });
            return;
        }
        res.status(200).json(user);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({ message: 'hubo un error, intente mas tarde' });
    }
};
export const deleteUser = async (req, res) => {
    const userId = parseInt(req.params.id, 10);
    try {
        await prisma.user.delete({
            where: {
                id: userId
            }
        });
        res.status(200).json({
            message: `Usuario ${userId} a sido eliminado correctamente`
        }).end();
    }
    catch (error) {
        console.log(error);
        res.status(500).json({ message: 'hubo un error, intente mas tarde' });
    }
};
//# sourceMappingURL=usersControllers.js.map