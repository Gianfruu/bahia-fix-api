import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const ReparacionRepuesto = sequelize.define(
  "ReparacionRepuesto",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    reparacionId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "reparacion_id"
    },
    descripcion: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    cantidad: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      validate: {
        min: 1
      }
    },
    precioUnitario: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: {
        min: 0
      },
      field: "precio_unitario"
    },
    creadoEn: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "creado_en"
    }
  },
  {
    tableName: "reparacion_repuestos",
    timestamps: false,
    indexes: [
      {
        name: "ix_repuestos_reparacion",
        fields: ["reparacion_id"]
      }
    ]
  }
);

export default ReparacionRepuesto;
