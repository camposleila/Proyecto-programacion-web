import { Router } from 'express';
import { listarSucursales, crearSucursal, actualizarSucursal } from '../controllers/sucursales.controller.js';
import { verificarToken, permitirRoles } from '../middleware/auth.js';

const router = Router();

// Consulta: cualquier usuario autenticado (?todas=true solo aplica al Administrador)
router.get('/', verificarToken, listarSucursales);

// Alta y edición de sucursales: solo Administrador (pantalla de Administración)
router.post('/', verificarToken, permitirRoles('Administrador'), crearSucursal);
router.put('/:id', verificarToken, permitirRoles('Administrador'), actualizarSucursal);

export default router;
