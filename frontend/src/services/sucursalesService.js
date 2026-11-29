import { api } from './api';

// Gestión de sucursales (pantalla de Administración, solo Administrador)
const desempaquetar = (respuesta) => (respuesta && respuesta.data !== undefined ? respuesta.data : respuesta);

// Incluye las sucursales inactivas y el número de cajas de cada una
export async function listarSucursalesAdmin() {
  const lista = desempaquetar(await api.get('/sucursales?todas=true'));
  if (!Array.isArray(lista)) {
    throw new Error('La API devolvió un formato de sucursales no válido.');
  }
  return lista;
}

// datos: { nombre, direccion?, telefono? }
export async function crearSucursal(datos) {
  return desempaquetar(await api.post('/sucursales', datos));
}

// datos: { nombre, direccion?, telefono?, activa? }
export async function actualizarSucursal(id, datos) {
  return desempaquetar(await api.put(`/sucursales/${id}`, datos));
}
