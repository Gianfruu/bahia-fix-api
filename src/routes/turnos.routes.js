import { Router } from "express";
import { protegerModulo } from "../middlewares/roles.middleware.js";
import { Op } from "sequelize";
import { Cliente, Equipo, Turno } from "../models/index.js";

const router = Router();

router.use(...protegerModulo("turnos"));

const estadosPermitidos = [
  "Solicitado",
  "Confirmado",
  "Cancelado",
  "Atendido"
];

const camposOrdenables = [
  "id",
  "clienteId",
  "equipoId",
  "fecha",
  "hora",
  "motivo",
  "procedencia",
  "estado",
  "creadoEn",
  "actualizadoEn"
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

function validarCampos(data) {
  const required = [
    "clienteId",
    "equipoId",
    "fecha",
    "hora",
    "motivo",
    "procedencia",
    "estado"
  ];

  return required.filter(
    (field) =>
      data[field] === undefined ||
      data[field] === null ||
      String(data[field]).trim() === ""
  );
}

function validarFechaHora(data) {
  if (
    typeof data.fecha !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.fecha)
  ) {
    return "Ingresá una fecha válida.";
  }

  if (
    typeof data.hora !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.hora)
  ) {
    return "Ingresá un horario válido.";
  }

  const [year, month, day] = data.fecha.split("-").map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day)
  );

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return "Ingresá una fecha válida.";
  }

  return null;
}

function validarTexto(data) {
  if (
    typeof data.motivo !== "string" ||
    !data.motivo.trim()
  ) {
    return "Ingresá un motivo válido.";
  }

  if (
    typeof data.procedencia !== "string" ||
    !data.procedencia.trim()
  ) {
    return "Ingresá una procedencia válida.";
  }

  if (data.motivo.trim().length > 500) {
    return "El motivo no puede superar los 500 caracteres.";
  }

  if (data.procedencia.trim().length > 80) {
    return "La procedencia no puede superar los 80 caracteres.";
  }

  return null;
}

function serializarTurno(turno) {
  const data = turno.get
    ? turno.get({ plain: true })
    : { ...turno };

  if (typeof data.hora === "string") {
    data.hora = data.hora.slice(0, 5);
  }

  return data;
}

function respuestaErrorServidor(res, error, accion) {
  console.error(`Error al ${accion} turno:`, error);

  return res.status(500).json({
    success: false,
    data: null,
    message: "Ocurrió un error al procesar la solicitud."
  });
}

async function validarRelaciones(data) {
  const clienteId = Number(data.clienteId);
  const equipoId = Number(data.equipoId);

  if (!Number.isSafeInteger(clienteId) || clienteId <= 0) {
    return {
      error: "Seleccioná un cliente existente."
    };
  }

  if (!Number.isSafeInteger(equipoId) || equipoId <= 0) {
    return {
      error: "Seleccioná un equipo existente."
    };
  }

  const cliente = await Cliente.findByPk(clienteId);

  if (!cliente) {
    return {
      error: "Seleccioná un cliente existente."
    };
  }

  const equipo = await Equipo.findByPk(equipoId);

  if (!equipo) {
    return {
      error: "Seleccioná un equipo existente."
    };
  }

  if (Number(equipo.clienteId) !== clienteId) {
    return {
      error: "El equipo seleccionado no pertenece al cliente indicado."
    };
  }

  return {
    clienteId,
    equipoId
  };
}

async function validarConflicto(data, excludeId = null) {
  if (data.estado === "Cancelado") {
    return false;
  }

  const where = {
    fecha: data.fecha,
    hora: `${data.hora}:00`,
    estado: {
      [Op.ne]: "Cancelado"
    }
  };

  if (excludeId !== null) {
    where.id = {
      [Op.ne]: excludeId
    };
  }

  return Boolean(
    await Turno.findOne({
      where,
      attributes: ["id"]
    })
  );
}

function construirWhere(query) {
  const where = {};

  if (query.fecha) {
    where.fecha = query.fecha;
  }

  if (query.estado) {
    where.estado = query.estado;
  }

  if (query.clienteId) {
    const clienteId = Number(query.clienteId);

    if (
      Number.isSafeInteger(clienteId) &&
      clienteId > 0
    ) {
      where.clienteId = clienteId;
    } else {
      where.clienteId = -1;
    }
  }

  const term = String(query.q || "").trim();

  if (term) {
    const like = {
      [Op.like]: `%${term}%`
    };

    const numeric = /^\d+$/.test(term)
      ? Number(term)
      : null;

    where[Op.or] = [
      ...(numeric !== null
        ? [
            { id: numeric },
            { clienteId: numeric },
            { equipoId: numeric }
          ]
        : []),
      { fecha: like },
      { hora: like },
      { motivo: like },
      { procedencia: like },
      { estado: like },
      { "$cliente.nombre$": like },
      { "$cliente.apellido$": like },
      { "$equipo.tipo$": like },
      { "$equipo.marca$": like },
      { "$equipo.modelo$": like }
    ];
  }

  return where;
}

const includesBusqueda = [
  {
    model: Cliente,
    as: "cliente",
    attributes: [],
    required: false
  },
  {
    model: Equipo,
    as: "equipo",
    attributes: [],
    required: false
  }
];

// Obtener resumen de turnos.
router.get("/resumen", async (req, res) => {
  try {
    const [
      total,
      solicitados,
      confirmados,
      atendidos,
      cancelados
    ] = await Promise.all([
      Turno.count(),
      Turno.count({
        where: { estado: "Solicitado" }
      }),
      Turno.count({
        where: { estado: "Confirmado" }
      }),
      Turno.count({
        where: { estado: "Atendido" }
      }),
      Turno.count({
        where: { estado: "Cancelado" }
      })
    ]);

    return res.status(200).json({
      success: true,
      data: {
        total,
        solicitados,
        confirmados,
        atendidos,
        cancelados
      },
      message: "Resumen de turnos obtenido correctamente."
    });
  } catch (error) {
    return respuestaErrorServidor(
      res,
      error,
      "obtener resumen de"
    );
  }
});

// Obtener listado de turnos con filtros, búsqueda y paginación.
router.get("/", async (req, res) => {
  try {
    const { page, limit } = parsePagination(req.query);

    const where = construirWhere(req.query);

    const sortBy = camposOrdenables.includes(req.query.sortBy)
      ? req.query.sortBy
      : "fecha";

    const direction =
      String(req.query.order).toLowerCase() === "desc"
        ? "DESC"
        : "ASC";

    const options = {
      where,
      include: includesBusqueda,
      distinct: true,
      order: [[sortBy, direction]],
      limit,
      offset: (page - 1) * limit
    };

    const result = await Turno.findAndCountAll(options);

    const total = result.count;

    const totalPages = Math.max(
      1,
      Math.ceil(total / limit)
    );

    const currentPage = Math.min(page, totalPages);

    let rows = result.rows;

    if (currentPage !== page) {
      const lastPage = await Turno.findAndCountAll({
        ...options,
        offset: (currentPage - 1) * limit
      });

      rows = lastPage.rows;
    }

    return res.status(200).json({
      success: true,
      data: {
        items: rows.map(serializarTurno),
        total,
        page: currentPage,
        limit,
        totalPages
      },
      message: "Listado de turnos obtenido correctamente."
    });
  } catch (error) {
    return respuestaErrorServidor(res, error, "listar");
  }
});

// Obtener turno por ID.
router.get("/:id", async (req, res) => {
  try {
    const turno = await Turno.findByPk(req.params.id);

    if (!turno) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el turno solicitado."
      });
    }

    return res.status(200).json({
      success: true,
      data: serializarTurno(turno),
      message: "Turno obtenido correctamente."
    });
  } catch (error) {
    return respuestaErrorServidor(
      res,
      error,
      "consultar"
    );
  }
});

// Registrar turno.
router.post("/", async (req, res) => {
  try {
    const data = req.body || {};

    const missing = validarCampos(data);

    if (missing.length) {
      return res.status(400).json({
        success: false,
        data: null,
        message: `Campos obligatorios: ${missing.join(", ")}.`
      });
    }

    if (!estadosPermitidos.includes(data.estado)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "El estado del turno no es válido."
      });
    }

    const dateError = validarFechaHora(data);

    if (dateError) {
      return res.status(400).json({
        success: false,
        data: null,
        message: dateError
      });
    }

    const textError = validarTexto(data);

    if (textError) {
      return res.status(400).json({
        success: false,
        data: null,
        message: textError
      });
    }

    const relations = await validarRelaciones(data);

    if (relations.error) {
      return res.status(400).json({
        success: false,
        data: null,
        message: relations.error
      });
    }

    if (await validarConflicto(data)) {
      return res.status(409).json({
        success: false,
        data: null,
        message: "Ya existe un turno activo en esa fecha y horario."
      });
    }

    const turno = await Turno.create({
      clienteId: relations.clienteId,
      equipoId: relations.equipoId,
      fecha: data.fecha,
      hora: `${data.hora}:00`,
      motivo: data.motivo.trim(),
      procedencia: data.procedencia.trim(),
      estado: data.estado
    });

    return res.status(201).json({
      success: true,
      data: serializarTurno(turno),
      message: "Turno registrado correctamente."
    });
  } catch (error) {
    if (
      error.name === "SequelizeForeignKeyConstraintError"
    ) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "La relación entre cliente y equipo no es válida."
      });
    }

    return respuestaErrorServidor(
      res,
      error,
      "registrar"
    );
  }
});

// Actualizar turno.
router.put("/:id", async (req, res) => {
  try {
    const turno = await Turno.findByPk(req.params.id);

    if (!turno) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el turno solicitado."
      });
    }

    const data = req.body || {};

    const missing = validarCampos(data);

    if (missing.length) {
      return res.status(400).json({
        success: false,
        data: null,
        message: `Campos obligatorios: ${missing.join(", ")}.`
      });
    }

    if (!estadosPermitidos.includes(data.estado)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "El estado del turno no es válido."
      });
    }

    const dateError = validarFechaHora(data);

    if (dateError) {
      return res.status(400).json({
        success: false,
        data: null,
        message: dateError
      });
    }

    const textError = validarTexto(data);

    if (textError) {
      return res.status(400).json({
        success: false,
        data: null,
        message: textError
      });
    }

    const relations = await validarRelaciones(data);

    if (relations.error) {
      return res.status(400).json({
        success: false,
        data: null,
        message: relations.error
      });
    }

    if (await validarConflicto(data, turno.id)) {
      return res.status(409).json({
        success: false,
        data: null,
        message: "Ya existe un turno activo en esa fecha y horario."
      });
    }

    await turno.update({
      clienteId: relations.clienteId,
      equipoId: relations.equipoId,
      fecha: data.fecha,
      hora: `${data.hora}:00`,
      motivo: data.motivo.trim(),
      procedencia: data.procedencia.trim(),
      estado: data.estado,
      actualizadoEn: new Date()
    });

    return res.status(200).json({
      success: true,
      data: serializarTurno(turno),
      message: "Turno actualizado correctamente."
    });
  } catch (error) {
    if (
      error.name === "SequelizeForeignKeyConstraintError"
    ) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "La relación entre cliente y equipo no es válida."
      });
    }

    return respuestaErrorServidor(
      res,
      error,
      "actualizar"
    );
  }
});

// Actualizar solamente el estado de un turno.
router.patch("/:id/estado", async (req, res) => {
  try {
    const turno = await Turno.findByPk(req.params.id);

    if (!turno) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el turno solicitado."
      });
    }

    const { estado } = req.body || {};

    if (!estadosPermitidos.includes(estado)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: "El estado indicado no es válido."
      });
    }

    if (
      await validarConflicto(
        {
          fecha: turno.fecha,
          hora: String(turno.hora).slice(0, 5),
          estado
        },
        turno.id
      )
    ) {
      return res.status(409).json({
        success: false,
        data: null,
        message: "Ya existe un turno activo en esa fecha y horario."
      });
    }

    await turno.update({
      estado,
      actualizadoEn: new Date()
    });

    return res.status(200).json({
      success: true,
      data: serializarTurno(turno),
      message: "Estado actualizado correctamente."
    });
  } catch (error) {
    return respuestaErrorServidor(
      res,
      error,
      "actualizar el estado del"
    );
  }
});

// Eliminar turno.
router.delete("/:id", async (req, res) => {
  try {
    const turno = await Turno.findByPk(req.params.id);

    if (!turno) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "No se encontró el turno solicitado."
      });
    }

    const deleted = serializarTurno(turno);

    await turno.destroy();

    return res.status(200).json({
      success: true,
      data: deleted,
      message: "Turno eliminado correctamente."
    });
  } catch (error) {
    if (
      error.name === "SequelizeForeignKeyConstraintError"
    ) {
      return res.status(409).json({
        success: false,
        data: null,
        message: "No se puede eliminar el turno porque está relacionado con otros registros."
      });
    }

    return respuestaErrorServidor(
      res,
      error,
      "eliminar"
    );
  }
});

export default router;