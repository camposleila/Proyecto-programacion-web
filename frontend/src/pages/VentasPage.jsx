import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Eye, RefreshCw, XCircle } from 'lucide-react';
import { listarVentas, anularVenta } from '../services/ventasService';
import { listarSucursales } from '../services/catalogosService';
import { getUsuario } from '../utils/sesion';
import Tabla from '../components/ui/Tabla.jsx';

const ZONA_HORARIA = 'America/El_Salvador';
const MONEDA = new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' });
const TIPOS_GRAFICO = [
  { tipo: 'FACTURA', color: '#1B3455', etiqueta: 'Factura' },
  { tipo: 'CCF', color: '#E8A6A1', etiqueta: 'Crédito fiscal' }
];

function fechaLocal(valor) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(fecha);
}

function BarraVentas({ ventas }) {
  const dias = useMemo(() => {
    const hoy = new Date();
    const rango = Array.from({ length: 7 }, (_, indice) => {
      const fecha = new Date(hoy.getTime() - (6 - indice) * 86400000);
      return {
        fecha: fechaLocal(fecha),
        etiqueta: fecha.toLocaleDateString('es-SV', {
          timeZone: ZONA_HORARIA,
          weekday: 'short',
          day: 'numeric'
        }),
        total: 0
      };
    });
    ventas.forEach((venta) => {
      const dia = rango.find((item) => item.fecha === fechaLocal(venta.fecha));
      if (dia && venta.estado === 'EMITIDA') dia.total += Number(venta.total || 0);
    });
    return rango;
  }, [ventas]);
  const maximo = Math.max(...dias.map((dia) => dia.total), 1);

  return (
    <section className="rounded-2xl border border-oliva/30 bg-crema p-5">
      <div className="mb-4 flex items-center gap-2">
        <BarChart3 size={20} />
        <h2 className="font-bold">Ventas emitidas · últimos 7 días</h2>
      </div>
      <div className="grid grid-cols-7 items-end gap-2">
        {dias.map((dia) => (
          <div key={dia.fecha} className="flex min-w-0 flex-col items-center gap-2">
            <span className="text-center text-[11px] text-oliva">{MONEDA.format(dia.total)}</span>
            <div className="flex h-32 w-full items-end rounded-t-lg bg-oliva/10">
              <div
                className="w-full rounded-t-lg bg-marino transition-all"
                style={{ height: `${dia.total ? Math.max((dia.total / maximo) * 100, 4) : 0}%` }}
                title={`${dia.etiqueta}: ${MONEDA.format(dia.total)}`}
              />
            </div>
            <span className="truncate text-xs capitalize text-oliva">{dia.etiqueta}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function GraficoDocumentos({ ventas }) {
  const cantidades = TIPOS_GRAFICO.map(({ tipo }) =>
    ventas.filter((venta) => venta.tipo_documento === tipo && venta.estado === 'EMITIDA')
      .reduce((total, venta) => total + Number(venta.total || 0), 0)
  );
  const suma = cantidades.reduce((total, valor) => total + valor, 0);
  let avance = 0;
  const segmentos = TIPOS_GRAFICO.map((item, indice) => {
    const porcentaje = suma ? (cantidades[indice] / suma) * 100 : 0;
    const inicio = avance;
    avance += porcentaje;
    return `${item.color} ${inicio}% ${avance}%`;
  });

  return (
    <section className="rounded-2xl border border-oliva/30 bg-crema p-5">
      <h2 className="font-bold">Distribución por documento</h2>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-6">
        <div
          role="img"
          aria-label="Gráfico circular con la distribución de ventas por tipo de documento"
          className="h-36 w-36 rounded-full"
          style={{ background: suma ? `conic-gradient(${segmentos.join(', ')})` : '#e5e7eb' }}
        />
        <div className="space-y-3">
          {TIPOS_GRAFICO.map((item, indice) => (
            <div key={item.tipo} className="flex items-center gap-2 text-sm">
              <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: item.color }} />
              <span>{item.etiqueta}</span>
              <strong className="ml-auto">{MONEDA.format(cantidades[indice])}</strong>
            </div>
          ))}
          {!suma && <p className="text-sm text-oliva">Sin ventas emitidas en este período.</p>}
        </div>
      </div>
    </section>
  );
}

export default function VentasPage() {
  const usuario = getUsuario();
  const rol = String(usuario.rol).toLowerCase();
  const esCajero = rol === 'cajero';
  const puedeAnular = ['administrador', 'gerente'].includes(rol);
  const puedeFiltrarSucursal = rol === 'administrador';
  const [ventas, setVentas] = useState([]);
  const [sucursales, setSucursales] = useState([]);
  const [filtros, setFiltros] = useState({
    estado: '',
    tipo_documento: '',
    id_sucursal: '',
    id_turno: '',
    fecha_desde: '',
    fecha_hasta: ''
  });
  const [cargando, setCargando] = useState(true);
  const [accion, setAccion] = useState(false);
  const [error, setError] = useState('');
  const [actualizacion, setActualizacion] = useState(0);

  useEffect(() => {
    let vigente = true;
    async function cargar() {
      setCargando(true);
      setError('');
      try {
        const parametros = {
          estado: filtros.estado,
          tipo_documento: filtros.tipo_documento,
          id_sucursal: puedeFiltrarSucursal ? filtros.id_sucursal : '',
          id_turno: filtros.id_turno,
          fecha_desde: filtros.fecha_desde ? `${filtros.fecha_desde}T00:00:00-06:00` : '',
          fecha_hasta: filtros.fecha_hasta ? `${filtros.fecha_hasta}T23:59:59-06:00` : ''
        };
        const resultado = await listarVentas(parametros);
        if (vigente) setVentas(resultado);
      } catch (e) {
        if (vigente) setError(e.message || 'No se pudo cargar el historial de ventas.');
      } finally {
        if (vigente) setCargando(false);
      }
    }
    cargar();
    return () => { vigente = false; };
  }, [puedeFiltrarSucursal, filtros, actualizacion]);

  useEffect(() => {
    if (!puedeFiltrarSucursal) return;
    listarSucursales()
      .then(setSucursales)
      .catch((e) => setError(`No se pudieron cargar las sucursales: ${e.message}`));
  }, [puedeFiltrarSucursal]);

  const indicadores = useMemo(() => {
    const emitidas = ventas.filter((venta) => venta.estado === 'EMITIDA');
    return {
      total: emitidas.reduce((suma, venta) => suma + Number(venta.total || 0), 0),
      emitidas: emitidas.length,
      anuladas: ventas.filter((venta) => venta.estado === 'ANULADA').length,
      promedio: emitidas.length
        ? emitidas.reduce((suma, venta) => suma + Number(venta.total || 0), 0) / emitidas.length
        : 0
    };
  }, [ventas]);

  const refrescar = () => setActualizacion((actual) => actual + 1);

  async function anular(venta) {
    const documento = `${venta.tipo_documento} ${venta.serie || ''}-${venta.numero_documento}`;
    if (!window.confirm(`¿Anular la venta ${documento}? El inventario de la receta será devuelto.`)) return;
    setAccion(true);
    setError('');
    try {
      await anularVenta(venta.id_venta);
      refrescar();
    } catch (e) {
      setError(e.message || 'No se pudo anular la venta.');
    } finally {
      setAccion(false);
    }
  }

  const columnas = [
    {
      campo: 'documento',
      titulo: 'Documento',
      render: (venta) => `${venta.tipo_documento} ${venta.serie || ''}-${venta.numero_documento}`
    },
    { campo: 'cliente_nombre', titulo: 'Cliente', render: (venta) => venta.cliente_nombre || 'Consumidor final' },
    { campo: 'nombre_usuario', titulo: 'Registrada por', render: (venta) => venta.nombre_usuario || '—' },
    { campo: 'sucursal_nombre', titulo: 'Sucursal' },
    {
      campo: 'fecha',
      titulo: 'Fecha',
      render: (venta) => new Date(venta.fecha).toLocaleString('es-SV', {
        timeZone: ZONA_HORARIA,
        dateStyle: 'short',
        timeStyle: 'short'
      })
    },
    {
      campo: 'estado',
      titulo: 'Estado',
      render: (venta) => (
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
          venta.estado === 'EMITIDA' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'
        }`}>{venta.estado}</span>
      )
    },
    { campo: 'total', titulo: 'Total', render: (venta) => MONEDA.format(Number(venta.total || 0)) },
    {
      campo: 'acciones',
      titulo: 'Acciones',
      render: (venta) => (
        <div className="flex items-center gap-2">
          <Link
            to={`/documento/${venta.id_venta}`}
            aria-label={`Ver documento ${venta.numero_documento}`}
            title="Ver documento"
            className="rounded-lg p-2 hover:bg-marino/10"
          ><Eye size={17} /></Link>
          {puedeAnular && venta.estado === 'EMITIDA' && (
            <button
              type="button"
              onClick={() => anular(venta)}
              disabled={accion}
              title="Anular venta"
              aria-label={`Anular venta ${venta.numero_documento}`}
              className="rounded-lg p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
            ><XCircle size={17} /></button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Historial de ventas</h1>
          <div className="mt-2 text-sm text-gray-500">
            {esCajero
              ? 'El historial muestra tus ventas. El acceso se determina automáticamente según tu usuario.'
              : rol === 'gerente'
                ? 'El historial se limita automáticamente a las ventas de tu sucursal.'
                : 'Consulta las ventas de todas las sucursales o filtra por una sucursal específica.'}
          </div>
        </div>
        <button type="button" className="btn-claro flex items-center gap-2" onClick={refrescar} disabled={cargando || accion}>
          <RefreshCw size={16} className={cargando ? 'animate-spin' : ''} /> Actualizar
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Ventas emitidas', indicadores.emitidas],
          ['Ingresos emitidos', MONEDA.format(indicadores.total)],
          ['Ticket promedio', MONEDA.format(indicadores.promedio)],
          ['Ventas anuladas', indicadores.anuladas]
        ].map(([titulo, valor]) => (
          <div key={titulo} className="rounded-xl border border-oliva/30 p-4">
            <p className="text-sm text-oliva">{titulo}</p>
            <p className="mt-2 text-2xl font-bold">{cargando ? '—' : valor}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <BarraVentas ventas={ventas} />
        <GraficoDocumentos ventas={ventas} />
      </div>

      <section className="space-y-4 rounded-2xl border border-oliva/30 p-5">
        <h2 className="text-lg font-bold">Filtros</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          {puedeFiltrarSucursal && (
            <label className="text-sm font-medium">
              Sucursal
              <select className="campo mt-1" value={filtros.id_sucursal} onChange={(e) => setFiltros({ ...filtros, id_sucursal: e.target.value })}>
                <option value="">Todas</option>
                {sucursales.map((sucursal) => <option key={sucursal.id_sucursal} value={sucursal.id_sucursal}>{sucursal.nombre}</option>)}
              </select>
            </label>
          )}
          <label className="text-sm font-medium">
            Tipo de documento
            <select className="campo mt-1" value={filtros.tipo_documento} onChange={(e) => setFiltros({ ...filtros, tipo_documento: e.target.value })}>
              <option value="">Todos</option>
              <option value="FACTURA">Factura consumidor final</option>
              <option value="CCF">Crédito fiscal</option>
            </select>
          </label>
          <label className="text-sm font-medium">
            Estado
            <select className="campo mt-1" value={filtros.estado} onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}>
              <option value="">Todos</option>
              <option value="EMITIDA">Emitida</option>
              <option value="ANULADA">Anulada</option>
            </select>
          </label>
          <label className="text-sm font-medium">
            Turno de caja
            <input
              className="campo mt-1"
              type="number"
              min="1"
              step="1"
              value={filtros.id_turno}
              onChange={(e) => setFiltros({ ...filtros, id_turno: e.target.value })}
              placeholder="Todos"
            />
          </label>
          <label className="text-sm font-medium">
            Desde
            <input className="campo mt-1" type="date" value={filtros.fecha_desde} onChange={(e) => setFiltros({ ...filtros, fecha_desde: e.target.value })} />
          </label>
          <label className="text-sm font-medium">
            Hasta
            <input className="campo mt-1" type="date" value={filtros.fecha_hasta} onChange={(e) => setFiltros({ ...filtros, fecha_hasta: e.target.value })} />
          </label>
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Transacciones</h2>
        {cargando
          ? <p role="status" className="py-8 text-center text-oliva">Cargando ventas…</p>
          : <Tabla
            columnas={columnas}
            datos={ventas}
            clave="id_venta"
            mensajeVacio="No hay ventas que coincidan con los filtros."
          />}
      </section>
    </div>
  );
}
