import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import clientesRoutes from "./clientes.routes.js";
import equiposRoutes from "./equipos.routes.js";
import turnosRoutes from "./turnos.routes.js";
import reparacionesRoutes from "./reparaciones.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/clientes", clientesRoutes);
router.use("/equipos", equiposRoutes);
router.use("/turnos", turnosRoutes);
router.use("/reparaciones", reparacionesRoutes);

export default router;
