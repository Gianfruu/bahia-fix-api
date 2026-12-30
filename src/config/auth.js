const JWT_ISSUER = "bahia-fix-api";
const JWT_AUDIENCE = "bahia-fix-client";

export function obtenerConfiguracionJwt() {
  const secret = process.env.JWT_SECRET;

  if (typeof secret !== "string" || secret.length < 32) {
    throw new Error(
      "JWT_SECRET es obligatorio y debe tener al menos 32 caracteres. Configuralo en el archivo .env."
    );
  }

  return {
    secret,
    expiresIn: process.env.JWT_EXPIRES_IN || "8h",
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE
  };
}

export function validarConfiguracionJwt() {
  obtenerConfiguracionJwt();
}
