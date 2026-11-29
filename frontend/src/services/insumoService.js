import { api } from './api';

export async function listarInsumos() {
  const respuesta = await api.get('/insumos?activo=true');
  return respuesta.data ?? respuesta;
}

export async function listarUnidadesMedida() {
  const respuesta = await api.get('/unidades-medida');
  return respuesta.data ?? respuesta;
}

export async function crearInsumo({ nombre, id_unidad }) {
  const respuesta = await api.post('/insumos', {
    nombre: nombre.trim(),
    id_unidad: Number(id_unidad)
  });
  return respuesta.data ?? respuesta;
}