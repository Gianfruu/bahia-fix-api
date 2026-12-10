import "dotenv/config";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Sequelize } from "sequelize";

const dialectOptions = {};

if (process.env.DB_SSL === "true") {
  if (!process.env.DB_SSL_CA) {
    throw new Error("Falta configurar DB_SSL_CA en el archivo .env.");
  }

  dialectOptions.ssl = {
    ca: readFileSync(resolve(process.cwd(), process.env.DB_SSL_CA), "utf8"),
    rejectUnauthorized: true
  };
}

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    dialect: "mysql",
    dialectOptions,
    logging: false
  }
);

export default sequelize;
