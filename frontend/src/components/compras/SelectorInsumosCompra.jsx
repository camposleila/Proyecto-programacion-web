import { useMemo, useState } from 'react';
import { ArrowLeft, Check, PackagePlus, Plus, Search, X } from 'lucide-react';
import { crearInsumo, listarUnidadesMedida } from '../../services/insumoService';

const inputClass =
  'w-full rounded-xl border border-marino/20 bg-crema/50 px-3 py-2.5 text-sm text-marino focus:border-marino focus:outline-none';

export default function SelectorInsumosCompra({
  insumos,
  idsEnDetalle,
  indiceFila,
  insumoInicial,
  puedeCrear,
  onClose,
  onConfirmar,
  onInsumoCreado
}) {
  const [busqueda, setBusqueda] = useState('');
  const [seleccionados, setSeleccionados] = useState(
    insumoInicial ? [String(insumoInicial)] : []
  );
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [unidades, setUnidades] = useState([]);
  const [cargandoUnidades, setCargandoUnidades] = useState(false);
  const [errorUnidades, setErrorUnidades] = useState('');
  const [nombreNuevo, setNombreNuevo] = useState('');
  const [unidadNueva, setUnidadNueva] = useState('');
  const [guardandoInsumo, setGuardandoInsumo] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');

  const insumosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es');
    return [...insumos]
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }))
      .filter((insumo) => {
        if (!texto) return true;
        return `${insumo.nombre} ${insumo.abreviatura || ''} ${insumo.unidad_medida || ''}`
          .toLocaleLowerCase('es')
          .includes(texto);
      });
  }, [insumos, busqueda]);

  async function abrirFormulario() {
    setMostrarFormulario(true);
    setErrorFormulario('');
    setMensajeExito('');
    if (unidades.length > 0) return;

    setCargandoUnidades(true);
    setErrorUnidades('');
    try {
      const lista = await listarUnidadesMedida();
      if (!Array.isArray(lista)) {
        throw new Error('La API devolvió un formato de unidades de medida no válido.');
      }
      setUnidades(lista);
    } catch (error) {
      setErrorUnidades(error.message || 'No se pudieron cargar las unidades de medida.');
    } finally {
      setCargandoUnidades(false);
    }
  }

  function alternarSeleccion(idInsumo) {
    const id = String(idInsumo);
    if (indiceFila !== null) {
      setSeleccionados([id]);
      return;
    }
    setSeleccionados((actuales) => (
      actuales.includes(id)
        ? actuales.filter((seleccionado) => seleccionado !== id)
        : [...actuales, id]
    ));
  }

  async function registrarNuevoInsumo(evento) {
    evento.preventDefault();
    setErrorFormulario('');
    setMensajeExito('');
    if (!nombreNuevo.trim()) {
      setErrorFormulario('Escribe el nombre del insumo.');
      return;
    }
    if (!unidadNueva) {
      setErrorFormulario('Selecciona una unidad de medida.');
      return;
    }

    setGuardandoInsumo(true);
    try {
      const creado = await crearInsumo({ nombre: nombreNuevo, id_unidad: unidadNueva });
      if (!creado?.id_insumo) {
        throw new Error('La API no devolvió el insumo creado.');
      }
      const unidad = unidades.find((item) => String(item.id_unidad) === String(creado.id_unidad || unidadNueva));
      const nuevoInsumo = {
        ...creado,
        unidad_medida: unidad?.nombre || '',
        abreviatura: unidad?.abreviatura || ''
      };
      onInsumoCreado(nuevoInsumo);
      setSeleccionados((actuales) => (
        indiceFila !== null
          ? [String(nuevoInsumo.id_insumo)]
          : [...new Set([...actuales, String(nuevoInsumo.id_insumo)])]
      ));
      setBusqueda(nuevoInsumo.nombre);
      setNombreNuevo('');
      setUnidadNueva('');
      setMostrarFormulario(false);
      setMensajeExito(`${nuevoInsumo.nombre} se registró y quedó seleccionado.`);
    } catch (error) {
      setErrorFormulario(error.message || 'No se pudo registrar el insumo.');
    } finally {
      setGuardandoInsumo(false);
    }
  }

  const seleccionActual = insumos.filter((insumo) =>
    seleccionados.includes(String(insumo.id_insumo))
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-marino/50 p-3 sm:p-5"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="selector-insumos-titulo"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-marino/10 px-5 py-4 sm:px-6">
          <div>
            <h2 id="selector-insumos-titulo" className="text-lg font-bold text-marino">
              {mostrarFormulario ? 'Registrar nuevo insumo' : 'Seleccionar insumos'}
            </h2>
            <p className="mt-1 text-xs text-marino/65">
              {mostrarFormulario
                ? 'El inventario se actualizará al guardar la compra.'
                : indiceFila !== null
                  ? 'Busca y elige un insumo para esta línea.'
                  : 'Busca en el catálogo y selecciona uno o varios insumos para el detalle.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de insumos"
            className="rounded-full p-1.5 text-marino/60 transition hover:bg-marino/10 hover:text-marino"
          >
            <X size={20} />
          </button>
        </header>

        {mostrarFormulario ? (
          <form onSubmit={registrarNuevoInsumo} className="space-y-4 overflow-y-auto p-5 sm:p-6">
            {errorUnidades && (
              <div className="rounded-xl bg-rosa/30 px-4 py-3 text-sm font-medium text-marino" role="alert">
                {errorUnidades}
                <button
                  type="button"
                  onClick={abrirFormulario}
                  className="ml-2 font-bold underline"
                >
                  Reintentar
                </button>
              </div>
            )}
            {errorFormulario && (
              <p className="rounded-xl bg-rosa/30 px-4 py-3 text-sm font-medium text-marino" role="alert">
                {errorFormulario}
              </p>
            )}

            <div>
              <label htmlFor="nuevo-insumo-nombre" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-marino/75">
                Nombre del insumo *
              </label>
              <input
                id="nuevo-insumo-nombre"
                value={nombreNuevo}
                onChange={(evento) => setNombreNuevo(evento.target.value)}
                maxLength={100}
                autoFocus
                className={inputClass}
                placeholder="Ej. Leche entera"
                required
              />
            </div>

            <div>
              <label htmlFor="nuevo-insumo-unidad" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-marino/75">
                Unidad de medida *
              </label>
              <select
                id="nuevo-insumo-unidad"
                value={unidadNueva}
                onChange={(evento) => setUnidadNueva(evento.target.value)}
                className={inputClass}
                disabled={cargandoUnidades || Boolean(errorUnidades)}
                required
              >
                <option value="">
                  {cargandoUnidades ? 'Cargando unidades...' : '-- Seleccionar unidad --'}
                </option>
                {unidades.map((unidad) => (
                  <option key={unidad.id_unidad} value={unidad.id_unidad}>
                    {unidad.nombre} ({unidad.abreviatura})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap justify-between gap-2 border-t border-marino/10 pt-4">
              <button
                type="button"
                onClick={() => {
                  setMostrarFormulario(false);
                  setErrorFormulario('');
                }}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-marino ring-1 ring-marino/20 transition hover:bg-crema"
              >
                <ArrowLeft size={16} />
                Volver al catálogo
              </button>
              <button
                type="submit"
                disabled={guardandoInsumo || cargandoUnidades || Boolean(errorUnidades) || !unidades.length}
                className="inline-flex items-center gap-2 rounded-full bg-marino px-5 py-2 text-sm font-semibold text-crema transition hover:bg-marino/90 disabled:opacity-50"
              >
                <PackagePlus size={16} />
                {guardandoInsumo ? 'Guardando...' : 'Guardar y seleccionar'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="space-y-3 px-5 pt-4 sm:px-6">
              {mensajeExito && (
                <p className="rounded-xl bg-celeste/40 px-4 py-2.5 text-sm font-medium text-marino" role="status">
                  {mensajeExito}
                </p>
              )}
              <label className="relative block">
                <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-marino/50" />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(evento) => setBusqueda(evento.target.value)}
                  className={`${inputClass} pl-10`}
                  placeholder="Buscar por nombre o unidad..."
                  aria-label="Buscar insumos"
                  autoFocus
                />
              </label>
              {puedeCrear && (
                <button
                  type="button"
                  onClick={abrirFormulario}
                  className="inline-flex items-center gap-2 rounded-full bg-celeste px-4 py-2 text-sm font-semibold text-marino transition hover:brightness-95"
                >
                  <Plus size={16} />
                  Registrar nuevo insumo
                </button>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-auto px-5 py-4 sm:px-6">
              <div className="overflow-x-auto rounded-xl border border-marino/15">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-marino text-xs uppercase text-crema">
                    <tr>
                      <th className="w-12 px-3 py-2.5 text-center">
                        {indiceFila === null ? 'Sel.' : 'Elegir'}
                      </th>
                      <th className="px-3 py-2.5">Insumo</th>
                      <th className="px-3 py-2.5">Unidad</th>
                      <th className="px-3 py-2.5 text-right">Costo promedio</th>
                      <th className="px-3 py-2.5">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-marino/10">
                    {insumosFiltrados.map((insumo) => {
                      const id = String(insumo.id_insumo);
                      const seleccionado = seleccionados.includes(id);
                      const yaEnDetalle = idsEnDetalle.includes(id) && id !== String(insumoInicial || '');
                      return (
                        <tr
                          key={id}
                          className={`transition ${seleccionado ? 'bg-celeste/25' : 'bg-white hover:bg-crema/70'}`}
                        >
                          <td className="px-3 py-2.5 text-center">
                            <input
                              type={indiceFila === null ? 'checkbox' : 'radio'}
                              name="insumo-seleccionado"
                              checked={seleccionado}
                              disabled={yaEnDetalle}
                              onChange={() => alternarSeleccion(id)}
                              aria-label={`Seleccionar ${insumo.nombre}`}
                              className="h-4 w-4 accent-marino disabled:cursor-not-allowed disabled:opacity-40"
                            />
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-marino">{insumo.nombre}</td>
                          <td className="px-3 py-2.5 text-marino/70">
                            {insumo.unidad_medida || '—'}
                            {insumo.abreviatura ? ` (${insumo.abreviatura})` : ''}
                          </td>
                          <td className="px-3 py-2.5 text-right text-marino/75">
                            ${Number(insumo.costo_promedio || 0).toFixed(2)}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-marino/60">
                            {yaEnDetalle ? 'Ya agregado' : seleccionado ? 'Seleccionado' : 'Disponible'}
                          </td>
                        </tr>
                      );
                    })}
                    {insumosFiltrados.length === 0 && (
                      <tr>
                        <td colSpan="5" className="px-4 py-8 text-center text-sm text-marino/60">
                          No hay insumos que coincidan con la búsqueda.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-marino/60">
                {seleccionados.length} seleccionado{seleccionados.length === 1 ? '' : 's'}
                {indiceFila === null ? '. Los insumos ya presentes en el detalle no se pueden duplicar.' : '.'}
              </p>
            </div>

            <footer className="flex flex-wrap justify-end gap-2 border-t border-marino/10 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-sm font-semibold text-marino ring-1 ring-marino/20 transition hover:bg-crema"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={seleccionActual.length === 0}
                onClick={() => onConfirmar(seleccionActual)}
                className="inline-flex items-center gap-2 rounded-full bg-marino px-5 py-2 text-sm font-semibold text-crema transition hover:bg-marino/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check size={16} />
                {indiceFila === null
                  ? `Agregar ${seleccionados.length} al detalle`
                  : 'Usar insumo seleccionado'}
              </button>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}
