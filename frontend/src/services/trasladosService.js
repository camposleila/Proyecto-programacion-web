import { api } from './api';

const desempaquetar = (respuesta) => (
  respuesta && respuesta.data !== undefined ? respuesta.data : respuesta
);

export async function listarTraslados(filtros = {}) {
  const parametros = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== '' && valor !== null && valor !== undefined) {
      parametros.set(clave, String(valor));
    }
  }
  const query = parametros.toString();
  const respuesta = await api.get(`/traslados${query ? `?${query}` : ''}`);
  const datos = desempaquetar(respuesta);
  if (!Array.isArray(datos)) {
    throw new Error('La API devolvió un formato de traslados no válido.');
  }
  return datos;
}

export async function crearTraslado(payload) {
  return desempaquetar(await api.post('/traslados', payload));
}

export async function aprobarTraslado(id) {
  return desempaquetar(await api.patch(`/traslados/${id}/aprobar`));
}

export async function rechazarTraslado(id, motivo = '') {
  return desempaquetar(await api.patch(`/traslados/${id}/rechazar`, { motivo }));
}

export async function cancelarTraslado(id) {
  return desempaquetar(await api.patch(`/traslados/${id}/cancelar`));
}