import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Usuario, Rol } from "../models/index.js";
import { obtenerConfiguracionJwt } from "../config/auth.js";
import { autenticarToken } from "../middlewares/auth.middleware.js";

const router = Router();

function usuarioPublico(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    email: usuario.email,
    activo: usuario.activo,
    emailVerificadoEn: usuario.emailVerificadoEn,
    rol: usuario.rol
      ? {
          id: usuario.rol.id,
          nombre: usuario.rol.nombre,
          descripcion: usuario.rol.descripcion
        }
      : null
  };
}

// Iniciar sesión con email y contraseña.
router.post("/login", async (req, res) => {
  try {
    const email = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
    const password = typeof req.body?.password === "string"
      ? req.body.password
      : "";

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "El email y la contraseña son obligatorios."
      });
    }

    const usuario = await Usuario.findOne({
      where: { email },
      include: [
        {
          model: Rol,
          as: "rol",
          attributes: ["id", "nombre", "descripcion"]
        }
      ]
    });

    // Se devuelve el mismo mensaje para no revelar si un email está registrado.
    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        success: false,
        data: null,
        message: "Email o contraseña incorrectos."
      });
    }

    const passwordValida = await bcrypt.compare(password, usuario.passwordHash);

    if (!passwordValida) {
      return res.status(401).json({
        success: false,
        data: null,
        message: "Email o contraseña incorrectos."
      });
    }

    const { secret, expiresIn, issuer, audience } = obtenerConfiguracionJwt();
    const token = jwt.sign(
      { sub: String(usuario.id) },
      secret,
      { expiresIn, issuer, audience }
    );

    return res.status(200).json({
      success: true,
      data: {
        token,
        tokenType: "Bearer",
        expiresIn,
        usuario: usuarioPublico(usuario)
      },
      message: "Inicio de sesión correcto."
    });
  } catch (error) {
    console.error("Error al iniciar sesión:", error);
    return res.status(500).json({
      success: false,
      data: null,
      message: "No se pudo iniciar sesión. Intentá nuevamente."
    });
  }
});

// Obtener los datos de la sesión autenticada.
router.get("/me", autenticarToken, (req, res) => {
  return res.status(200).json({
    success: true,
    data: { usuario: req.user },
    message: "Sesión obtenida correctamente."
  });
});

export default router;
