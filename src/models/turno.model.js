import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Turno = sequelize.define(
  "Turno",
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
    fecha: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    hora: {
      type: DataTypes.TIME,
      allowNull: false
    },
    motivo: {
      type: DataTypes.STRING(500),
      allowNull: false
    },
    procedencia: {
      type: DataTypes.STRING(80),
      allowNull: false
    },
    estado: {
      type: DataTypes.STRING(50),
      allowNull: false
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
    tableName: "turnos",
    timestamps: false,
    indexes: [
      {
        name: "ix_turnos_fecha_estado",
        fields: ["fecha", "estado"]
      }
    ]
  }
);

export default Turno;
