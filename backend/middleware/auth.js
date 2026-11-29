import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';

// Verifica el token del encabezado "Authorization: Bearer <token>" y llena req.usuario.
// IMPORTANTE NO OLVIDAR: req.usuario debe conservar estas mismas 4 llaves, porque el resto del
// equipo las usa en sus controladores (id_usuario, id_empleado, id_sucursal, rol).
// Además del token, se consulta la base en cada petición: así un usuario desactivado pierde
// el acceso de inmediato, y un cambio de rol o de sucursal se aplica sin esperar a que el token venza.
export async function verificarToken(req, res, next) {
    const encabezado = req.headers.authorization;

    if (!encabezado || !encabezado.startsWith('Bearer ')) {
    return res.status(401).json({ ok: false, mensaje: 'Token no proporcionado' });
    }

    const token = encabezado.split(' ')[1];

    let datos;
    try {
    datos = jwt.verify(token, process.env.JWT_SECRET); // lanza error si es invalido o expiro
    } catch (err) {
    return res.status(401).json({ ok: false, mensaje: 'Token invalido o vencido' });
    }

    try {
    const resultado = await query(
        `SELECT u.id_usuario, u.id_empleado, u.activo, r.nombre AS rol, e.id_sucursal
         FROM usuario u
         JOIN rol r      ON r.id_rol = u.id_rol
         JOIN empleado e ON e.id_empleado = u.id_empleado
         WHERE u.id_usuario = $1`,
        [datos.id_usuario]
    );
    const usuario = resultado.rows[0];
    if (!usuario || !usuario.activo) {
        return res.status(401).json({ ok: false, mensaje: 'Tu usuario está inactivo; inicia sesión de nuevo' });
    }

    req.usuario = {
        id_usuario: usuario.id_usuario,
        id_empleado: usuario.id_empleado,
        id_sucursal: usuario.id_sucursal,
        rol: usuario.rol
    };
    next();
    } catch (err) {
    next(err);
    }
}

// Uso: permitirRoles('Administrador', 'Gerente')
// Devuelve el middleware que revisa si el rol del usuario esta en la lista.
export function permitirRoles(...roles) {
    return (req, res, next) => {
    if (!roles.includes(req.usuario?.rol)) {
        return res.status(403).json({ ok: false, mensaje: 'No tienes permiso para realizar esta accion' });
    }
    next();
    };
}