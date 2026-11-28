import { api } from './api';

const desempaquetar = (respuesta) => respuesta?.data ?? respuesta;

export async function listarPlanillas({ anio, mes } = {}) {
  const parametros = new URLSearchParams();
  if (anio) parametros.set('anio', anio);
  if (mes) parametros.set('mes', mes);
  const query = parametros.toString();
  const datos = desempaquetar(await api.get(`/planillas${query ? `?${query}` : ''}`));
  if (!Array.isArray(datos)) {
    throw new Error('La API devolvió un formato de planillas no válido.');
  }
  return datos;
}

export async function obtenerPlanilla(id) {
  return desempaquetar(await api.get(`/planillas/${id}`));
}

export async function generarPlanilla(datos) {
  return desempaquetar(await api.post('/planillas/generar', datos));
}
