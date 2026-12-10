import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Equipo = sequelize.define(
  "Equipo",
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
    tipo: {
      type: DataTypes.STRING(80),
      allowNull: false
    },
    marca: {
      type: DataTypes.STRING(80),
      allowNull: false
    },
    modelo: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    numeroSerie: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      field: "numero_serie"
    },
    estado: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    garantia: {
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
    tableName: "equipos",
    timestamps: false,
    indexes: [
      {
        name: "uq_equipo_cliente",
        unique: true,
        fields: ["id", "cliente_id"]
      }
    ]
  }
);

export default Equipo;
