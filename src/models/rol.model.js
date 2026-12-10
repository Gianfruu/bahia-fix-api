import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Rol = sequelize.define(
  "Rol",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    nombre: {
      type: DataTypes.STRING(30),
      allowNull: false,
      unique: true
    },
    descripcion: {
      type: DataTypes.STRING(150),
      allowNull: true
    },
    creadoEn: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "creado_en"
    }
  },
  {
    tableName: "roles",
    timestamps: false
  }
);

export default Rol;
