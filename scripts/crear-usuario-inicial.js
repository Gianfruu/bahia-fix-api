import "dotenv/config";
import bcrypt from "bcryptjs";
import { sequelize, Usuario, Rol } from "../src/models/index.js";

const campos = [
  "BOOTSTRAP_USER_NOMBRE",
  "BOOTSTRAP_USER_APELLIDO",
  "BOOTSTRAP_USER_EMAIL",
  "BOOTSTRAP_USER_PASSWORD",
  "BOOTSTRAP_USER_ROLE"
];

async function crearUsuarioInicial() {
  const faltantes = campos.filter((campo) => !process.env[campo]?.trim());

  if (faltantes.length) {
    throw new Error(`Faltan variables temporales: ${faltantes.join(", ")}.`);
  }

  const nombre = process.env.BOOTSTRAP_USER_NOMBRE.trim();
  const apellido = process.env.BOOTSTRAP_USER_APELLIDO.trim();
  const email = process.env.BOOTSTRAP_USER_EMAIL.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_USER_PASSWORD;
  const nombreRol = process.env.BOOTSTRAP_USER_ROLE.trim();

  if (password.length < 8) {
    throw new Error("La contraseña inicial debe tener al menos 8 caracteres.");
  }

  await sequelize.authenticate();

  const existente = await Usuario.findOne({ where: { email } });
  if (existente) {
    throw new Error("Ya existe un usuario con ese email. No se realizaron cambios.");
  }

  const rol = await Rol.findOne({ where: { nombre: nombreRol } });
  if (!rol) {
    throw new Error(
      `No existe el rol '${nombreRol}'. Roles disponibles: Admin, Operator, Technician, Cliente.`
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const usuario = await Usuario.create({
    rolId: rol.id,
    nombre,
    apellido,
    email,
    passwordHash,
    activo: true
  });

  console.log(`Usuario inicial creado correctamente. ID: ${usuario.id}; email: ${email}; rol: ${rol.nombre}.`);
}

try {
  await crearUsuarioInicial();
} catch (error) {
  console.error("No se pudo crear el usuario inicial:", error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
