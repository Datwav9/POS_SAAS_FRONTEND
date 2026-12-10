"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../config/database");
const User_1 = require("../entities/User");
const register = async (req, res) => {
    try {
        const { email, password, fullName, role } = req.body;
        // Validaciones
        if (!email || !password || !fullName) {
            return res.status(400).json({ message: "Faltan campos requeridos" });
        }
        const userRepo = database_1.AppDataSource.getRepository(User_1.User);
        // Verificar si el usuario ya existe
        const existingUser = await userRepo.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: "El email ya está registrado" });
        }
        // Crear nuevo usuario
        const user = userRepo.create({
            email,
            password,
            fullName,
            role: role || "cajero"
        });
        await userRepo.save(user);
        // Generar token
        const jwtSecret = process.env.JWT_SECRET || 'default-secret-key-change-in-production';
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role: user.role }, jwtSecret, { expiresIn: "8h" });
        res.status(201).json({
            token,
            user: {
                id: user.id,
                email: user.email,
                fullName: user.fullName,
                role: user.role
            }
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al registrar usuario" });
    }
};
exports.register = register;
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Faltan credenciales" });
        }
        const userRepo = database_1.AppDataSource.getRepository(User_1.User);
        const user = await userRepo.findOne({ where: { email } });
        if (!user) {
            return res.status(401).json({ message: "Credenciales inválidas" });
        }
        const isValidPassword = await bcryptjs_1.default.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({ message: "Credenciales inválidas" });
        }
        const jwtSecret = process.env.JWT_SECRET || 'default-secret-key-change-in-production';
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role: user.role }, jwtSecret, { expiresIn: "8h" });
        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                fullName: user.fullName,
                role: user.role
            }
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al iniciar sesión" });
    }
};
exports.login = login;
const getMe = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "No autorizado" });
        }
        const userRepo = database_1.AppDataSource.getRepository(User_1.User);
        const user = await userRepo.findOne({ where: { id: userId } });
        if (!user) {
            return res.status(404).json({ message: "Usuario no encontrado" });
        }
        res.json({
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener usuario" });
    }
};
exports.getMe = getMe;
