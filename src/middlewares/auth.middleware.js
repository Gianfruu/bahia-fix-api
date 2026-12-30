import jwt from "jsonwebtoken";
import { Usuario, Rol } from "../models/index.js";
import { obtenerConfiguracionJwt } from "../config/auth.js";

function responderNoAutorizado(res) {
  return res.status(401).json({
    success: false,
    data: null,
    message: "La sesión no es válida o ha vencido. Iniciá sesión nuevamente."
  });
}

export async function autenticarToken(req, res, next) {
  const authorization = req.headers.authorization || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return responderNoAutorizado(res);
  }

  try {
    const { secret, issuer, audience } = obtenerConfiguracionJwt();
    const payload = jwt.verify(token, secret, { issuer, audience });

    if (!payload.sub || !/^\d+$/.test(String(payload.sub))) {
      return responderNoAutorizado(res);
    }

    const usuario = await Usuario.findByPk(payload.sub, {
      attributes: [
        "id",
        "rolId",
        "clienteId",
        "nombre",
        "apellido",
        "email",
        "activo",
        "emailVerificadoEn"
      ],
      include: [
        {
          model: Rol,
          as: "rol",
          attributes: ["id", "nombre", "descripcion"]
        }
      ]
    });

    if (!usuario || !usuario.activo) {
      return responderNoAutorizado(res);
    }

    req.user = {
      id: usuario.id,
      rolId: usuario.rolId,
      clienteId: usuario.clienteId,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      email: usuario.email,
      emailVerificadoEn: usuario.emailVerificadoEn,
      rol: usuario.rol
        ? {
            id: usuario.rol.id,
            nombre: usuario.rol.nombre,
            descripcion: usuario.rol.descripcion
          }
        : null
    };

    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return responderNoAutorizado(res);
    }

    console.error("Error al validar el token de autenticación:", error);
    return res.status(500).json({
      success: false,
      data: null,
      message: "No se pudo validar la sesión."
    });
  }
}
