
import { useEffect, useState } from 'react';
import { Image, X } from 'lucide-react';

import Modal from '../ui/Modal.jsx';
import CampoFormulario from '../ui/CampoFormulario.jsx';
import EditorReceta from './EditorReceta.jsx';

import {
  listarCategorias,
  obtenerProducto,
  crearProducto,
  actualizarProducto,
  subirImagenProducto,
  eliminarImagenProducto,
  resolverUrlImagenProducto
} from '../../services/productosService';

import { listarInsumos } from '../../services/insumoService';

export default function FormularioProducto({
  idProducto,
  onCerrar,
  onGuardado
}) {
  const [formulario, setFormulario] = useState({
    nombre: '',
    id_categoria: '',
    tipo_producto: 'ELABORADO',
    precio_venta: '',
    activo: true,
    receta: []
  });

  const [categorias, setCategorias] = useState([]);
  const [insumos, setInsumos] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [error, setError] = useState('');
  const [imagenArchivo, setImagenArchivo] = useState(null);
  const [imagenActual, setImagenActual] = useState(null);
  const [quitarImagen, setQuitarImagen] = useState(false);
  const [vistaPreviaArchivo, setVistaPreviaArchivo] = useState('');
  const [idProductoGuardado, setIdProductoGuardado] = useState(null);
  const idProductoActual = idProducto || idProductoGuardado;

  useEffect(() => {
    if (!imagenArchivo) {
      setVistaPreviaArchivo('');
      return undefined;
    }
    const url = URL.createObjectURL(imagenArchivo);
    setVistaPreviaArchivo(url);
    return () => URL.revokeObjectURL(url);
  }, [imagenArchivo]);

  useEffect(() => {
    async function cargarDatos() {
      try {
        setCargando(true);
        setErrorCarga('');

        const [cats, ingredientes] = await Promise.all([
          listarCategorias(),
          listarInsumos()
        ]);

        setCategorias(cats);
        setInsumos(ingredientes);

        if (idProducto) {
          const producto = await obtenerProducto(idProducto);

          setFormulario({
            nombre: producto.nombre,
            id_categoria: producto.id_categoria,
            tipo_producto: producto.tipo_producto,
            precio_venta: producto.precio_venta,
            activo: producto.activo,
            receta: producto.receta || []
          });
          setImagenActual(producto.imagen_url || producto.imagen || null);

          // Conserva los insumos de una receta existente.
          const adicionales = (producto.receta || [])
            .filter(r => !ingredientes.some(
              i => Number(i.id_insumo) === Number(r.id_insumo)
            ))
            .map(r => ({
              ...r,
              nombre: r.insumo
            }));

          setInsumos([...ingredientes, ...adicionales]);
        }
      } catch (err) {
        setErrorCarga(err.message);
      } finally {
        setCargando(false);
      }
    }

    cargarDatos();
  }, [idProducto]);

  function cambiarCampo(campo, valor) {
    setFormulario(anterior => ({
      ...anterior,
      [campo]: valor
    }));
  }

  function cambiarTipo(tipo) {
    setFormulario(anterior => ({
      ...anterior,
      tipo_producto: tipo,
      receta: tipo === anterior.tipo_producto
        ? anterior.receta
        : []
    }));
  }

  async function guardar(e) {
    e.preventDefault();
    setError('');

    if (!formulario.nombre.trim()) {
      setError('Ingresá el nombre del producto.');
      return;
    }

    if (!formulario.id_categoria) {
      setError('Seleccioná una categoría.');
      return;
    }

    const precio = Number(formulario.precio_venta);

    if (
      formulario.precio_venta === '' ||
      !Number.isFinite(precio) ||
      precio < 0
    ) {
      setError('Ingresá un precio válido.');
      return;
    }

    if (formulario.receta.length === 0) {
      setError('Agregá al menos un insumo a la receta.');
      return;
    }

    const receta = formulario.receta.map(item => ({
      id_insumo: Number(item.id_insumo),
      cantidad: Number(item.cantidad)
    }));

    if (receta.some(item =>
      !Number.isInteger(item.id_insumo) ||
      item.id_insumo <= 0 ||
      !Number.isFinite(item.cantidad) ||
      item.cantidad <= 0
    )) {
      setError('Revisá los insumos y sus cantidades.');
      return;
    }

    const ids = receta.map(item => item.id_insumo);

    if (new Set(ids).size !== ids.length) {
      setError('No se pueden repetir insumos.');
      return;
    }

    if (
      formulario.tipo_producto === 'REVENTA' &&
      (receta.length !== 1 || receta[0].cantidad !== 1)
    ) {
      setError('La reventa debe consumir una sola unidad.');
      return;
    }

    const datos = {
      nombre: formulario.nombre.trim(),
      id_categoria: Number(formulario.id_categoria),
      tipo_producto: formulario.tipo_producto,
      precio_venta: precio,
      activo: formulario.activo,
      receta
    };

    let productoPersistido = false;
    try {
      setGuardando(true);

      let productoGuardado;
      if (idProductoActual) {
        productoGuardado = await actualizarProducto(idProductoActual, datos);
      } else {
        productoGuardado = await crearProducto(datos);
      }
      productoPersistido = true;

      const idGuardado = Number(idProductoActual || productoGuardado?.id_producto);
      if (!idProductoActual && Number.isInteger(idGuardado) && idGuardado > 0) {
        setIdProductoGuardado(idGuardado);
      }
      if (imagenArchivo) {
        if (!Number.isInteger(idGuardado) || idGuardado <= 0) {
          throw new Error('No se recibió el identificador del producto para asociar la imagen.');
        }
        await subirImagenProducto(idGuardado, imagenArchivo);
      } else if (quitarImagen && idProductoActual) {
        await eliminarImagenProducto(idGuardado);
      }

      onGuardado();
    } catch (err) {
      setError(productoPersistido && (imagenArchivo || quitarImagen)
        ? `El producto se guardó, pero no se pudo completar la imagen: ${err.message}`
        : err.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal
      abierto={true}
      onCerrar={onCerrar}
      titulo={idProductoActual ? 'Editar producto' : 'Nuevo producto'}
      ancho="max-w-3xl"
      ocultarCerrar={guardando}
    >
      {cargando ? (
        <p className="py-8 text-center text-oliva">
          Cargando información...
        </p>
      ) : errorCarga ? (
        <div className="rounded-lg bg-red-100 p-4 text-red-700">
          {errorCarga}
        </div>
      ) : (
        <form onSubmit={guardar} className="space-y-5">

          {error && (
            <div className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <CampoFormulario
            id="nombre"
            etiqueta="Nombre del producto"
            obligatorio
          >
            <input
              id="nombre"
              type="text"
              className="campo"
              maxLength={100}
              value={formulario.nombre}
              onChange={e =>
                cambiarCampo('nombre', e.target.value)
              }
              required
            />
          </CampoFormulario>

          <div className="grid gap-4 sm:grid-cols-2">

            <CampoFormulario
              id="categoria"
              etiqueta="Categoría"
              obligatorio
            >
              <select
                id="categoria"
                className="campo"
                value={formulario.id_categoria}
                onChange={e =>
                  cambiarCampo('id_categoria', e.target.value)
                }
                required
              >
                <option value="">
                  Seleccionar categoría
                </option>

                {categorias.map(c => (
                  <option
                    key={c.id_categoria}
                    value={c.id_categoria}
                  >
                    {c.nombre}
                  </option>
                ))}
              </select>
            </CampoFormulario>

            <CampoFormulario
              id="tipo"
              etiqueta="Tipo de producto"
              obligatorio
            >
              <select
                id="tipo"
                className="campo"
                value={formulario.tipo_producto}
                onChange={e => cambiarTipo(e.target.value)}
                required
              >
                <option value="ELABORADO">Elaborado</option>
                <option value="REVENTA">Reventa</option>
              </select>
            </CampoFormulario>

            <CampoFormulario
              id="precio"
              etiqueta="Precio de venta ($, IVA incluido)"
              obligatorio
            >
              <input
                id="precio"
                type="number"
                min="0"
                step="0.01"
                className="campo"
                value={formulario.precio_venta}
                onChange={e =>
                  cambiarCampo('precio_venta', e.target.value)
                }
                required
              />
            </CampoFormulario>

            {idProductoActual && (
              <CampoFormulario
                id="activo"
                etiqueta="Estado"
              >
                <select
                  id="activo"
                  className="campo"
                  value={String(formulario.activo)}
                  onChange={e =>
                    cambiarCampo(
                      'activo',
                      e.target.value === 'true'
                    )
                  }
                >
                  <option value="true">Activo</option>
                  <option value="false">Inactivo</option>
                </select>
              </CampoFormulario>
            )}

          </div>

          <section className="space-y-3 rounded-xl border border-oliva/30 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Image size={17} />
              Imagen del producto
            </div>
            <p className="text-xs text-oliva">JPG, PNG o WEBP. Tamaño máximo: 2 MB.</p>
            {(vistaPreviaArchivo || (imagenActual && !quitarImagen)) && (
              <img
                src={vistaPreviaArchivo || resolverUrlImagenProducto(imagenActual)}
                alt="Vista previa del producto"
                className="h-36 w-full rounded-lg bg-oliva/10 object-contain"
              />
            )}
            {quitarImagen && !imagenArchivo && (
              <p className="text-sm text-oliva">La imagen actual se quitará al guardar.</p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <input
                className="campo max-w-md"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(evento) => {
                  setError('');
                  setImagenArchivo(evento.target.files?.[0] || null);
                  setQuitarImagen(false);
                }}
              />
              {imagenArchivo && (
                <button
                  type="button"
                  className="btn-claro inline-flex items-center gap-1"
                  onClick={() => setImagenArchivo(null)}
                  aria-label="Quitar imagen seleccionada"
                >
                  <X size={15} /> Quitar selección
                </button>
              )}
              {idProductoActual && imagenActual && (
                <button
                  type="button"
                  className="btn-claro"
                  onClick={() => {
                    setImagenArchivo(null);
                    setQuitarImagen(!quitarImagen);
                  }}
                >
                  {quitarImagen ? 'Conservar imagen actual' : 'Quitar imagen actual'}
                </button>
              )}
            </div>
          </section>

          <hr className="border-oliva/30" />

          <EditorReceta
            receta={formulario.receta}
            insumos={insumos}
            tipoProducto={formulario.tipo_producto}
            onChange={receta => cambiarCampo('receta', receta)}
          />

          <div className="flex justify-end gap-3 border-t border-oliva/30 pt-4">

            <button
              type="button"
              className="btn-claro"
              onClick={onCerrar}
              disabled={guardando}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="btn-oscuro"
              disabled={guardando}
            >
              {guardando ? 'Guardando...' : 'Guardar producto'}
            </button>

          </div>

        </form>
      )}
    </Modal>
  );
}
