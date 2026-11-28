import { Router } from 'express';
import { verificarToken, permitirRoles } from '../middleware/auth.js';
import {
  listarTraslados,
  crearTraslado,
  aprobarTraslado,
  rechazarTraslado,
  cancelarTraslado
} from '../controllers/traslados.controller.js';

// Pedidos de insumos entre sucursales (solo Administrador y Gerente)
const router = Router();

router.use(verificarToken, permitirRoles('Administrador', 'Gerente'));

router.get('/', listarTraslados);
router.post('/', crearTraslado);
router.patch('/:id/aprobar', aprobarTraslado);
router.patch('/:id/rechazar', rechazarTraslado);
router.patch('/:id/cancelar', cancelarTraslado);

export default router;
