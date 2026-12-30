import sequelize from "../config/database.js";
import { Op } from "sequelize";

import Rol from "./rol.model.js";
import Cliente from "./cliente.model.js";
import Usuario from "./usuario.model.js";
import Equipo from "./equipo.model.js";
import Turno from "./turno.model.js";
import Reparacion from "./reparacion.model.js";
import ReparacionRepuesto from "./reparacion-repuesto.model.js";

import { authorizationContext } from "../middlewares/authorization-context.js";

// Roles y usuarios
Rol.hasMany(Usuario, {
  as: "usuarios",
  foreignKey: "rolId",
  constraints: false
});

Usuario.belongsTo(Rol, {
  as: "rol",
  foreignKey: "rolId",
  constraints: false
});

// Clientes y cuentas de usuario
Cliente.hasOne(Usuario, {
  as: "usuario",
  foreignKey: "clienteId",
  constraints: false
});

Usuario.belongsTo(Cliente, {
  as: "cliente",
  foreignKey: "clienteId",
  constraints: false
});

// Clientes y equipos
Cliente.hasMany(Equipo, {
  as: "equipos",
  foreignKey: "clienteId",
  constraints: false
});

Equipo.belongsTo(Cliente, {
  as: "cliente",
  foreignKey: "clienteId",
  constraints: false
});

// Turnos: se declaran ambas asociaciones para permitir consultas e includes.
// La FK compuesta (equipo_id, cliente_id) sigue siendo responsabilidad de MySQL.
Cliente.hasMany(Turno, {
  as: "turnos",
  foreignKey: "clienteId",
  constraints: false
});

Turno.belongsTo(Cliente, {
  as: "cliente",
  foreignKey: "clienteId",
  constraints: false
});

Equipo.hasMany(Turno, {
  as: "turnos",
  foreignKey: "equipoId",
  constraints: false
});

Turno.belongsTo(Equipo, {
  as: "equipo",
  foreignKey: "equipoId",
  constraints: false
});

// Reparaciones: la base de datos conserva la integridad de la FK compuesta.
Cliente.hasMany(Reparacion, {
  as: "reparaciones",
  foreignKey: "clienteId",
  constraints: false
});

Reparacion.belongsTo(Cliente, {
  as: "cliente",
  foreignKey: "clienteId",
  constraints: false
});

Equipo.hasMany(Reparacion, {
  as: "reparaciones",
  foreignKey: "equipoId",
  constraints: false
});

Reparacion.belongsTo(Equipo, {
  as: "equipo",
  foreignKey: "equipoId",
  constraints: false
});

// Detalle de repuestos de cada reparación
Reparacion.hasMany(ReparacionRepuesto, {
  as: "repuestos",
  foreignKey: "reparacionId",
  constraints: false
});

ReparacionRepuesto.belongsTo(Reparacion, {
  as: "reparacion",
  foreignKey: "reparacionId",
  constraints: false
});

// Alcance obligatorio para consultas iniciadas durante una solicitud de Cliente.
// El identificador proviene del JWT validado, nunca de query params o del body.
function aplicarAlcanceCliente(modelo, options = {}) {
  const contexto = authorizationContext.getStore();

  if (!contexto || contexto.rol !== "cliente") {
    return;
  }

  const campo = modelo === Cliente ? "id" : "clienteId";

  // Conservamos los filtros originales de la consulta.
  const whereSolicitado = options.where || {};

  // Combinamos el filtro solicitado con el alcance del usuario autenticado.
  // Ambas condiciones deben cumplirse para devolver un registro.
  options.where = {
    [Op.and]: [
      whereSolicitado,
      {
        [campo]: contexto.clienteId
      }
    ]
  };
}

// Aplica el aislamiento de datos a los modelos correspondientes.
for (const modelo of [Cliente, Equipo, Turno, Reparacion]) {
  modelo.addHook("beforeFind", (options) => {
    aplicarAlcanceCliente(modelo, options);
  });

  modelo.addHook("beforeCount", (options) => {
    aplicarAlcanceCliente(modelo, options);
  });
}

export {
  sequelize,
  Rol,
  Cliente,
  Usuario,
  Equipo,
  Turno,
  Reparacion,
  ReparacionRepuesto
};