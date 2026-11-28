import { query, withTransaction } from '../config/db.js';

// Pedidos de insumos entre sucursales.
// Flujo: la sucursal DESTINO solicita (PENDIENTE) -> la sucursal ORIGEN aprueba o rechaza.
// Al aprobar se descuenta en origen, se suma en destino y se registran dos movimientos TRASLADO.
// Alcance: el Gerente solo ve y opera pedidos de su sucursal; el Administrador, todos.

const ESTADOS = ['PENDIENTE', 'APROBADO', 'RECHAZADO', 'CANCELADO'];
const MAXIMO_CANTIDAD = 99999999.999;

const esIdValido = (valor) => Number.isInteger(Number(valor)) && Number(valor) > 0;
const redondear3 = (valor) => Math.round((Number(valor) + Number.EPSILON) * 1000) / 1000;

function errorNegocio(status, mensaje) {
  const err = new Error(mensaje);
  err.status = status;
  return err;
}

function responderError(err, res, next) {
  if (err.status) {
    return res.status(err.status).json({ ok: false, mensaje: err.message });
  }
  return next(err);
}

// Texto opcional de hasta 250 caracteres (nota o motivo)
function leerTextoOpcional(valor, campo) {
  if (valor === undefined || valor === null || valor === '') return null;
  if (typeof valor !== 'string' || valor.trim().length > 250) {
    throw errorNegocio(400, `${campo} debe ser un texto de máximo 250 caracteres`);
  }
  return valor.trim() || null;
}

// Un Gerente siempre opera con la sucursal de su token
function sucursalDelGerente(usuario) {
  if (!esIdValido(usuario.id_sucursal)) {
    throw errorNegocio(403, 'Tu usuario no tiene una sucursal asignada');
  }
  return Number(usuario.id_sucursal);
}

const SELECT_TRASLADO = `
  SELECT t.*,
         so.nombre AS sucursal_origen,
         sd.nombre AS sucursal_destino,
         us.nombre_usuario AS usuario_solicita,
         ur.nombre_usuario AS usuario_responde,
         COALESCE(
           json_agg(
             json_build_object(
               'id_insumo', d.id_insumo,
               'insumo', i.nombre,
               'abreviatura', um.abreviatura,
               'cantidad', d.cantidad,
               'existencia_origen', COALESCE(inv.existencia, 0)
             ) ORDER BY i.nombre
           ) FILTER (WHERE d.id_insumo IS NOT NULL),
           '[]'
         ) AS detalle
  FROM traslado t
  JOIN sucursal so ON so.id_sucursal = t.id_sucursal_origen
  JOIN sucursal sd ON sd.id_sucursal = t.id_sucursal_destino
  JOIN usuario us ON us.id_usuario = t.id_usuario_solicita
  LEFT JOIN usuario ur ON ur.id_usuario = t.id_usuario_responde
  LEFT JOIN traslado_detalle d ON d.id_traslado = t.id_traslado
  LEFT JOIN insumo i ON i.id_insumo = d.id_insumo
  LEFT JOIN unidad_medida um ON um.id_unidad = i.id_unidad
  LEFT JOIN inventario_sucursal inv
         ON inv.id_sucursal = t.id_sucursal_origen AND inv.id_insumo = d.id_insumo`;

const GROUP_TRASLADO = `
  GROUP BY t.id_traslado, so.nombre, sd.nombre, us.nombre_usuario, ur.nombre_usuario`;

async function obtenerTraslado(ejecutor, idTraslado) {
  const resultado = await ejecutor.query(
    `${SELECT_TRASLADO} WHERE t.id_traslado = $1 ${GROUP_TRASLADO}`,
    [idTraslado]
  );
  return resultado.rows[0] ?? null;
}

// GET /api/traslados?estado=PENDIENTE&tipo=solicitados|por_atender&id_sucursal=
//   solicitados  -> pedidos que MI sucursal hizo (soy destino)
//   por_atender  -> pedidos que le hicieron a MI sucursal (soy origen)
// id_sucursal solo lo usa el Administrador; el Gerente siempre usa la de su token.
export async function listarTraslados(req, res, next) {
  try {
    const { estado, tipo, id_sucursal } = req.query;
    const condiciones = [];
    const valores = [];

    let sucursal = null;
    if (req.usuario.rol === 'Administrador') {
      if (id_sucursal !== undefined && id_sucursal !== '') {
        if (!esIdValido(id_sucursal)) {
          return res.status(400).json({ ok: false, mensaje: 'id_sucursal debe ser un entero positivo' });
        }
        sucursal = Number(id_sucursal);
      }
    } else {
      sucursal = sucursalDelGerente(req.usuario);
    }

    if (tipo !== undefined && tipo !== '' && tipo !== 'solicitados' && tipo !== 'por_atender') {
      return res.status(400).json({ ok: false, mensaje: 'tipo debe ser solicitados o por_atender' });
    }

    if (sucursal) {
      valores.push(sucursal);
      const p = `$${valores.length}`;
      if (tipo === 'solicitados') condiciones.push(`t.id_sucursal_destino = ${p}`);
      else if (tipo === 'por_atender') condiciones.push(`t.id_sucursal_origen = ${p}`);
      else condiciones.push(`(t.id_sucursal_origen = ${p} OR t.id_sucursal_destino = ${p})`);
    }

    if (estado !== undefined && estado !== '') {
      if (!ESTADOS.includes(estado)) {
        return res.status(400).json({ ok: false, mensaje: `estado debe ser uno de: ${ESTADOS.join(', ')}` });
      }
      valores.push(estado);
      condiciones.push(`t.estado = $${valores.length}`);
    }

    const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

    const resultado = await query(
      `${SELECT_TRASLADO} ${where} ${GROUP_TRASLADO}
       ORDER BY t.fecha_solicitud DESC, t.id_traslado DESC`,
      valores
    );

    res.json({ ok: true, data: resultado.rows });
  } catch (err) {
    responderError(err, res, next);
  }
}

// POST /api/traslados
// Body: { id_sucursal_origen, nota?, detalles: [{ id_insumo, cantidad }] }
// La sucursal destino sale del token. El Administrador puede indicar id_sucursal_destino.
export async function crearTraslado(req, res, next) {
  try {
    const { id_sucursal_origen, id_sucursal_destino, nota, detalles } = req.body ?? {};

    const destino = req.usuario.rol === 'Administrador'
      ? Number(id_sucursal_destino ?? req.usuario.id_sucursal)
      : sucursalDelGerente(req.usuario);

    if (!esIdValido(id_sucursal_origen)) {
      return res.status(400).json({ ok: false, mensaje: 'Selecciona la sucursal a la que le pides el stock' });
    }
    if (!esIdValido(destino)) {
      return res.status(400).json({ ok: false, mensaje: 'Indica la sucursal que recibe el stock' });
    }
    const origen = Number(id_sucursal_origen);
    if (origen === destino) {
      return res.status(400).json({ ok: false, mensaje: 'No puedes pedir stock a tu misma sucursal' });
    }

    const notaLimpia = leerTextoOpcional(nota, 'nota');

    if (!Array.isArray(detalles) || detalles.length === 0 || detalles.length > 100) {
      return res.status(400).json({ ok: false, mensaje: 'Agrega entre 1 y 100 insumos al pedido' });
    }

    const lineas = new Map();
    for (const [indice, item] of detalles.entries()) {
      const idInsumo = Number(item?.id_insumo);
      const cantidad = redondear3(item?.cantidad);
      if (
        !esIdValido(idInsumo) ||
        !Number.isFinite(Number(item?.cantidad)) || cantidad <= 0 || cantidad > MAXIMO_CANTIDAD
      ) {
        return res.status(400).json({
          ok: false,
          mensaje: `Revisa la línea ${indice + 1}: selecciona un insumo y una cantidad mayor a 0`
        });
      }
      if (lineas.has(idInsumo)) {
        return res.status(400).json({
          ok: false,
          mensaje: `El insumo de la línea ${indice + 1} está repetido; agrúpalo en una sola línea`
        });
      }
      lineas.set(idInsumo, cantidad);
    }

    const creado = await withTransaction(async (client) => {
      const sucursales = await client.query(
        `SELECT id_sucursal FROM sucursal WHERE id_sucursal = ANY($1::int[]) AND activa = TRUE`,
        [[origen, destino]]
      );
      if (sucursales.rowCount !== 2) {
        throw errorNegocio(404, 'La sucursal de origen o de destino no existe o está inactiva');
      }

      const idsInsumos = [...lineas.keys()];
      const insumos = await client.query(
        `SELECT id_insumo FROM insumo WHERE id_insumo = ANY($1::int[]) AND activo = TRUE`,
        [idsInsumos]
      );
      if (insumos.rowCount !== idsInsumos.length) {
        throw errorNegocio(400, 'Uno o más insumos no existen o están inactivos');
      }

      const cabecera = await client.query(
        `INSERT INTO traslado (id_sucursal_origen, id_sucursal_destino, id_usuario_solicita, nota)
         VALUES ($1, $2, $3, $4)
         RETURNING id_traslado`,
        [origen, destino, req.usuario.id_usuario, notaLimpia]
      );
      const idTraslado = cabecera.rows[0].id_traslado;

      for (const [idInsumo, cantidad] of lineas) {
        await client.query(
          `INSERT INTO traslado_detalle (id_traslado, id_insumo, cantidad) VALUES ($1, $2, $3)`,
          [idTraslado, idInsumo, cantidad]
        );
      }

      return obtenerTraslado(client, idTraslado);
    });

    res.status(201).json({ ok: true, data: creado });
  } catch (err) {
    responderError(err, res, next);
  }
}

// Bloquea el pedido y verifica que siga PENDIENTE y que el usuario pueda responderlo.
// lado = 'origen' (aprobar / rechazar) o 'destino' (cancelar)
async function bloquearPendiente(client, idParam, usuario, lado) {
  if (!esIdValido(idParam)) {
    throw errorNegocio(400, 'El id del pedido debe ser un entero positivo');
  }

  const resultado = await client.query(
    `SELECT * FROM traslado WHERE id_traslado = $1 FOR UPDATE`,
    [Number(idParam)]
  );
  const traslado = resultado.rows[0];

  const sucursalUsuario = usuario.rol === 'Administrador' ? null : sucursalDelGerente(usuario);
  const participa = sucursalUsuario === null ||
    sucursalUsuario === traslado?.id_sucursal_origen ||
    sucursalUsuario === traslado?.id_sucursal_destino;

  // Un pedido de otras sucursales se trata como inexistente
  if (!traslado || !participa) {
    throw errorNegocio(404, 'Pedido no encontrado');
  }

  const columna = lado === 'origen' ? 'id_sucursal_origen' : 'id_sucursal_destino';
  if (sucursalUsuario !== null && sucursalUsuario !== traslado[columna]) {
    throw errorNegocio(
      403,
      lado === 'origen'
        ? 'Solo la sucursal que envía el stock puede responder este pedido'
        : 'Solo la sucursal que hizo el pedido puede cancelarlo'
    );
  }

  if (traslado.estado !== 'PENDIENTE') {
    throw errorNegocio(409, `El pedido ya está ${traslado.estado}`);
  }

  return traslado;
}

// PATCH /api/traslados/:id/aprobar
export async function aprobarTraslado(req, res, next) {
  try {
    const actualizado = await withTransaction(async (client) => {
      const traslado = await bloquearPendiente(client, req.params.id, req.usuario, 'origen');
      const origen = traslado.id_sucursal_origen;
      const destino = traslado.id_sucursal_destino;

      const detalle = await client.query(
        `SELECT d.id_insumo, d.cantidad, i.nombre
         FROM traslado_detalle d
         JOIN insumo i ON i.id_insumo = d.id_insumo
         WHERE d.id_traslado = $1
         ORDER BY d.id_insumo`,
        [traslado.id_traslado]
      );
      const idsInsumos = detalle.rows.map((l) => l.id_insumo);

      // Asegura que el destino tenga fila de inventario para cada insumo
      await client.query(
        `INSERT INTO inventario_sucursal (id_sucursal, id_insumo, existencia)
         SELECT $1, x, 0 FROM unnest($2::int[]) AS x
         ON CONFLICT (id_sucursal, id_insumo) DO NOTHING`,
        [destino, idsInsumos]
      );

      // Bloquea origen y destino siempre en el mismo orden para evitar bloqueos cruzados
      const filas = await client.query(
        `SELECT id_sucursal, id_insumo, existencia
         FROM inventario_sucursal
         WHERE id_sucursal = ANY($1::int[]) AND id_insumo = ANY($2::int[])
         ORDER BY id_sucursal, id_insumo
         FOR UPDATE`,
        [[origen, destino], idsInsumos]
      );
      const existenciaOrigen = new Map(
        filas.rows
          .filter((f) => f.id_sucursal === origen)
          .map((f) => [f.id_insumo, Number(f.existencia)])
      );

      const nombreOrigen = (await client.query(
        'SELECT nombre FROM sucursal WHERE id_sucursal = $1', [origen]
      )).rows[0].nombre;

      for (const linea of detalle.rows) {
        const disponible = existenciaOrigen.get(linea.id_insumo) ?? 0;
        if (disponible < Number(linea.cantidad)) {
          throw errorNegocio(
            409,
            `Stock insuficiente de ${linea.nombre} en ${nombreOrigen} (disponible: ${disponible}, solicitado: ${Number(linea.cantidad)})`
          );
        }
      }

      for (const linea of detalle.rows) {
        await client.query(
          `UPDATE inventario_sucursal SET existencia = existencia - $1
           WHERE id_sucursal = $2 AND id_insumo = $3`,
          [linea.cantidad, origen, linea.id_insumo]
        );
        await client.query(
          `UPDATE inventario_sucursal SET existencia = existencia + $1
           WHERE id_sucursal = $2 AND id_insumo = $3`,
          [linea.cantidad, destino, linea.id_insumo]
        );
        await client.query(
          `INSERT INTO movimiento_inventario
             (id_sucursal, id_insumo, id_usuario, tipo_movimiento, cantidad, referencia, id_referencia)
           VALUES ($1, $2, $3, 'TRASLADO', $4, 'TRASLADO', $5),
                  ($6, $2, $3, 'TRASLADO', $7, 'TRASLADO', $5)`,
          [origen, linea.id_insumo, req.usuario.id_usuario, -Number(linea.cantidad),
            traslado.id_traslado, destino, Number(linea.cantidad)]
        );
      }

      await client.query(
        `UPDATE traslado
         SET estado = 'APROBADO', id_usuario_responde = $1, fecha_respuesta = NOW()
         WHERE id_traslado = $2`,
        [req.usuario.id_usuario, traslado.id_traslado]
      );

      return obtenerTraslado(client, traslado.id_traslado);
    });

    res.json({ ok: true, data: actualizado });
  } catch (err) {
    responderError(err, res, next);
  }
}

// PATCH /api/traslados/:id/rechazar   Body: { motivo? }
export async function rechazarTraslado(req, res, next) {
  try {
    const motivo = leerTextoOpcional(req.body?.motivo, 'motivo');
    const actualizado = await withTransaction(async (client) => {
      const traslado = await bloquearPendiente(client, req.params.id, req.usuario, 'origen');
      await client.query(
        `UPDATE traslado
         SET estado = 'RECHAZADO', id_usuario_responde = $1, fecha_respuesta = NOW(),
             motivo_respuesta = $2
         WHERE id_traslado = $3`,
        [req.usuario.id_usuario, motivo, traslado.id_traslado]
      );
      return obtenerTraslado(client, traslado.id_traslado);
    });

    res.json({ ok: true, data: actualizado });
  } catch (err) {
    responderError(err, res, next);
  }
}

// PATCH /api/traslados/:id/cancelar
export async function cancelarTraslado(req, res, next) {
  try {
    const actualizado = await withTransaction(async (client) => {
      const traslado = await bloquearPendiente(client, req.params.id, req.usuario, 'destino');
      await client.query(
        `UPDATE traslado
         SET estado = 'CANCELADO', id_usuario_responde = $1, fecha_respuesta = NOW()
         WHERE id_traslado = $2`,
        [req.usuario.id_usuario, traslado.id_traslado]
      );
      return obtenerTraslado(client, traslado.id_traslado);
    });

    res.json({ ok: true, data: actualizado });
  } catch (err) {
    responderError(err, res, next);
  }
}
