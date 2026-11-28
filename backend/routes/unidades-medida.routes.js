import { Router } from 'express';
import { listarUnidades } from '../controllers/unidades.controller.js';
import { verificarToken } from '../middleware/auth.js';

const router = Router();

// Catálogo de unidades: disponible para cualquier usuario autenticado
router.get('/', verificarToken, listarUnidades);

export default router;
