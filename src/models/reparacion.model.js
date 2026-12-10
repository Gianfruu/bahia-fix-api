import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Reparacion = sequelize.define(
  "Reparacion",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    clienteId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "cliente_id"
    },
    equipoId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "equipo_id"
    },
    fechaIngreso: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: "fecha_ingreso"
    },
    motivo: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    estado: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    garantia: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    observaciones: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    manoObra: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0
      },
      field: "mano_obra"
    },
    creadoEn: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "creado_en"
    },
    actualizadoEn: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "actualizado_en"
    }
  },
  {
    tableName: "reparaciones",
    timestamps: false,
    indexes: [
      {
        name: "ix_reparaciones_estado_fecha",
        fields: ["estado", "fecha_ingreso"]
      }
    ]
  }
);

export default Reparacion;
