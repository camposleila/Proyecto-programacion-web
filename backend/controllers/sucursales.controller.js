import { query, withTransaction } from '../config/db.js';

const esIdValido = (valor) => Number.isInteger(Number(valor)) && Number(valor) > 0;
const REGEX_TELEFONO = /^[0-9+()\-\s]{7,20}$/;

function errorNegocio(status, mensaje) {
    const err = new Error(mensaje);
    err.status = status;
    return err;
}

function responderError(err, res, next) {
    if (err.status) return res.status(err.status).json({ ok: false, mensaje: err.message });
    return next(err);
}

// Valida y limpia el body de POST y PUT. Devuelve { error } o { datos }.
function validarSucursal(body, { esActualizacion = false } = {}) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'El cuerpo de la petición debe ser un objeto JSON válido' };
    }
    const { nombre, direccion, telefono, activa } = body;

    const nombreLimpio = typeof nombre === 'string' ? nombre.trim().replace(/\s+/g, ' ') : '';
    if (nombreLimpio.length < 2 || nombreLimpio.length > 100) {
    return { error: 'El nombre de la sucursal es obligatorio y debe tener entre 2 y 100 caracteres' };
    }

    if (direccion !== undefined && direccion !== null && typeof direccion !== 'string') {
    return { error: 'La dirección debe ser texto' };
    }
    const direccionLimpia = typeof direccion === 'string' && direccion.trim() ? direccion.trim() : null;
    if (direccionLimpia && direccionLimpia.length > 250) {
    return { error: 'La dirección no debe superar 250 caracteres' };
    }

    if (telefono !== undefined && telefono !== null && typeof telefono !== 'string') {
    return { error: 'El teléfono debe ser texto' };
    }
    const telefonoLimpio = typeof telefono === 'string' && telefono.trim() ? telefono.trim() : null;
    if (telefonoLimpio && !REGEX_TELEFONO.test(telefonoLimpio)) {
    return { error: 'El teléfono debe tener entre 7 y 20 caracteres (números, espacios, +, - o paréntesis)' };
    }

    if (esActualizacion && activa !== undefined && typeof activa !== 'boolean') {
    return { error: 'activa debe ser true o false' };
    }

    return { datos: { nombre: nombreLimpio, direccion: direccionLimpia, telefono: telefonoLimpio, activa } };
}

const SELECT_SUCURSAL = `
    SELECT s.id_sucursal, s.nombre, s.direccion, s.telefono, s.activa,
           (SELECT COUNT(*)::int FROM caja c WHERE c.id_sucursal = s.id_sucursal) AS cajas
    FROM sucursal s`;

// GET /api/sucursales  (cualquier usuario autenticado: solo las activas)
// GET /api/sucursales?todas=true  (solo Administrador: incluye inactivas, para la pantalla de Administración)
export async function listarSucursales(req, res, next) {
    try {
    const todas = req.query.todas === 'true' && req.usuario?.rol === 'Administrador';
    const resultado = await query(
        `${SELECT_SUCURSAL} ${todas ? '' : 'WHERE s.activa'} ORDER BY s.nombre`
    );
    res.json({ ok: true, data: resultado.rows });
    } catch (err) {
    next(err);
    }
}

// POST /api/sucursales  (Administrador)  body: { nombre, direccion?, telefono? }
// Crea la sucursal lista para operar: su Caja 1 y la numeración de FACTURA y CCF (serie A001).
export async function crearSucursal(req, res, next) {
    try {
    const { error, datos } = validarSucursal(req.body);
    if (error) return res.status(400).json({ ok: false, mensaje: error });

    const creada = await withTransaction(async (client) => {
        const repetida = await client.query(
        'SELECT 1 FROM sucursal WHERE LOWER(nombre) = LOWER($1)',
        [datos.nombre]
        );
        if (repetida.rowCount > 0) throw errorNegocio(409, 'Ya existe una sucursal con ese nombre');

        const insert = await client.query(
        `INSERT INTO sucursal (nombre, direccion, telefono)
            VALUES ($1, $2, $3)
            RETURNING id_sucursal`,
        [datos.nombre, datos.direccion, datos.telefono]
        );
        const idSucursal = insert.rows[0].id_sucursal;

        await client.query(`INSERT INTO caja (id_sucursal, nombre) VALUES ($1, 'Caja 1')`, [idSucursal]);
        await client.query(
        `INSERT INTO correlativo_documento (id_sucursal, tipo_documento, serie)
            VALUES ($1, 'FACTURA', 'A001'), ($1, 'CCF', 'A001')`,
        [idSucursal]
        );

        return (await client.query(`${SELECT_SUCURSAL} WHERE s.id_sucursal = $1`, [idSucursal])).rows[0];
    });

    res.status(201).json({ ok: true, mensaje: 'Sucursal creada con su Caja 1', data: creada });
    } catch (err) {
    responderError(err, res, next);
    }
}

// PUT /api/sucursales/:id  (Administrador)  body: { nombre, direccion?, telefono?, activa? }
export async function actualizarSucursal(req, res, next) {
    try {
    const { id } = req.params;
    if (!esIdValido(id)) {
        return res.status(400).json({ ok: false, mensaje: 'El id de la sucursal no es válido' });
    }
    const { error, datos } = validarSucursal(req.body, { esActualizacion: true });
    if (error) return res.status(400).json({ ok: false, mensaje: error });

    const actualizada = await withTransaction(async (client) => {
        const actual = await client.query(
        'SELECT id_sucursal, activa FROM sucursal WHERE id_sucursal = $1 FOR UPDATE',
        [Number(id)]
        );
        if (actual.rowCount === 0) throw errorNegocio(404, 'Sucursal no encontrada');

        const repetida = await client.query(
        'SELECT 1 FROM sucursal WHERE LOWER(nombre) = LOWER($1) AND id_sucursal <> $2',
        [datos.nombre, Number(id)]
        );
        if (repetida.rowCount > 0) throw errorNegocio(409, 'Ya existe una sucursal con ese nombre');

        const desactivar = datos.activa === false && actual.rows[0].activa;
        if (desactivar) {
        const turnos = await client.query(
            `SELECT 1 FROM turno_caja t JOIN caja c ON c.id_caja = t.id_caja
            WHERE c.id_sucursal = $1 AND t.estado = 'ABIERTO' LIMIT 1`,
            [Number(id)]
        );
        if (turnos.rowCount > 0) {
            throw errorNegocio(409, 'La sucursal tiene un turno de caja abierto; ciérralo antes de desactivarla');
        }
        const otrasActivas = await client.query(
            'SELECT COUNT(*)::int AS n FROM sucursal WHERE activa AND id_sucursal <> $1',
            [Number(id)]
        );
        if (otrasActivas.rows[0].n === 0) {
            throw errorNegocio(409, 'No puedes desactivar la única sucursal activa');
        }
        }

        await client.query(
        `UPDATE sucursal
            SET nombre = $1, direccion = $2, telefono = $3, activa = COALESCE($4::boolean, activa)
            WHERE id_sucursal = $5`,
        [datos.nombre, datos.direccion, datos.telefono, typeof datos.activa === 'boolean' ? datos.activa : null, Number(id)]
        );

        return (await client.query(`${SELECT_SUCURSAL} WHERE s.id_sucursal = $1`, [Number(id)])).rows[0];
    });

    res.json({ ok: true, mensaje: 'Sucursal actualizada', data: actualizada });
    } catch (err) {
    responderError(err, res, next);
    }
}
