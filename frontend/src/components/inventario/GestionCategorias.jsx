import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import {
  crearCategoriaProducto,
  eliminarCategoriaProducto,
  listarCategorias,
  listarProductosInventario
} from '../../services/productosService';

export default function GestionCategorias({ puedeEditar }) {
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);
  const [nombre, setNombre] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [actualizacion, setActualizacion] = useState(0);

  useEffect(() => {
    let vigente = true;
    setError('');
    Promise.all([listarCategorias(), listarProductosInventario()])
      .then(([listaCategorias, listaProductos]) => {
        if (!Array.isArray(listaProductos)) {
          throw new Error('La API devolvió un formato de productos no válido.');
        }
        if (vigente) {
          setCategorias(listaCategorias);
          setProductos(listaProductos);
        }
      })
      .catch((err) => vigente && setError(err.message || 'No se pudieron cargar las categorías.'))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [actualizacion]);

  async function guardarCategoria(evento) {
    evento.preventDefault();
    const nombreLimpio = nombre.trim();
    setError('');
    setMensaje('');
    if (!nombreLimpio) {
      setError('Escribe el nombre de la categoría.');
      return;
    }
    if (/\d/.test(nombreLimpio)) {
      setError('El nombre de la categoría no puede contener números.');
      return;
    }

    async function eliminarCategoria(categoria, cantidadProductos) {
      if (cantidadProductos > 0) return;
      if (!window.confirm(`¿Eliminar la categoría "${categoria.nombre}"? Esta acción no se puede deshacer.`)) return;

      setError('');
      setMensaje('');
      setEliminando(categoria.id_categoria);
      try {
        const resultado = await eliminarCategoriaProducto(categoria.id_categoria);
        setMensaje(resultado?.mensaje || 'Categoría eliminada correctamente.');
        setActualizacion((valor) => valor + 1);
      } catch (err) {
        setError(err.message || 'No se pudo eliminar la categoría.');
      } finally {
        setEliminando(null);
      }
    }

    setGuardando(true);
    try {
      const resultado = await crearCategoriaProducto(nombreLimpio);
      setNombre('');
      setMensaje(resultado?.mensaje || 'Categoría agregada correctamente.');
      setActualizacion((valor) => valor + 1);
    } catch (err) {
      setError(err.message || 'No se pudo agregar la categoría.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Categorías de productos</h2>
        <p className="mt-1 text-sm text-oliva">Organiza los productos con las categorías registradas en el sistema.</p>
      </div>

      {puedeEditar && (
        <form onSubmit={guardarCategoria} className="flex flex-wrap items-end gap-3 rounded-xl border border-oliva/30 p-4">
          <label className="min-w-[220px] flex-1 text-sm font-medium">
            Nueva categoría
            <input
              className="campo mt-1"
              value={nombre}
              onChange={(evento) => setNombre(evento.target.value)}
              maxLength={60}
              required
            />
          </label>
          <button type="submit" className="btn-oscuro inline-flex items-center gap-2" disabled={guardando}>
            <Plus size={16} />
            {guardando ? 'Guardando…' : 'Agregar categoría'}
          </button>
        </form>
      )}

      <div className="rounded-xl border border-celeste bg-celeste/30 p-4 text-sm">
        <strong>Eliminación:</strong> solo se pueden eliminar categorías sin productos asociados. El servidor vuelve a validar esta condición al confirmar la acción.
      </div>

      {mensaje && <p role="status" className="mensaje-exito">{mensaje}</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="flex justify-end">
        <button
          type="button"
          className="btn-claro inline-flex items-center gap-2"
          onClick={() => { setCargando(true); setActualizacion((valor) => valor + 1); }}
          disabled={cargando}
        >
          <RefreshCw size={16} className={cargando ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>

      {cargando ? (
        <p className="py-8 text-center text-sm text-oliva">Cargando categorías…</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-oliva/30">
          <div className="grid grid-cols-[1fr_auto_auto] gap-3 bg-oliva/10 px-4 py-3 text-xs font-bold uppercase text-oliva">
            <span>Categoría</span>
            <span>Productos asociados</span>
            <span>Acción</span>
          </div>
          {categorias.map((categoria) => {
            const cantidad = productos.filter(
              (producto) => Number(producto.id_categoria) === Number(categoria.id_categoria)
            ).length;
            return (
              <div key={categoria.id_categoria} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-t border-oliva/20 px-4 py-3 text-sm">
                <span className="font-semibold">{categoria.nombre}</span>
                <span>{cantidad}</span>
                {puedeEditar && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={cantidad > 0 || eliminando === categoria.id_categoria}
                    onClick={() => eliminarCategoria(categoria, cantidad)}
                    title={cantidad
                      ? 'No se puede eliminar mientras tenga productos asociados.'
                      : 'Eliminar categoría vacía'}
                  >
                    <Trash2 size={15} className={eliminando === categoria.id_categoria ? 'animate-pulse' : ''} />
                    {eliminando === categoria.id_categoria ? 'Eliminando…' : 'Eliminar'}
                  </button>
                )}
              </div>
            );
          })}
          {!categorias.length && <p className="p-5 text-center text-sm text-oliva">No hay categorías registradas.</p>}
        </div>
      )}
    </section>
  );
}