import { Router } from "express";
import { protegerModulo } from "../middlewares/roles.middleware.js";
import { Op } from "sequelize";
import { Cliente, Equipo } from "../models/index.js";

const router = Router();

router.use(...protegerModulo("clientes"));

const CAMPOS_CLIENTE = [
  "nombre",
  "apellido",
  "telefono",
  "email",
  "localidad"
];

const CAMPOS_BUSQUEDA = [
  "nombre",
  "apellido",
  "telefono",
  "email",
  "localidad"
];

const CAMPOS_ORDEN = [
  "id",
  "nombre",
  "apellido",
  "telefono",
  "email",
  "localidad",
  "creadoEn"
];

function validarEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validarTelefono(telefono) {
  const formatoValido = /^[0-9+()\s-]+$/.test(telefono.trim());
  const cantidadDigitos = telefono.replace(/\D/g, "").length;

  return formatoValido && cantidadDigitos >= 8 && cantidadDigitos <= 15;
}

function validarCamposCliente(data) {
  return CAMPOS_CLIENTE.filter(
    (campo) => typeof data[campo] !== "string" || !data[campo].trim()
  );
}

function obtenerPaginacion(query) {
  const pageSolicitada = Number.parseInt(query.page, 10);
  const limitSolicitado = Number.parseInt(query.limit, 10);

  return {
    page:
      Number.isInteger(pageSolicitada) && pageSolicitada > 0
        ? pageSolicitada
        : 1,
    limit:
      Number.isInteger(limitSolicitado) && limitSolicitado > 0
        ? Math.min(limitSolicitado, 100)
        : 10
  };
}

function obtenerOrden(query) {
  const sortBy = CAMPOS_ORDEN.includes(query.sortBy)
    ? query.sortBy
    : "id";

  const order =
    String(query.order).toLowerCase() === "desc" ? "DESC" : "ASC";

  return [sortBy, order];
}

function responderError(
  res,
  error,
  mensaje = "No se pudo completar la operación."
) {
  // El detalle técnico queda en el servidor;
  // no se expone información interna de MySQL.
  console.error("Error en módulo de clientes:", error);

  return res.status(500).json({
    success: false,
    data: null,
    message: mensaje
  });
}

// Obtener listado de clientes con búsqueda, ordenamiento y paginación.
router.get("/", async (req, res) => {
  try {
    const { page, limit } = obtenerPaginacion(req.query);
    const [sortBy, order] = obtenerOrden(req.query);
    const termino = String(req.query.q || "").trim();

    const where = termino
      ? {
          [Op.or]: CAMPOS_BUSQUEDA.map((campo) => ({
            [campo]: {
              [Op.like]: `%${termino}%`
            }
          }))
        }
      : {};

    const resultado = await Cliente.findAndCountAll({
      where,
      order: [[sortBy, order]],
      limit,
      offset: (page - 1) * limit
    });

    const total = resultado.count;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paginaActual = Math.min(page, totalPages);

    // Si se solicitó una página mayor a la última, se repite la consulta
    // con la página corregida para mantener el comportamiento anterior.
    const items =
      paginaActual === page
        ? resultado.rows
        : await Cliente.findAll({
            where,
            order: [[sortBy, order]],
            limit,
            offset: (paginaActual - 1) * limit
          });

    return res.status(200).json({
      success: true,
      data: {
        items,
        total,
        page: paginaActual,
        limit,
        totalPages
      },
      message: "Listado de clientes obtenido correctamente."
    });
  } catch (error) {
    return responderError(
      res,
      error,
      "No se pudo obtener el listado de clientes."
    );
  }
});

// Obtener cliente por ID.
router.get("/:id", async (req, res) => {
  try {
    const cliente = await Cliente.findByPk(req.params.id);

    if (!cliente) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el cliente solicitado."
      });
    }

    return res.status(200).json({
      success: true,
      data: cliente,
      message: "Cliente obtenido correctamente."
    });
  } catch (error) {
    return responderError(
      res,
      error,
      "No se pudo obtener el cliente."
    );
  }
});

// Registrar cliente.
router.post("/", async (req, res) => {
  try {
    const body = req.body || {};
    const missing = validarCamposCliente(body);

    if (missing.length) {
      return res.status(400).json({
        success: false,
        data: null,
        message: `Campos obligatorios: ${missing.join(", ")}.`
      });
    }

    if (!validarEmail(body.email)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "Ingresá un correo electrónico válido."
      });
    }

    if (!validarTelefono(body.telefono)) {
      return res.status(400).json({
        success: false,
        data: null,
        message:
          "Ingresá un teléfono válido: solo números, espacios, +, guiones o paréntesis, con entre 8 y 15 dígitos."
      });
    }

    const datos = Object.fromEntries(
      CAMPOS_CLIENTE.map((campo) => [
        campo,
        body[campo].trim()
      ])
    );

    const cliente = await Cliente.create(datos);

    return res.status(201).json({
      success: true,
      data: cliente,
      message: "Cliente registrado correctamente."
    });
  } catch (error) {
    return responderError(
      res,
      error,
      "No se pudo registrar el cliente."
    );
  }
});

// Actualizar cliente.
router.put("/:id", async (req, res) => {
  try {
    const cliente = await Cliente.findByPk(req.params.id);

    if (!cliente) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el cliente solicitado."
      });
    }

    const body = req.body || {};
    const missing = validarCamposCliente(body);

    if (missing.length) {
      return res.status(400).json({
        success: false,
        data: null,
        message: `Campos obligatorios: ${missing.join(", ")}.`
      });
    }

    if (!validarEmail(body.email)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "Ingresá un correo electrónico válido."
      });
    }

    if (!validarTelefono(body.telefono)) {
      return res.status(400).json({
        success: false,
        data: null,
        message:
          "Ingresá un teléfono válido: solo números, espacios, +, guiones o paréntesis, con entre 8 y 15 dígitos."
      });
    }

    const datos = Object.fromEntries(
      CAMPOS_CLIENTE.map((campo) => [
        campo,
        body[campo].trim()
      ])
    );

    await cliente.update(datos);

    return res.status(200).json({
      success: true,
      data: cliente,
      message: "Cliente actualizado correctamente."
    });
  } catch (error) {
    return responderError(
      res,
      error,
      "No se pudo actualizar el cliente."
    );
  }
});

// Eliminar cliente solo si no tiene equipos asociados.
router.delete("/:id", async (req, res) => {
  try {
    const cliente = await Cliente.findByPk(req.params.id);

    if (!cliente) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el cliente solicitado."
      });
    }

    const equiposAsociados = await Equipo.count({
      where: {
        clienteId: cliente.id
      }
    });

    if (equiposAsociados > 0) {
      return res.status(409).json({
        success: false,
        data: null,
        message: `No se puede eliminar el cliente porque todavía tiene ${equiposAsociados} equipo(s) asociado(s). Eliminá primero esos equipos.`
      });
    }

    const eliminado = cliente.toJSON();

    await cliente.destroy();

    return res.status(200).json({
      success: true,
      data: eliminado,
      message: "Cliente eliminado correctamente."
    });
  } catch (error) {
    // También cubre restricciones FK adicionales
    // (por ejemplo, turnos o reparaciones).
    if (error.name === "SequelizeForeignKeyConstraintError") {
      return res.status(409).json({
        success: false,
        data: null,
        message:
          "No se puede eliminar el cliente porque tiene otros registros asociados."
      });
    }

    return responderError(
      res,
      error,
      "No se pudo eliminar el cliente."
    );
  }
});

export default router;