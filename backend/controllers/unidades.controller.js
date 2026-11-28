import { query } from '../config/db.js';

// GET /api/unidades-medida
// Catálogo de unidades de medida para los insumos (g, ml, und...).
export async function listarUnidades(req, res, next) {
  try {
    const resultado = await query(
      `SELECT id_unidad, nombre, abreviatura
       FROM unidad_medida
       ORDER BY nombre ASC`
    );

    res.json({ ok: true, data: resultado.rows });
  } catch (err) {
    next(err);
  }
}
