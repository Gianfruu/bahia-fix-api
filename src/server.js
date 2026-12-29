import "dotenv/config";
import app from "./app.js";
import sequelize from "./config/database.js";
import { validarConfiguracionJwt } from "./config/auth.js";

const port = Number(process.env.PORT) || 3000;

async function iniciarServidor() {
  try {
    validarConfiguracionJwt();
    await sequelize.authenticate();

    console.log("Conexión con MySQL establecida correctamente.");

    app.listen(port, () => {
      console.log(`Bahía Fix API escuchando en http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Error al conectar con MySQL:", error.message);
    process.exit(1);
  }
}

iniciarServidor();
