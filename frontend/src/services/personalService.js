import { api } from './api';

const desempaquetar = (respuesta) => respuesta?.data ?? respuesta;

async function obtenerLista(ruta, recurso) {
  const datos = desempaquetar(await api.get(ruta));
  if (!Array.isArray(datos)) {
    throw new Error(`La API devolvió un formato de ${recurso} no válido.`);
  }
  return datos;
}

export const listarEmpleados = (filtros = {}) => {
  const parametros = new URLSearchParams();
  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') parametros.set(clave, valor);
  });
  const query = parametros.toString();
  return obtenerLista(`/empleados${query ? `?${query}` : ''}`, 'empleados');
};

export async function guardarEmpleado(empleado, id) {
  const respuesta = id
    ? await api.put(`/empleados/${id}`, empleado)
    : await api.post('/empleados', empleado);
  return desempaquetar(respuesta);
}

export const listarUsuarios = () => obtenerLista('/usuarios', 'usuarios');
export const listarRoles = () => obtenerLista('/roles', 'roles');

export async function crearUsuario(usuario) {
  return desempaquetar(await api.post('/usuarios', usuario));
}

export async function actualizarUsuario(id, cambios) {
  return desempaquetar(await api.put(`/usuarios/${id}`, cambios));
}

export const listarParametrosLegales = () => obtenerLista('/parametros-legales', 'parámetros legales');
export const listarTramosRenta = () => obtenerLista('/tramos-renta', 'tramos de renta');

export async function actualizarParametroLegal(clave, cambios) {
  return desempaquetar(await api.put(`/parametros-legales/${encodeURIComponent(clave)}`, cambios));
}
