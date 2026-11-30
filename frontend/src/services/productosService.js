import { api } from './api';
import productosDemo from '../data/productos-demo.json';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, '');

// La API responde { ok, data }. Se acepta también un arreglo directo.
const desempaquetar = (r) => (r && r.data !== undefined ? r.data : r);

export function resolverUrlImagenProducto(ruta) {
  if (!ruta) return null;
  if (/^https?:\/\//i.test(ruta)) return ruta;

  const origenApi = API_URL.replace(/\/api\/?$/, '');
  const base = /^https?:\/\//i.test(origenApi) ? origenApi : window.location.origin;
  const rutaNormalizada = ruta.startsWith('/') ? ruta : `/${ruta}`;

  return new URL(rutaNormalizada, `${base}/`).toString();
}

export async function subirImagenProducto(idProducto, archivo) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) {
    throw new Error('La imagen debe ser JPG, PNG o WEBP.');
  }
  if (archivo.size > 2 * 1024 * 1024) {
    throw new Error('La imagen no puede pesar más de 2 MB.');
  }

  const formulario = new FormData();
  formulario.append('imagen', archivo);
  const token = localStorage.getItem('token');
  const respuesta = await fetch(`${API_URL}/productos/${idProducto}/imagen`, {
    method: 'PUT',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formulario
  });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new Error(datos.mensaje || `Error ${respuesta.status}`);
  }
  return desempaquetar(datos);
}

export async function eliminarImagenProducto(idProducto) {
  return desempaquetar(await api.delete(`/productos/${idProducto}/imagen`));
}

const NOMBRES_CATEGORIA_DEMO = {
  1: 'Bebidas calientes',
  2: 'Bebidas frías',
  3: 'Repostería',
  4: 'Empacados'
};

// Normaliza un producto a la forma que usa el POS. Tolera nombres de campo distintos.
export const normalizarProducto = (p) => ({
  id_producto: p.id_producto ?? p.id,
  nombre: p.nombre,
  precio: Number(p.precio ?? p.precio_venta ?? p.precio_unitario ?? 0),
  id_categoria: p.id_categoria ?? p.categoria_id ?? null,
  categoria: p.categoria ?? p.categoria_nombre ?? p.nombre_categoria ?? '',
  imagen: p.imagen_url ?? p.imagen ?? p.foto ?? p.url_imagen ?? null,
  activo: p.activo !== false,
  solo_demo: p.solo_demo === true
});

function catalogoDeDemostracion(aviso) {
  return {
    productos: productosDemo.map((p) => normalizarProducto({
      ...p,
      categoria: NOMBRES_CATEGORIA_DEMO[p.id_categoria] || `Categoría ${p.id_categoria}`,
      solo_demo: true
    })),
    aviso
  };
}

export async function listarProductos() {
  try {
    const lista = desempaquetar(await api.get('/productos?activo=true'));
    if (!Array.isArray(lista)) {
      throw new Error('La API devolvió un formato de productos no válido.');
    }
    const productos = lista.map(normalizarProducto).filter((p) => p.activo);
    if (productos.length) return { productos, aviso: '' };
    return catalogoDeDemostracion(
      'La API no tiene productos activos; se muestran productos de demostración.'
    );
  } catch (error) {
    return catalogoDeDemostracion(
      `No se pudo cargar el catálogo de la API (${error.message}); se muestran productos de demostración.`
    );
  }
}

export async function listarCategorias() {
  const lista = desempaquetar(await api.get('/categorias')) || [];
  return lista.map((c) => ({
    id_categoria: c.id_categoria ?? c.id,
    nombre: c.nombre
  }));
}

export async function crearCategoriaProducto(nombre) {
  return desempaquetar(await api.post('/categorias', { nombre }));
}

export async function eliminarCategoriaProducto(idCategoria) {
  return desempaquetar(await api.delete(`/categorias/${idCategoria}`));
}

// Funciones para la administración de productos

export async function listarProductosInventario() {
  return desempaquetar(await api.get('/productos'));
}

export async function obtenerProducto(id) {
  return desempaquetar(await api.get(`/productos/${id}`));
}

export async function crearProducto(producto) {
  return desempaquetar(await api.post('/productos', producto));
}

export async function actualizarProducto(id, producto) {
  return desempaquetar(await api.put(`/productos/${id}`, producto));
}

export async function eliminarProducto(id) {
  return desempaquetar(await api.delete(`/productos/${id}`));
}
