import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import CampoFormulario from '../ui/CampoFormulario.jsx';
import { listarInsumos } from '../../services/insumoService';
import { listarSucursales } from '../../services/catalogosService';
import { getUsuario } from '../../utils/sesion';
import {
  aprobarTraslado,
  cancelarTraslado,
  crearTraslado,
  listarTraslados,
  rechazarTraslado
} from '../../services/trasladosService';

const LINEA_VACIA = { id_insumo: '', cantidad: '1' };

function fechaHora(valor) {
  if (!valor) return '—';
  return new Date(valor).toLocaleString('es-SV', {
    timeZone: 'America/El_Salvador',
    dateStyle: 'short',
    timeStyle: 'short'
  });
}

function desempaquetar(respuesta) {
  return respuesta?.data ?? respuesta;
}

export default function PanelTraslados() {
  const usuario = getUsuario();
  const esAdmin = usuario.rol === 'Administrador';
  const sucursalUsuario = Number(usuario.id_sucursal);
  const [sucursales, setSucursales] = useState([]);
  const [insumos, setInsumos] = useState([]);
  const [traslados, setTraslados] = useState([]);
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [nota, setNota] = useState('');
  const [detalles, setDetalles] = useState([{ ...LINEA_VACIA }]);
  const [estado, setEstado] = useState('');
  const [tipo, setTipo] = useState('');
  const [sucursalFiltro, setSucursalFiltro] = useState('');
  const [motivos, setMotivos] = useState({});
  const [cargandoCatalogos, setCargandoCatalogos] = useState(true);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [procesando, setProcesando] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [actualizacion, setActualizacion] = useState(0);

  useEffect(() => {
    let vigente = true;
    Promise.all([listarSucursales(), listarInsumos()])
      .then(([listaSucursales, respuestaInsumos]) => {
        const listaInsumos = desempaquetar(respuestaInsumos);
        if (!Array.isArray(listaInsumos)) {
          throw new Error('La API devolvió un formato de insumos no válido.');
        }
        if (!vigente) return;
        setSucursales(listaSucursales);
        setInsumos(listaInsumos);
        if (!esAdmin) {
          setDestino(String(sucursalUsuario || ''));
          setOrigen(String(listaSucursales.find((sucursal) => Number(sucursal.id_sucursal) !== sucursalUsuario)?.id_sucursal || ''));
        } else if (listaSucursales.length) {
          setDestino(String(listaSucursales[0].id_sucursal));
        }
      })
      .catch((err) => vigente && setError(err.message || 'No se pudieron cargar los datos del traslado.'))
      .finally(() => vigente && setCargandoCatalogos(false));
    return () => { vigente = false; };
  }, [esAdmin, sucursalUsuario]);

  useEffect(() => {
    let vigente = true;
    async function cargar() {
      setCargando(true);
      setError('');
      try {
        const filtros = { estado };
        if (tipo && (!esAdmin || sucursalFiltro)) filtros.tipo = tipo;
        if (esAdmin && sucursalFiltro) filtros.id_sucursal = sucursalFiltro;
        const datos = await listarTraslados(filtros);
        if (vigente) setTraslados(datos);
      } catch (err) {
        if (vigente) setError(err.message || 'No se pudieron cargar los traslados.');
      } finally {
        if (vigente) setCargando(false);
      }
    }
    cargar();
    return () => { vigente = false; };
  }, [estado, tipo, sucursalFiltro, esAdmin, actualizacion]);

  function cambiarDetalle(indice, campo, valor) {
    setDetalles((anteriores) => anteriores.map((linea, actual) => (
      actual === indice ? { ...linea, [campo]: valor } : linea
    )));
  }

  async function enviarSolicitud(evento) {
    evento.preventDefault();
    setError('');
    setMensaje('');
    if (!origen || (esAdmin && !destino)) {
      setError('Selecciona las sucursales de origen y destino.');
      return;
    }
    if (Number(origen) === Number(destino || sucursalUsuario)) {
      setError('La sucursal de origen y destino deben ser diferentes.');
      return;
    }
    if (detalles.some((linea) => !linea.id_insumo || !Number.isFinite(Number(linea.cantidad)) || Number(linea.cantidad) <= 0)) {
      setError('Selecciona un insumo y una cantidad mayor a cero en cada línea.');
      return;
    }
    const ids = detalles.map((linea) => Number(linea.id_insumo));
    if (new Set(ids).size !== ids.length) {
      setError('No repitas insumos en el mismo pedido.');
      return;
    }

    setGuardando(true);
    try {
      await crearTraslado({
        id_sucursal_origen: Number(origen),
        ...(esAdmin ? { id_sucursal_destino: Number(destino) } : {}),
        nota: nota.trim(),
        detalles: detalles.map((linea) => ({
          id_insumo: Number(linea.id_insumo),
          cantidad: Number(linea.cantidad)
        }))
      });
      setDetalles([{ ...LINEA_VACIA }]);
      setNota('');
      setMensaje('Solicitud de traslado enviada. Quedó pendiente de respuesta.');
      setActualizacion((valor) => valor + 1);
    } catch (err) {
      setError(err.message || 'No se pudo enviar la solicitud.');
    } finally {
      setGuardando(false);
    }
  }

  async function ejecutarAccion(accion, traslado) {
    if (accion === 'aprobar' && !window.confirm('Al aprobar, el stock se descontará de la sucursal de origen y se sumará a la de destino. ¿Continuar?')) return;
    if (accion === 'cancelar' && !window.confirm('¿Cancelar esta solicitud pendiente?')) return;

    setError('');
    setMensaje('');
    setProcesando(`${accion}-${traslado.id_traslado}`);
    try {
      if (accion === 'aprobar') await aprobarTraslado(traslado.id_traslado);
      if (accion === 'rechazar') await rechazarTraslado(traslado.id_traslado, motivos[traslado.id_traslado] || '');
      if (accion === 'cancelar') await cancelarTraslado(traslado.id_traslado);
      setMensaje(accion === 'aprobar'
        ? 'Traslado aprobado y existencias actualizadas.'
        : accion === 'rechazar'
          ? 'Solicitud rechazada.'
          : 'Solicitud cancelada.');
      setActualizacion((valor) => valor + 1);
    } catch (err) {
      const mensajeError = err.message || 'No se pudo actualizar la solicitud.';
      setError(mensajeError.toLocaleLowerCase('es').includes('stock insuficiente')
        ? `No se puede aprobar el traslado. ${mensajeError}`
        : mensajeError);
    } finally {
      setProcesando('');
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-bold">Traslados entre sucursales</h2>
        <p className="mt-1 text-sm text-oliva">Solicita insumos a otra sucursal. El stock cambia únicamente cuando la sucursal de origen aprueba el pedido.</p>
      </div>

      {mensaje && <p role="status" className="mensaje-exito">{mensaje}</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={enviarSolicitud} className="space-y-4 rounded-xl border border-oliva/30 p-4">
        <h3 className="font-bold">Nueva solicitud</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <CampoFormulario id="sucursalOrigenTraslado" etiqueta="Sucursal que envía el stock" obligatorio>
            <select className="campo" id="sucursalOrigenTraslado" required value={origen} onChange={(evento) => setOrigen(evento.target.value)} disabled={cargandoCatalogos}>
              <option value="">Seleccionar sucursal</option>
              {sucursales.filter((sucursal) => Number(sucursal.id_sucursal) !== Number(esAdmin ? destino : sucursalUsuario)).map((sucursal) => (
                <option key={sucursal.id_sucursal} value={sucursal.id_sucursal}>{sucursal.nombre}</option>
              ))}
            </select>
          </CampoFormulario>
          {esAdmin ? (
            <CampoFormulario id="sucursalDestinoTraslado" etiqueta="Sucursal que recibe el stock" obligatorio>
              <select className="campo" id="sucursalDestinoTraslado" required value={destino} onChange={(evento) => setDestino(evento.target.value)} disabled={cargandoCatalogos}>
                <option value="">Seleccionar sucursal</option>
                {sucursales.filter((sucursal) => Number(sucursal.id_sucursal) !== Number(origen)).map((sucursal) => (
                  <option key={sucursal.id_sucursal} value={sucursal.id_sucursal}>{sucursal.nombre}</option>
                ))}
              </select>
            </CampoFormulario>
          ) : (
            <div className="rounded-xl bg-oliva/10 p-3 text-sm">
              <span className="block text-xs text-oliva">Sucursal que solicita</span>
              <strong>{sucursales.find((sucursal) => Number(sucursal.id_sucursal) === sucursalUsuario)?.nombre || 'Sucursal de tu usuario'}</strong>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold">Insumos solicitados</h4>
            <button type="button" className="btn-claro inline-flex items-center gap-1" onClick={() => setDetalles((anteriores) => [...anteriores, { ...LINEA_VACIA }])} disabled={detalles.length >= 100}>
              <Plus size={15} /> Agregar línea
            </button>
          </div>
          {detalles.map((linea, indice) => (
            <div key={indice} className="grid gap-2 sm:grid-cols-[1fr_180px_auto]">
              <select className="campo" aria-label={`Insumo ${indice + 1}`} required value={linea.id_insumo} onChange={(evento) => cambiarDetalle(indice, 'id_insumo', evento.target.value)}>
                <option value="">Seleccionar insumo</option>
                {insumos.map((insumo) => (
                  <option key={insumo.id_insumo} value={insumo.id_insumo}>{insumo.nombre} · {insumo.abreviatura || 'unidad'}</option>
                ))}
              </select>
              <input className="campo" type="number" min="0.001" step="0.001" required aria-label={`Cantidad ${indice + 1}`} value={linea.cantidad} onChange={(evento) => cambiarDetalle(indice, 'cantidad', evento.target.value)} />
              <button type="button" className="btn-claro inline-flex items-center justify-center" aria-label="Quitar línea" onClick={() => setDetalles((anteriores) => anteriores.filter((_, actual) => actual !== indice))} disabled={detalles.length === 1}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        <label className="block text-sm font-medium">
          Nota (opcional)
          <textarea className="campo mt-1" rows="2" maxLength="250" value={nota} onChange={(evento) => setNota(evento.target.value)} />
        </label>
        <div className="flex justify-end">
          <button type="submit" className="btn-oscuro" disabled={guardando || cargandoCatalogos}>
            {guardando ? 'Enviando…' : 'Enviar solicitud'}
          </button>
        </div>
      </form>

      <div className="space-y-3 rounded-xl border border-oliva/30 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 className="text-lg font-bold">Solicitudes de traslado</h3>
          <button type="button" className="btn-claro inline-flex items-center gap-2" onClick={() => setActualizacion((valor) => valor + 1)} disabled={cargando}>
            <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} /> Actualizar
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <CampoFormulario id="estadoTraslado" etiqueta="Estado">
            <select id="estadoTraslado" className="campo" value={estado} onChange={(evento) => setEstado(evento.target.value)}>
              <option value="">Todos</option>
              <option value="PENDIENTE">Pendientes</option>
              <option value="APROBADO">Aprobados</option>
              <option value="RECHAZADO">Rechazados</option>
              <option value="CANCELADO">Cancelados</option>
            </select>
          </CampoFormulario>
          {esAdmin && (
            <CampoFormulario id="sucursalFiltroTraslado" etiqueta="Sucursal">
              <select id="sucursalFiltroTraslado" className="campo" value={sucursalFiltro} onChange={(evento) => { setSucursalFiltro(evento.target.value); setTipo(''); }}>
                <option value="">Todas las sucursales</option>
                {sucursales.map((sucursal) => <option key={sucursal.id_sucursal} value={sucursal.id_sucursal}>{sucursal.nombre}</option>)}
              </select>
            </CampoFormulario>
          )}
          <CampoFormulario id="tipoTraslado" etiqueta="Dirección">
            <select id="tipoTraslado" className="campo" value={tipo} onChange={(evento) => setTipo(evento.target.value)} disabled={esAdmin && !sucursalFiltro}>
              <option value="">Todas las solicitudes</option>
              <option value="solicitados">Solicitadas por esta sucursal</option>
              <option value="por_atender">Por atender en esta sucursal</option>
            </select>
          </CampoFormulario>
        </div>
        {esAdmin && !sucursalFiltro && <p className="text-xs text-oliva">El filtro de dirección se habilita al seleccionar una sucursal.</p>}

        {cargando ? (
          <p className="py-8 text-center text-sm text-oliva">Cargando solicitudes…</p>
        ) : traslados.length === 0 ? (
          <p className="py-8 text-center text-sm text-oliva">No hay solicitudes para los filtros seleccionados.</p>
        ) : (
          <div className="space-y-3">
            {traslados.map((traslado) => {
              const detalle = Array.isArray(traslado.detalle) ? traslado.detalle : [];
              const pendiente = traslado.estado === 'PENDIENTE';
              const puedeResponder = esAdmin || sucursalUsuario === Number(traslado.id_sucursal_origen);
              const puedeCancelar = esAdmin || sucursalUsuario === Number(traslado.id_sucursal_destino);
              const stockInsuficiente = detalle.filter((item) => {
                const disponible = Number(item.existencia_origen);
                const solicitado = Number(item.cantidad);
                return !Number.isFinite(disponible) || disponible < solicitado;
              });
              const idAvisoStock = `aviso-stock-traslado-${traslado.id_traslado}`;
              return (
                <article key={traslado.id_traslado} className="space-y-3 rounded-xl border border-oliva/30 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="font-bold">Solicitud #{traslado.id_traslado}</h4>
                      <p className="text-sm text-oliva">{traslado.sucursal_destino} solicita a {traslado.sucursal_origen}</p>
                      <p className="text-xs text-oliva">{fechaHora(traslado.fecha_solicitud)} · Solicitó {traslado.usuario_solicita || '—'}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pendiente ? 'bg-amber-100 text-amber-800' : 'bg-celeste/50 text-marino'}`}>
                      {traslado.estado}
                    </span>
                  </div>
                  {traslado.nota && <p className="text-sm">{traslado.nota}</p>}
                  {traslado.motivo_respuesta && <p className="text-sm text-oliva">Respuesta: {traslado.motivo_respuesta}</p>}
                  {pendiente && stockInsuficiente.length > 0 && (
                    <p
                      id={idAvisoStock}
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
                    >
                      No se puede aprobar este traslado porque el stock es insuficiente
                      {stockInsuficiente.length === 1
                        ? ` para ${stockInsuficiente[0].insumo}`
                        : ` para ${stockInsuficiente.map((item) => item.insumo).join(', ')}`}
                      . Revisa las existencias antes de continuar.
                    </p>
                  )}
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead className="bg-oliva/10 text-xs uppercase text-oliva">
                        <tr><th className="px-3 py-2">Insumo</th><th className="px-3 py-2">Cantidad</th><th className="px-3 py-2">Disponible en origen</th></tr>
                      </thead>
                      <tbody>
                        {detalle.map((item) => {
                          const disponible = Number(item.existencia_origen);
                          const insuficiente = !Number.isFinite(disponible) || disponible < Number(item.cantidad);
                          return (
                            <tr key={item.id_insumo} className="border-t border-oliva/20">
                              <td className="px-3 py-2">{item.insumo}</td>
                              <td className="px-3 py-2">{Number(item.cantidad).toLocaleString('es-SV')} {item.abreviatura}</td>
                              <td className={`px-3 py-2 ${insuficiente ? 'font-semibold text-red-700' : ''}`}>
                                {Number.isFinite(disponible) ? disponible.toLocaleString('es-SV') : 'No disponible'} {item.abreviatura}
                                {insuficiente && ' · Insuficiente'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {pendiente && (
                    <div className="flex flex-wrap items-end gap-2 border-t border-oliva/20 pt-3">
                      {puedeResponder && (
                        <>
                          <label className="min-w-[200px] flex-1 text-xs font-medium">
                            Motivo de rechazo (opcional)
                            <input className="campo mt-1" maxLength="250" value={motivos[traslado.id_traslado] || ''} onChange={(evento) => setMotivos((anteriores) => ({ ...anteriores, [traslado.id_traslado]: evento.target.value }))} />
                          </label>
                          <button
                            type="button"
                            className="btn-claro"
                            onClick={() => ejecutarAccion('aprobar', traslado)}
                            disabled={Boolean(procesando) || stockInsuficiente.length > 0}
                            aria-describedby={stockInsuficiente.length > 0 ? idAvisoStock : undefined}
                            title={stockInsuficiente.length > 0 ? 'No se puede aprobar con stock insuficiente.' : undefined}
                          >
                            Aprobar y mover stock
                          </button>
                          <button type="button" className="btn-claro text-red-700" onClick={() => ejecutarAccion('rechazar', traslado)} disabled={Boolean(procesando)}>
                            Rechazar
                          </button>
                        </>
                      )}
                      {puedeCancelar && (
                        <button type="button" className="btn-claro" onClick={() => ejecutarAccion('cancelar', traslado)} disabled={Boolean(procesando)}>
                          Cancelar solicitud
                        </button>
                      )}
                    </div>
                  )}
                  {traslado.usuario_responde && <p className="text-xs text-oliva">Respondió {traslado.usuario_responde} · {fechaHora(traslado.fecha_respuesta)}</p>}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}