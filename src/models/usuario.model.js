import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Usuario = sequelize.define(
  "Usuario",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true
    },
    rolId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "rol_id"
    },
    clienteId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      unique: true,
      field: "cliente_id"
    },
    nombre: {
      type: DataTypes.STRING(80),
      allowNull: false
    },
    apellido: {
      type: DataTypes.STRING(80),
      allowNull: false
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "password_hash"
    },
    activo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    emailVerificadoEn: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "email_verificado_en"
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
    tableName: "usuarios",
    timestamps: false
  }
);

export default Usuario;
