import dotenv from "dotenv";
dotenv.config();
import express from "express";
import authRoutes from "./routes/authRoutes.ts";

const app = express();

app.use(express.json());

//Routes
app.use('/auth', authRoutes);
//api rest de usuarios

console.log('esto esta siendo ejecutador');

export default app;