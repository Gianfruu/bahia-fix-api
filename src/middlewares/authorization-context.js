import { AsyncLocalStorage } from "node:async_hooks";

// Contexto por solicitud: permite aplicar el alcance del cliente en consultas Sequelize
// sin confiar en clienteId enviado por el navegador.
export const authorizationContext = new AsyncLocalStorage();
