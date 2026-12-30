import { Router } from "express";
import { protegerModulo } from "../middlewares/roles.middleware.js";
import { Op } from "sequelize";
import { Cliente, Equipo, Turno, Reparacion } from "../models/index.js";

const router = Router();

router.use(...protegerModulo("equipos"));

const CAMPOS_TEXTO = [
  "tipo",
  "marca",
  "modelo",
  "numeroSerie",
  "estado",
  "garantia"
];

const CAMPOS_ORDEN = [
  "id",
  "clienteId",
  "tipo",
  "marca",
  "modelo",
  "numeroSerie",
  "estado",
  "garantia",
  "creadoEn"
];

function parsePagination(query) {
  const requestedPage = Number.parseInt(query.page, 10);
  const requestedLimit = Number.parseInt(query.limit, 10);

  return {
    page:
      Number.isInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1,
    limit:
      Number.isInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, 100)
        : 10
  };
}

function validateEquipo(data) {
  const missing = [];

  if (
    data.clienteId === undefined ||
    data.clienteId === null ||
    String(data.clienteId).trim() === ""
  ) {
    missing.push("clienteId");
  }

  for (const field of CAMPOS_TEXTO) {
    if (typeof data[field] !== "string" || !data[field].trim()) {
      missing.push(field);
    }
  }

  return missing;
}

function normalizeEquipo(data) {
  return {
    clienteId: Number(data.clienteId),
    tipo: data.tipo.trim(),
    marca: data.marca.trim(),
    modelo: data.modelo.trim(),
    numeroSerie: data.numeroSerie.trim(),
    estado: data.estado.trim(),
    garantia: data.garantia.trim()
  };
}

function responderError(res, error, operacion) {
  console.error(`Error al ${operacion} equipo:`, error?.message || error);

  if (error?.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({
      success: false,
      data: null,
      message: "Ya existe un equipo registrado con ese número de serie."
    });
  }

  if (
    error?.name === "SequelizeForeignKeyConstraintError" ||
    error?.original?.code === "ER_ROW_IS_REFERENCED_2"
  ) {
    return res.status(409).json({
      success: false,
      data: null,
      message:
        "No se puede completar la operación porque el equipo tiene registros asociados."
    });
  }

  return res.status(500).json({
    success: false,
    data: null,
    message: `No se pudo ${operacion} el equipo.`
  });
}

// Obtener listado de equipos con búsqueda, orden y paginación.
router.get("/", async (req, res) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const search = String(req.query.q ?? req.query.search ?? "").trim();

    const requestedSort = String(req.query.sortBy || "id");

    const sortBy = CAMPOS_ORDEN.includes(requestedSort)
      ? requestedSort
      : "id";

    const order =
      String(req.query.order).toLowerCase() === "desc" ? "DESC" : "ASC";

    const where = search
      ? {
          [Op.or]: [
            { tipo: { [Op.like]: `%${search}%` } },
            { marca: { [Op.like]: `%${search}%` } },
            { modelo: { [Op.like]: `%${search}%` } },
            { numeroSerie: { [Op.like]: `%${search}%` } },
            { estado: { [Op.like]: `%${search}%` } },
            { garantia: { [Op.like]: `%${search}%` } },
            {
              clienteId: Number.isInteger(Number(search))
                ? Number(search)
                : null
            }
          ]
        }
      : {};

    if (where[Op.or]) {
      where[Op.or] = where[Op.or].filter(
        (condition) => !Object.values(condition).includes(null)
      );
    }

    const result = await Equipo.findAndCountAll({
      where,
      order: [[sortBy, order]],
      limit,
      offset: (page - 1) * limit
    });

    const total = result.count;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(page, totalPages);

    let items = result.rows;

    if (currentPage !== page) {
      items = await Equipo.findAll({
        where,
        order: [[sortBy, order]],
        limit,
        offset: (currentPage - 1) * limit
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        items,
        total,
        page: currentPage,
        limit,
        totalPages
      },
      message: "Listado de equipos obtenido correctamente."
    });
  } catch (error) {
    return responderError(res, error, "listar");
  }
});

// Obtener equipo por ID.
router.get("/:id", async (req, res) => {
  try {
    const equipo = await Equipo.findByPk(req.params.id);

    if (!equipo) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el equipo solicitado."
      });
    }

    return res.status(200).json({
      success: true,
      data: equipo,
      message: "Equipo obtenido correctamente."
    });
  } catch (error) {
    return responderError(res, error, "consultar");
  }
});

// Registrar equipo.
router.post("/", async (req, res) => {
  try {
    const data = req.body || {};
    const missing = validateEquipo(data);

    if (missing.length) {
      return res.status(400).json({
        success: false,
        data: null,
        message: `Campos obligatorios: ${missing.join(", ")}.`
      });
    }

    const clienteId = Number(data.clienteId);

    if (!Number.isSafeInteger(clienteId) || clienteId <= 0) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "Seleccioná un cliente existente."
      });
    }

    const clienteExiste = await Cliente.findByPk(clienteId);

    if (!clienteExiste) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "Seleccioná un cliente existente."
      });
    }

    const equipo = await Equipo.create(normalizeEquipo(data));

    return res.status(201).json({
      success: true,
      data: equipo,
      message: "Equipo registrado correctamente."
    });
  } catch (error) {
    return responderError(res, error, "registrar");
  }
});

// Actualizar equipo.
router.put("/:id", async (req, res) => {
  try {
    const equipo = await Equipo.findByPk(req.params.id);

    if (!equipo) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el equipo solicitado."
      });
    }

    const data = req.body || {};
    const missing = validateEquipo(data);

    if (missing.length) {
      return res.status(400).json({
        success: false,
        data: null,
        message: `Campos obligatorios: ${missing.join(", ")}.`
      });
    }

    const clienteId = Number(data.clienteId);

    if (!Number.isSafeInteger(clienteId) || clienteId <= 0) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "Seleccioná un cliente existente."
      });
    }

    const clienteExiste = await Cliente.findByPk(clienteId);

    if (!clienteExiste) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "Seleccioná un cliente existente."
      });
    }

    await equipo.update({
      ...normalizeEquipo(data),
      actualizadoEn: new Date()
    });

    return res.status(200).json({
      success: true,
      data: equipo,
      message: "Equipo actualizado correctamente."
    });
  } catch (error) {
    return responderError(res, error, "actualizar");
  }
});

// Eliminar equipo solo si no tiene turnos ni reparaciones asociados.
router.delete("/:id", async (req, res) => {
  try {
    const equipo = await Equipo.findByPk(req.params.id);

    if (!equipo) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el equipo solicitado."
      });
    }

    const [turnosAsociados, reparacionesAsociadas] = await Promise.all([
      Turno.count({
        where: { equipoId: equipo.id }
      }),
      Reparacion.count({
        where: { equipoId: equipo.id }
      })
    ]);

    if (turnosAsociados > 0 || reparacionesAsociadas > 0) {
      const relaciones = [];

      if (turnosAsociados > 0) {
        relaciones.push(`${turnosAsociados} turno(s)`);
      }

      if (reparacionesAsociadas > 0) {
        relaciones.push(`${reparacionesAsociadas} reparación(es)`);
      }

      return res.status(409).json({
        success: false,
        data: null,
        message: `No se puede eliminar el equipo porque todavía tiene ${relaciones.join(" y ")} asociado(s). Eliminá primero esos registros.`
      });
    }

    await equipo.destroy();

    return res.status(200).json({
      success: true,
      data: equipo,
      message: "Equipo eliminado correctamente."
    });
  } catch (error) {
    return responderError(res, error, "eliminar");
  }
});

export default router;