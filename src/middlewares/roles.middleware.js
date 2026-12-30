import { autenticarToken } from "./auth.middleware.js";
import { authorizationContext } from "./authorization-context.js";

const ROLES = Object.freeze({
  ADMIN: "admin",
  OPERATOR: "operator",
  TECHNICIAN: "technician",
  CLIENTE: "cliente"
});

function nombreRol(req) {
  return String(req.user?.rol?.nombre || "").trim().toLowerCase();
}

function error(res, status, message) {
  return res.status(status).json({ success: false, data: null, message });
}

/** Protege un módulo completo. Debe montarse antes de declarar sus rutas. */
export function protegerModulo(modulo) {
  return [autenticarToken, (req, res, next) => {
    const rol = nombreRol(req);
    const rolesConAccesoTotal = [ROLES.ADMIN, ROLES.OPERATOR];

    if (rolesConAccesoTotal.includes(rol)) return next();

    if (rol === ROLES.TECHNICIAN) {
      if (modulo === "reparaciones") return next();
      return error(res, 403, "No tenés permisos para acceder a este módulo.");
    }

    if (rol === ROLES.CLIENTE) {
      if (!req.user.clienteId) {
        return error(res, 403, "La cuenta de cliente no está vinculada a un cliente.");
      }
      if (req.method !== "GET") {
        return error(res, 403, "Tu perfil solo permite consultar tus propios datos.");
      }
      return authorizationContext.run({
        rol: ROLES.CLIENTE,
        clienteId: Number(req.user.clienteId)
      }, next);
    }

    return error(res, 403, "Tu rol no tiene permisos para acceder a este módulo.");
  }];
}
