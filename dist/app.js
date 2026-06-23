import express from "express";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
const app = express();
app.use(express.json());
//Routes
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
//api rest de usuarios
console.log('esto esta siendo ejecutador');
export default app;
//# sourceMappingURL=app.js.map