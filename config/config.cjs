require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

const dialectOptions = {};

if (process.env.DB_SSL === "true") {
  if (!process.env.DB_SSL_CA) {
    throw new Error("Falta configurar DB_SSL_CA en el archivo .env.");
  }

  dialectOptions.ssl = {
    ca: fs.readFileSync(path.resolve(process.cwd(), process.env.DB_SSL_CA), "utf8"),
    rejectUnauthorized: true
  };
}

const common = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  dialect: "mysql",
  dialectOptions,
  logging: false
};

module.exports = {
  development: common,
  test: {
    ...common,
    database: process.env.DB_TEST_NAME || "bahia_fix_test"
  },
  production: common
};
