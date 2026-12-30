import { Router } from "express";
import { protegerModulo } from "../middlewares/roles.middleware.js";
import { Op } from "sequelize";

import {
  sequelize,
  Cliente,
  Equipo,
  Reparacion,
  ReparacionRepuesto
} from "../models/index.js";

const router = Router();

router.use(...protegerModulo("reparaciones"));

const estadosValidos = [
  "Recibido",
  "En diagnóstico",
  "Presupuestado",
  "Aprobado",
  "En reparación",
  "Terminado",
  "Entregado"
];

const garantiasValidas = [
  "A verificar",
  "En garantía",
  "Fuera de garantía"
];

const camposOrdenables = {
  id: "id",
  clienteId: "clienteId",
  equipoId: "equipoId",
  fechaIngreso: "fechaIngreso",
  estado: "estado",
  garantia: "garantia",
  manoObra: "manoObra",
  creadoEn: "creadoEn"
};

function respuesta(res, status, data, message) {
  return res.status(status).json({
    success: true,
    data,
    message
  });
}

function errorRespuesta(res, status, message) {
  return res.status(status).json({
    success: false,
    data: null,
    message
  });
}

function parsearPaginacion(query) {
  const pageValue = Number.parseInt(query.page, 10);
  const limitValue = Number.parseInt(query.limit, 10);

  const page =
    Number.isInteger(pageValue) && pageValue > 0
      ? pageValue
      : 1;

  const limit =
    Number.isInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, 100)
      : 10;

  return {
    page,
    limit,
    offset: (page - 1) * limit
  };
}

function validarFecha(fecha) {
  if (
    typeof fecha !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
  ) {
    return false;
  }

  const [year, month, day] = fecha.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function validar(data) {
  const errores = [];

  const obligatorios = [
    "clienteId",
    "equipoId",
    "fechaIngreso",
    "motivo",
    "estado"
  ];

  for (const campo of obligatorios) {
    if (
      data[campo] === undefined ||
      data[campo] === null ||
      String(data[campo]).trim() === ""
    ) {
      errores.push(`El campo ${campo} es obligatorio.`);
    }
  }

  for (const campo of ["clienteId", "equipoId"]) {
    if (
      data[campo] !== undefined &&
      (
        !Number.isInteger(Number(data[campo])) ||
        Number(data[campo]) <= 0
      )
    ) {
      errores.push(
        `El campo ${campo} debe ser un identificador válido.`
      );
    }
  }

  if (
    data.fechaIngreso !== undefined &&
    !validarFecha(data.fechaIngreso)
  ) {
    errores.push("La fecha de ingreso no es válida.");
  }

  if (
    data.motivo !== undefined &&
    (
      typeof data.motivo !== "string" ||
      !data.motivo.trim()
    )
  ) {
    errores.push("El motivo debe ser un texto válido.");
  }

  if (
    data.estado !== undefined &&
    !estadosValidos.includes(data.estado)
  ) {
    errores.push("El estado de la reparación no es válido.");
  }

  if (
    data.garantia !== undefined &&
    data.garantia !== null &&
    data.garantia !== "" &&
    !garantiasValidas.includes(data.garantia)
  ) {
    errores.push("La garantía indicada no es válida.");
  }

  const manoObra =
    data.manoObra === undefined
      ? 0
      : Number(data.manoObra);

  if (!Number.isFinite(manoObra) || manoObra < 0) {
    errores.push(
      "La mano de obra debe ser un importe igual o mayor a cero."
    );
  }

  if (
    data.observaciones !== undefined &&
    data.observaciones !== null &&
    typeof data.observaciones !== "string"
  ) {
    errores.push(
      "Las observaciones deben ser un texto válido."
    );
  }

  if (
    data.repuestos !== undefined &&
    !Array.isArray(data.repuestos)
  ) {
    errores.push(
      "Los repuestos deben enviarse como una lista."
    );
  } else if (Array.isArray(data.repuestos)) {
    data.repuestos.forEach((item, index) => {
      const cantidad = Number(item?.cantidad);
      const precio = Number(
        item?.precio ?? item?.precioUnitario
      );

      if (
        !item ||
        typeof item.descripcion !== "string" ||
        !item.descripcion.trim()
      ) {
        errores.push(
          `El repuesto ${index + 1} debe tener una descripción.`
        );
      } else if (item.descripcion.trim().length > 255) {
        errores.push(
          `La descripción del repuesto ${index + 1} no puede superar los 255 caracteres.`
        );
      }

      if (!Number.isInteger(cantidad) || cantidad <= 0) {
        errores.push(
          `La cantidad del repuesto ${index + 1} debe ser un entero mayor a cero.`
        );
      }

      if (!Number.isFinite(precio) || precio < 0) {
        errores.push(
          `El precio del repuesto ${index + 1} debe ser igual o mayor a cero.`
        );
      }
    });
  }

  return errores;
}

function normalizarRepuestos(repuestos = []) {
  return repuestos.map((item) => ({
    descripcion: item.descripcion.trim(),
    cantidad: Number(item.cantidad),
    precioUnitario: Number(
      item.precio ?? item.precioUnitario
    )
  }));
}

function calcularTotal(manoObra, repuestos = []) {
  const totalRepuestos = repuestos.reduce(
    (total, item) =>
      total +
      Number(item.cantidad) *
      Number(item.precioUnitario),
    0
  );

  return Number(
    (Number(manoObra) + totalRepuestos).toFixed(2)
  );
}

const incluirRelaciones = [
  {
    model: Cliente,
    as: "cliente",
    attributes: ["id", "nombre", "apellido"]
  },
  {
    model: Equipo,
    as: "equipo",
    attributes: [
      "id",
      "tipo",
      "marca",
      "modelo",
      "numeroSerie"
    ]
  },
  {
    model: ReparacionRepuesto,
    as: "repuestos",
    attributes: [
      "id",
      "descripcion",
      "cantidad",
      "precioUnitario",
      "creadoEn"
    ]
  }
];

// En el listado, los repuestos se cargan en una consulta separada
// para evitar que la relación hasMany altere la paginación.
const incluirRelacionesListado = [
  {
    model: Cliente,
    as: "cliente",
    attributes: ["id", "nombre", "apellido"]
  },
  {
    model: Equipo,
    as: "equipo",
    attributes: [
      "id",
      "tipo",
      "marca",
      "modelo",
      "numeroSerie"
    ]
  },
  {
    model: ReparacionRepuesto,
    as: "repuestos",
    attributes: [
      "id",
      "descripcion",
      "cantidad",
      "precioUnitario",
      "creadoEn"
    ],
    separate: true,
    order: [["id", "ASC"]]
  }
];

function serializar(reparacion) {
  const item = reparacion.toJSON
    ? reparacion.toJSON()
    : reparacion;

  const repuestos = (item.repuestos || []).map(
    (repuesto) => ({
      id: repuesto.id,
      descripcion: repuesto.descripcion,
      cantidad: Number(repuesto.cantidad),
      precio: Number(repuesto.precioUnitario),
      creadoEn: repuesto.creadoEn
    })
  );

  const manoObra = Number(item.manoObra ?? 0);

  return {
    id: item.id,
    clienteId: item.clienteId,
    equipoId: item.equipoId,
    fechaIngreso: item.fechaIngreso,
    motivo: item.motivo,
    estado: item.estado,
    garantia: item.garantia,
    observaciones: item.observaciones,
    manoObra,
    repuestos,
    total: calcularTotal(
      manoObra,
      repuestos.map((r) => ({
        ...r,
        precioUnitario: r.precio
      }))
    ),
    clienteNombre: item.cliente
      ? `${item.cliente.nombre} ${item.cliente.apellido}`
      : null,
    equipoDescripcion: item.equipo
      ? `${item.equipo.tipo} ${item.equipo.marca} ${item.equipo.modelo}`
      : null,
    creadoEn: item.creadoEn,
    actualizadoEn: item.actualizadoEn
  };
}

async function validarRelacionClienteEquipo(
  clienteId,
  equipoId,
  transaction
) {
  const cliente = await Cliente.findByPk(
    clienteId,
    { transaction }
  );

  if (!cliente) {
    return {
      error: "No se encontró el cliente seleccionado."
    };
  }

  const equipo = await Equipo.findByPk(
    equipoId,
    { transaction }
  );

  if (!equipo) {
    return {
      error: "No se encontró el equipo seleccionado."
    };
  }

  if (Number(equipo.clienteId) !== Number(clienteId)) {
    return {
      error: "El equipo seleccionado no pertenece al cliente indicado."
    };
  }

  return {
    cliente,
    equipo
  };
}

function esErrorIntegridad(error) {
  return [
    "SequelizeForeignKeyConstraintError",
    "SequelizeUniqueConstraintError",
    "SequelizeDatabaseError"
  ].includes(error?.name) &&
    error?.name !== "SequelizeDatabaseError";
}

// Listar reparaciones con búsqueda, filtro por estado y paginación.
router.get("/", async (req, res) => {
  try {
    const { page, limit, offset } =
      parsearPaginacion(req.query);

    const where = {};

    const estado = String(
      req.query.estado || ""
    ).trim();

    if (estado) {
      where.estado = {
        [Op.like]: estado
      };
    }

    const q = String(req.query.q || "").trim();

    if (q) {
      const like = `%${q}%`;

      const condiciones = [
        { motivo: { [Op.like]: like } },
        { estado: { [Op.like]: like } },
        { garantia: { [Op.like]: like } },
        { observaciones: { [Op.like]: like } },
        { "$cliente.nombre$": { [Op.like]: like } },
        { "$cliente.apellido$": { [Op.like]: like } },
        { "$equipo.tipo$": { [Op.like]: like } },
        { "$equipo.marca$": { [Op.like]: like } },
        { "$equipo.modelo$": { [Op.like]: like } }
      ];

      if (/^\d+$/.test(q)) {
        const numeric = Number(q);

        condiciones.push(
          { id: numeric },
          { clienteId: numeric },
          { equipoId: numeric }
        );
      }

      where[Op.and] = [
        {
          [Op.or]: condiciones
        }
      ];
    }

    const sortBy =
      camposOrdenables[req.query.sortBy] || "id";

    const order =
      String(req.query.order || "asc").toLowerCase() === "desc"
        ? "DESC"
        : "ASC";

    const resultado = await Reparacion.findAndCountAll({
      where,
      include: incluirRelacionesListado,
      distinct: true,
      subQuery: false,
      order: [[sortBy, order]],
      limit,
      offset
    });

    const totalPages = Math.max(
      1,
      Math.ceil(resultado.count / limit)
    );

    const paginaFinal = Math.min(page, totalPages);

    let filas = resultado.rows;

    if (paginaFinal !== page) {
      const corregido = await Reparacion.findAll({
        where,
        include: incluirRelacionesListado,
        subQuery: false,
        order: [[sortBy, order]],
        limit,
        offset: (paginaFinal - 1) * limit,
        distinct: true
      });

      filas = corregido;
    }

    return respuesta(
      res,
      200,
      {
        items: filas.map(serializar),
        total: resultado.count,
        page: paginaFinal,
        limit,
        totalPages
      },
      "Listado de reparaciones obtenido correctamente."
    );
  } catch (error) {
    console.error(
      "Error al listar reparaciones:",
      error
    );

    return errorRespuesta(
      res,
      500,
      "No se pudieron obtener las reparaciones."
    );
  }
});

// Obtener una reparación por ID.
router.get("/:id", async (req, res) => {
  try {
    const reparacion = await Reparacion.findByPk(
      req.params.id,
      {
        include: incluirRelaciones
      }
    );

    if (!reparacion) {
      return errorRespuesta(
        res,
        404,
        "No se encontró la orden de reparación."
      );
    }

    return respuesta(
      res,
      200,
      serializar(reparacion),
      "Orden obtenida correctamente."
    );
  } catch (error) {
    console.error(
      "Error al obtener reparación:",
      error
    );

    return errorRespuesta(
      res,
      500,
      "No se pudo obtener la orden de reparación."
    );
  }
});

// Crear una reparación y sus repuestos en una única transacción.
router.post("/", async (req, res) => {
  const data = req.body || {};
  const errores = validar(data);

  if (errores.length) {
    return errorRespuesta(
      res,
      400,
      errores.join(" ")
    );
  }

  const transaction = await sequelize.transaction();

  try {
    const relacion = await validarRelacionClienteEquipo(
      Number(data.clienteId),
      Number(data.equipoId),
      transaction
    );

    if (relacion.error) {
      await transaction.rollback();

      return errorRespuesta(
        res,
        400,
        relacion.error
      );
    }

    const reparacion = await Reparacion.create(
      {
        clienteId: Number(data.clienteId),
        equipoId: Number(data.equipoId),
        fechaIngreso: data.fechaIngreso,
        motivo: data.motivo.trim(),
        estado: data.estado,
        garantia: data.garantia || null,
        observaciones: data.observaciones ?? null,
        manoObra: Number(data.manoObra ?? 0)
      },
      {
        transaction
      }
    );

    const repuestos = normalizarRepuestos(
      data.repuestos || []
    );

    if (repuestos.length) {
      await ReparacionRepuesto.bulkCreate(
        repuestos.map((item) => ({
          ...item,
          reparacionId: reparacion.id
        })),
        {
          transaction
        }
      );
    }

    await transaction.commit();

    const creada = await Reparacion.findByPk(
      reparacion.id,
      {
        include: incluirRelaciones
      }
    );

    return respuesta(
      res,
      201,
      serializar(creada),
      "Orden de reparación creada correctamente."
    );
  } catch (error) {
    await transaction.rollback();

    console.error(
      "Error al crear reparación:",
      error
    );

    if (esErrorIntegridad(error)) {
      return errorRespuesta(
        res,
        409,
        "No se pudo registrar la reparación por un conflicto de integridad de datos."
      );
    }

    return errorRespuesta(
      res,
      500,
      "No se pudo crear la orden de reparación."
    );
  }
});

// Actualizar una reparación y reemplazar sus repuestos si se envía la lista.
router.put("/:id", async (req, res) => {
  const data = req.body || {};
  const errores = validar(data);

  if (errores.length) {
    return errorRespuesta(
      res,
      400,
      errores.join(" ")
    );
  }

  const transaction = await sequelize.transaction();

  try {
    const reparacion = await Reparacion.findByPk(
      req.params.id,
      {
        transaction
      }
    );

    if (!reparacion) {
      await transaction.rollback();

      return errorRespuesta(
        res,
        404,
        "No se encontró la orden de reparación."
      );
    }

    const relacion = await validarRelacionClienteEquipo(
      Number(data.clienteId),
      Number(data.equipoId),
      transaction
    );

    if (relacion.error) {
      await transaction.rollback();

      return errorRespuesta(
        res,
        400,
        "Verificá que el equipo pertenezca al cliente seleccionado."
      );
    }

    await reparacion.update(
      {
        clienteId: Number(data.clienteId),
        equipoId: Number(data.equipoId),
        fechaIngreso: data.fechaIngreso,
        motivo: data.motivo.trim(),
        estado: data.estado,
        garantia: data.garantia || null,
        observaciones: data.observaciones ?? null,
        manoObra: Number(data.manoObra ?? 0),
        actualizadoEn: new Date()
      },
      {
        transaction
      }
    );

    if (Array.isArray(data.repuestos)) {
      await ReparacionRepuesto.destroy({
        where: {
          reparacionId: reparacion.id
        },
        transaction
      });

      const repuestos = normalizarRepuestos(
        data.repuestos
      );

      if (repuestos.length) {
        await ReparacionRepuesto.bulkCreate(
          repuestos.map((item) => ({
            ...item,
            reparacionId: reparacion.id
          })),
          {
            transaction
          }
        );
      }
    }

    await transaction.commit();

    const actualizada = await Reparacion.findByPk(
      reparacion.id,
      {
        include: incluirRelaciones
      }
    );

    return respuesta(
      res,
      200,
      serializar(actualizada),
      "Orden actualizada correctamente."
    );
  } catch (error) {
    await transaction.rollback();

    console.error(
      "Error al actualizar reparación:",
      error
    );

    if (esErrorIntegridad(error)) {
      return errorRespuesta(
        res,
        409,
        "No se pudo actualizar la reparación por un conflicto de integridad de datos."
      );
    }

    return errorRespuesta(
      res,
      500,
      "No se pudo actualizar la orden de reparación."
    );
  }
});

// Eliminar una reparación.
// MySQL elimina en cascada sus repuestos asociados.
router.delete("/:id", async (req, res) => {
  try {
    const reparacion = await Reparacion.findByPk(
      req.params.id,
      {
        include: incluirRelaciones
      }
    );

    if (!reparacion) {
      return errorRespuesta(
        res,
        404,
        "No se encontró la orden de reparación."
      );
    }

    const eliminada = serializar(reparacion);

    await reparacion.destroy();

    return respuesta(
      res,
      200,
      eliminada,
      "Orden eliminada correctamente."
    );
  } catch (error) {
    console.error(
      "Error al eliminar reparación:",
      error
    );

    if (
      error?.name === "SequelizeForeignKeyConstraintError"
    ) {
      return errorRespuesta(
        res,
        409,
        "No se puede eliminar la reparación porque tiene registros relacionados."
      );
    }

    return errorRespuesta(
      res,
      500,
      "No se pudo eliminar la orden de reparación."
    );
  }
});

export default router;