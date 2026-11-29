import { useEffect, useMemo, useState } from 'react';
import { KeyRound, Pencil, Plus, RefreshCw, Save } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Tabla from '../components/ui/Tabla.jsx';
import { listarSucursales } from '../services/catalogosService';
import {
  actualizarParametroLegal,
  actualizarUsuario,
  crearUsuario,
  guardarEmpleado,
  listarEmpleados,
  listarParametrosLegales,
  listarRoles,
  listarTramosRenta,
  listarUsuarios
} from '../services/personalService';
import {
  aprobarPlanilla,
  eliminarBorradorPlanilla,
  generarPlanilla,
  listarPlanillas,
  obtenerPlanilla,
  pagarPlanilla
} from '../services/planillasService';
import { getUsuario } from '../utils/sesion';

const MONEDA = new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' });
const CARGOS = ['Administrador', 'Gerente', 'Barista', 'Cocinero'];
const PESTANAS = [
  { id: 'empleados', etiqueta: 'Empleados' },
  { id: 'planillas', etiqueta: 'Planillas' },
  { id: 'parametros', etiqueta: 'Parámetros legales' },
  { id: 'usuarios', etiqueta: 'Usuarios y roles', administradores: true }
];

const EMPLEADO_VACIO = {
  id_sucursal: '',
  nombres: '',
  apellidos: '',
  dui: '',
  nit: '',
  numero_isss: '',
  numero_afp: '',
  cargo: '',
  salario_mensual: '',
  fecha_ingreso: '',
  activo: true
};

function formatearDui(valor) {
  const digitos = String(valor || '').replace(/\D/g, '').slice(0, 9);
  return digitos.length > 8 ? `${digitos.slice(0, 8)}-${digitos.slice(8)}` : digitos;
}

function formatearNit(valor) {
  const digitos = String(valor || '').replace(/\D/g, '').slice(0, 14);
  const grupos = [4, 6, 3, 1];
  let restante = digitos;
  const partes = [];
  for (const largo of grupos) {
    if (!restante) break;
    partes.push(restante.slice(0, largo));
    restante = restante.slice(largo);
  }
  return partes.join('-');
}

function fechaCorta(valor) {
  if (!valor) return '—';
  return new Date(`${String(valor).slice(0, 10)}T12:00:00`).toLocaleDateString('es-SV');
}

function fechaHoraPago(valor) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat('es-SV', {
    timeZone: 'America/El_Salvador',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(fecha);
}

function formatoNombre(empleado) {
  return `${empleado.nombres || ''} ${empleado.apellidos || ''}`.trim();
}

export default function PersonalPage() {
  const usuarioActual = getUsuario();
  const esAdministrador = String(usuarioActual.rol).toLowerCase() === 'administrador';
  const [pestana, setPestana] = useState('empleados');
  const [empleados, setEmpleados] = useState([]);
  const [sucursales, setSucursales] = useState([]);
  const [busquedaEmpleado, setBusquedaEmpleado] = useState('');
  const [mostrarInactivos, setMostrarInactivos] = useState(false);
  const [empleadoModal, setEmpleadoModal] = useState(false);
  const [empleadoEditando, setEmpleadoEditando] = useState(null);
  const [formEmpleado, setFormEmpleado] = useState(EMPLEADO_VACIO);
  const [planillas, setPlanillas] = useState([]);
  const [anio, setAnio] = useState(String(new Date().getFullYear()));
  const [mes, setMes] = useState(String(new Date().getMonth() + 1));
  const [quincena, setQuincena] = useState(new Date().getDate() <= 15 ? 1 : 2);
  const [planillaDetalle, setPlanillaDetalle] = useState(null);
  const [parametros, setParametros] = useState([]);
  const [tramos, setTramos] = useState([]);
  const [valoresParametro, setValoresParametro] = useState({});
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [usuarioModal, setUsuarioModal] = useState(false);
  const [nuevoUsuario, setNuevoUsuario] = useState({ id_empleado: '', id_rol: '', nombre_usuario: '', password: '' });
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [accionPlanilla, setAccionPlanilla] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const empleadosVisibles = useMemo(() => {
    const texto = busquedaEmpleado.trim().toLocaleLowerCase('es');
    return empleados.filter((empleado) => {
      const coincideEstado = mostrarInactivos || empleado.activo;
      const coincideTexto = !texto || [
        empleado.nombres, empleado.apellidos, empleado.dui, empleado.cargo, empleado.sucursal
      ].some((valor) => String(valor || '').toLocaleLowerCase('es').includes(texto));
      return coincideEstado && coincideTexto;
    });
  }, [empleados, busquedaEmpleado, mostrarInactivos]);

  const empleadosSinUsuario = useMemo(() => {
    const asignados = new Set(usuarios.map((item) => Number(item.id_empleado)));
    return empleados.filter((empleado) => empleado.activo && !asignados.has(Number(empleado.id_empleado)));
  }, [empleados, usuarios]);

  async function cargarEmpleados() {
    const [lista, sucursalesLista] = await Promise.all([
      listarEmpleados(),
      listarSucursales()
    ]);
    setEmpleados(lista);
    setSucursales(sucursalesLista);
  }

  async function cargarPlanillas() {
    setPlanillas(await listarPlanillas({ anio, mes }));
  }

  async function cargarParametros() {
    const [lista, listaTramos] = await Promise.all([listarParametrosLegales(), listarTramosRenta()]);
    setParametros(lista);
    setTramos(listaTramos);
    setValoresParametro(Object.fromEntries(lista.map((parametro) => [
      parametro.clave,
      {
        valor: String(parametro.valor),
        vigente_desde: String(parametro.vigente_desde || '').slice(0, 10)
      }
    ])));
  }

  async function cargarUsuarios() {
    const [lista, listaRoles] = await Promise.all([listarUsuarios(), listarRoles()]);
    setUsuarios(lista);
    setRoles(listaRoles);
  }

  useEffect(() => {
    if (pestana !== 'empleados') return;
    let vigente = true;
    setCargando(true);
    setError('');
    Promise.all([listarEmpleados(), listarSucursales()])
      .then(([lista, listaSucursales]) => {
        if (vigente) {
          setEmpleados(lista);
          setSucursales(listaSucursales);
        }
      })
      .catch((e) => vigente && setError(e.message || 'No se pudieron cargar los empleados.'))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [pestana]);

  useEffect(() => {
    if (pestana !== 'planillas') return;
    let vigente = true;
    setCargando(true);
    setError('');
    listarPlanillas({ anio, mes })
      .then((lista) => vigente && setPlanillas(lista))
      .catch((e) => vigente && setError(e.message || 'No se pudieron cargar las planillas.'))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [pestana, anio, mes]);

  useEffect(() => {
    if (pestana !== 'parametros') return;
    let vigente = true;
    setCargando(true);
    setError('');
    Promise.all([listarParametrosLegales(), listarTramosRenta()])
      .then(([lista, listaTramos]) => {
        if (!vigente) return;
        setParametros(lista);
        setTramos(listaTramos);
        setValoresParametro(Object.fromEntries(lista.map((parametro) => [
          parametro.clave,
          {
            valor: String(parametro.valor),
            vigente_desde: String(parametro.vigente_desde || '').slice(0, 10)
          }
        ])));
      })
      .catch((e) => vigente && setError(e.message || 'No se pudieron cargar los parámetros legales.'))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [pestana]);

  useEffect(() => {
    if (pestana !== 'usuarios') return;
    let vigente = true;
    setCargando(true);
    setError('');
    Promise.all([listarUsuarios(), listarRoles(), listarEmpleados()])
      .then(([listaUsuarios, listaRoles, listaEmpleados]) => {
        if (!vigente) return;
        setUsuarios(listaUsuarios);
        setRoles(listaRoles);
        setEmpleados(listaEmpleados);
      })
      .catch((e) => vigente && setError(e.message || 'No se pudieron cargar usuarios y roles.'))
      .finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [pestana]);

  const recargarPestana = async () => {
    setCargando(true);
    setError('');
    try {
      if (pestana === 'empleados') await cargarEmpleados();
      if (pestana === 'planillas') await cargarPlanillas();
      if (pestana === 'parametros') await cargarParametros();
      if (pestana === 'usuarios') await cargarUsuarios();
    } catch (e) {
      setError(e.message || 'No se pudo actualizar la información.');
    } finally {
      setCargando(false);
    }
  };

  function abrirEmpleado(empleado = null) {
    setEmpleadoEditando(empleado);
    setFormEmpleado(empleado ? {
      id_sucursal: String(empleado.id_sucursal),
      nombres: empleado.nombres || '',
      apellidos: empleado.apellidos || '',
      dui: formatearDui(empleado.dui),
      nit: formatearNit(empleado.nit),
      numero_isss: empleado.numero_isss || '',
      numero_afp: empleado.numero_afp || '',
      cargo: empleado.cargo || '',
      salario_mensual: String(empleado.salario_mensual ?? ''),
      fecha_ingreso: String(empleado.fecha_ingreso || '').slice(0, 10),
      activo: empleado.activo !== false
    } : { ...EMPLEADO_VACIO, id_sucursal: String(sucursales[0]?.id_sucursal || '') });
    setEmpleadoModal(true);
    setError('');
  }

  async function guardarEmpleadoFormulario(evento) {
    evento.preventDefault();
    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      if (!/^\d{8}-\d$/.test(formEmpleado.dui)) {
        setError('El DUI debe tener 8 dígitos, guion y 1 dígito.');
        return;
      }
      if (!/^\d{4}-\d{6}-\d{3}-\d$/.test(formEmpleado.nit)) {
        setError('El NIT debe tener 14 dígitos en formato 0000-000000-000-0.');
        return;
      }
      const payload = {
        ...formEmpleado,
        id_sucursal: Number(formEmpleado.id_sucursal),
        salario_mensual: Number(formEmpleado.salario_mensual)
      };
      await guardarEmpleado(payload, empleadoEditando?.id_empleado);
      setEmpleadoModal(false);
      await cargarEmpleados();
      setMensaje(empleadoEditando ? 'Empleado actualizado.' : 'Empleado creado.');
    } catch (e) {
      setError(e.message || 'No se pudo guardar el empleado.');
    } finally {
      setGuardando(false);
    }
  }

  async function crearPlanilla(evento) {
    evento.preventDefault();
    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      const detalle = await generarPlanilla({
        anio: Number(anio),
        mes: Number(mes),
        quincena: Number(quincena)
      });
      setPlanillaDetalle(detalle);
      await cargarPlanillas();
      setMensaje('Planilla generada automáticamente con los parámetros legales vigentes.');
    } catch (e) {
      setError(e.message || 'No se pudo generar la planilla.');
    } finally {
      setGuardando(false);
    }
  }

  async function verPlanilla(id) {
    setGuardando(true);
    setError('');
    try {
      setPlanillaDetalle(await obtenerPlanilla(id));
    } catch (e) {
      setError(e.message || 'No se pudo cargar el detalle de la planilla.');
    } finally {
      setGuardando(false);
    }
  }

  async function ejecutarAccionPlanilla(accion) {
    const planilla = planillaDetalle?.planilla;
    if (!planilla || accionPlanilla) return;

    const confirmaciones = {
      aprobar: 'Una vez aprobada, la planilla ya no se puede eliminar ni regenerar.',
      pagar: 'Se marcará como pagada con la fecha de hoy y tu usuario. No se puede deshacer.',
      eliminar: 'Se eliminará este borrador para que puedas generar la planilla nuevamente.'
    };
    if (!window.confirm(`${confirmaciones[accion]} ¿Continuar?`)) return;

    setAccionPlanilla(accion);
    setError('');
    setMensaje('');
    try {
      if (accion === 'eliminar') {
        await eliminarBorradorPlanilla(planilla.id_planilla);
        setPlanillaDetalle(null);
        setPlanillas((actuales) => actuales.filter(
          (item) => Number(item.id_planilla) !== Number(planilla.id_planilla)
        ));
        setMensaje('Borrador eliminado. Puedes generar nuevamente la planilla.');
        return;
      }

      const actualizada = accion === 'aprobar'
        ? await aprobarPlanilla(planilla.id_planilla)
        : await pagarPlanilla(planilla.id_planilla);
      if (!actualizada?.planilla || !Array.isArray(actualizada.detalle)) {
        throw new Error('La API devolvió un formato de planilla actualizado no válido.');
      }
      setPlanillaDetalle(actualizada);
      setPlanillas((actuales) => actuales.map((item) => (
        Number(item.id_planilla) === Number(actualizada.planilla.id_planilla)
          ? { ...item, ...actualizada.planilla }
          : item
      )));
      setMensaje(accion === 'aprobar' ? 'Planilla aprobada.' : 'Planilla marcada como pagada.');
    } catch (e) {
      setError(e.message || 'No se pudo actualizar la planilla.');
    } finally {
      setAccionPlanilla('');
    }
  }

  async function guardarParametro(parametro) {
    const valor = valoresParametro[parametro.clave] || {};
    const numero = Number(valor.valor);
    if (!Number.isFinite(numero) || numero < 0) {
      setError(`Ingresa un valor válido para ${parametro.descripcion || parametro.clave}.`);
      return;
    }
    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      await actualizarParametroLegal(parametro.clave, {
        valor: numero,
        vigente_desde: valor.vigente_desde || undefined
      });
      await cargarParametros();
      setMensaje(`Se actualizó el parámetro ${parametro.clave}.`);
    } catch (e) {
      setError(e.message || 'No se pudo actualizar el parámetro.');
    } finally {
      setGuardando(false);
    }
  }

  async function guardarUsuario(evento) {
    evento.preventDefault();
    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      await crearUsuario({
        id_empleado: Number(nuevoUsuario.id_empleado),
        id_rol: Number(nuevoUsuario.id_rol),
        nombre_usuario: nuevoUsuario.nombre_usuario.trim(),
        password: nuevoUsuario.password
      });
      setUsuarioModal(false);
      setNuevoUsuario({ id_empleado: '', id_rol: '', nombre_usuario: '', password: '' });
      await cargarUsuarios();
      setMensaje('Usuario creado correctamente.');
    } catch (e) {
      setError(e.message || 'No se pudo crear el usuario.');
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarUsuario(id, cambios) {
    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      await actualizarUsuario(id, cambios);
      await cargarUsuarios();
      setMensaje('Permisos de usuario actualizados.');
    } catch (e) {
      setError(e.message || 'No se pudo actualizar el usuario.');
    } finally {
      setGuardando(false);
    }
  }

  const columnasEmpleados = [
    { campo: 'codigo', titulo: 'Código', render: (fila) => `EMP-${String(fila.id_empleado).padStart(4, '0')}` },
    { campo: 'nombre', titulo: 'Empleado', render: formatoNombre },
    { campo: 'cargo', titulo: 'Cargo' },
    { campo: 'sucursal', titulo: 'Sucursal' },
    { campo: 'salario_mensual', titulo: 'Salario mensual', render: (fila) => MONEDA.format(Number(fila.salario_mensual || 0)) },
    {
      campo: 'activo',
      titulo: 'Estado',
      render: (fila) => <span className={fila.activo ? 'font-semibold text-green-700' : 'font-semibold text-red-700'}>{fila.activo ? 'Activo' : 'Inactivo'}</span>
    },
    {
      campo: 'acciones',
      titulo: 'Acciones',
      render: (fila) => <button type="button" className="btn-claro flex items-center gap-2" onClick={() => abrirEmpleado(fila)}><Pencil size={15} /> Editar</button>
    }
  ];

  const columnasPlanillas = [
    { campo: 'quincena', titulo: 'Período', render: (fila) => `${fila.mes}/${fila.anio} · Quincena ${fila.quincena}` },
    { campo: 'sucursal', titulo: 'Sucursal' },
    { campo: 'fecha_inicio', titulo: 'Desde', render: (fila) => fechaCorta(fila.fecha_inicio) },
    { campo: 'fecha_fin', titulo: 'Hasta', render: (fila) => fechaCorta(fila.fecha_fin) },
    { campo: 'empleados', titulo: 'Empleados' },
    { campo: 'total_neto', titulo: 'Total neto', render: (fila) => MONEDA.format(Number(fila.total_neto || 0)) },
    { campo: 'estado', titulo: 'Estado' },
    { campo: 'fecha_pago', titulo: 'Pagada el', render: (fila) => fechaHoraPago(fila.fecha_pago) },
    {
      campo: 'acciones',
      titulo: 'Detalle',
      render: (fila) => <button type="button" className="btn-claro" onClick={() => verPlanilla(fila.id_planilla)}>Consultar</button>
    }
  ];

  const columnasUsuarios = [
    { campo: 'nombre_usuario', titulo: 'Usuario' },
    { campo: 'empleado', titulo: 'Empleado', render: (fila) => `${fila.nombres} ${fila.apellidos}` },
    {
      campo: 'rol',
      titulo: 'Rol',
      render: (fila) => (
        <select
          aria-label={`Rol de ${fila.nombre_usuario}`}
          className="campo min-w-36 py-1.5"
          value={fila.id_rol}
          disabled={guardando || Number(fila.id_usuario) === Number(usuarioActual.id_usuario)}
          onChange={(evento) => cambiarUsuario(fila.id_usuario, { id_rol: Number(evento.target.value) })}
        >
          {roles.map((rol) => <option key={rol.id_rol} value={rol.id_rol}>{rol.nombre}</option>)}
        </select>
      )
    },
    {
      campo: 'activo',
      titulo: 'Estado',
      render: (fila) => (
        <button
          type="button"
          className={fila.activo ? 'rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800' : 'rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700'}
          disabled={guardando || Number(fila.id_usuario) === Number(usuarioActual.id_usuario)}
          onClick={() => cambiarUsuario(fila.id_usuario, { activo: !fila.activo })}
        >{fila.activo ? 'Activo · desactivar' : 'Inactivo · activar'}</button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Gestión de personal</h1>
          <p className="mt-1 text-sm text-oliva">Empleados, planillas y accesos del sistema según tu rol.</p>
        </div>
        <button type="button" className="btn-claro flex items-center gap-2" onClick={recargarPestana} disabled={cargando || guardando}>
          <RefreshCw size={16} className={cargando ? 'animate-spin' : ''} /> Actualizar
        </button>
      </header>

      <nav className="flex flex-wrap gap-2 border-b border-oliva/30 pb-3" aria-label="Secciones de personal">
        {PESTANAS.filter((item) => !item.administradores || esAdministrador).map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() => { setPestana(item.id); setError(''); setMensaje(''); }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              pestana === item.id ? 'bg-marino text-crema' : 'border border-oliva/40 hover:bg-oliva/10'
            }`}
          >{item.etiqueta}</button>
        ))}
      </nav>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {mensaje && <p role="status" className="mensaje-exito">{mensaje}</p>}
      {cargando && <p role="status" className="text-sm text-oliva">Cargando información…</p>}

      {pestana === 'empleados' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="min-w-60 flex-1 text-sm font-medium">
              Buscar empleados
              <input className="campo mt-1" value={busquedaEmpleado} onChange={(evento) => setBusquedaEmpleado(evento.target.value)} placeholder="Nombre, DUI, cargo o sucursal" />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={mostrarInactivos} onChange={(evento) => setMostrarInactivos(evento.target.checked)} />
              Incluir empleados inactivos
            </label>
            <button type="button" className="btn-oscuro flex items-center gap-2" onClick={() => abrirEmpleado()}><Plus size={17} /> Nuevo empleado</button>
          </div>
          <Tabla columnas={columnasEmpleados} datos={empleadosVisibles} clave="id_empleado" mensajeVacio="No hay empleados que coincidan con la búsqueda." />
        </section>
      )}

      {pestana === 'planillas' && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-oliva/30 p-5">
            <div className="mb-4">
              <h2 className="text-lg font-bold">Generación automática</h2>
              <div className="mt-3 rounded-xl border border-celeste bg-celeste/30 p-4 text-sm">
                <strong>Cómo se genera:</strong> la planilla incluye empleados activos de la sucursal asignada a tu usuario y calcula las deducciones legales automáticamente. No se admiten ajustes manuales en esta pantalla.
              </div>
            </div>
            <form onSubmit={crearPlanilla} className="grid grid-cols-1 items-end gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-[160px_220px_220px_auto]">
              <label className="flex flex-col gap-2 text-sm font-medium">
                Año
                <input className="campo" type="number" min="2000" max="2100" value={anio} onChange={(evento) => setAnio(evento.target.value)} required />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium">
                Mes
                <select className="campo" value={mes} onChange={(evento) => setMes(evento.target.value)}>
                  {Array.from({ length: 12 }, (_, indice) => (
                    <option key={indice + 1} value={indice + 1}>{new Date(2026, indice, 1).toLocaleDateString('es-SV', { month: 'long' })}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium">
                Quincena
                <select className="campo" value={quincena} onChange={(evento) => setQuincena(Number(evento.target.value))}>
                  <option value="1">1 · días 1–15</option>
                  <option value="2">2 · día 16 a fin de mes</option>
                </select>
              </label>
              <button type="submit" className="btn-oscuro min-h-[42px] justify-self-start whitespace-nowrap" disabled={guardando}>Generar planilla</button>
            </form>
          </div>
          <div className="space-y-3">
            <h2 className="text-lg font-bold">Planillas existentes</h2>
            <Tabla columnas={columnasPlanillas} datos={planillas} clave="id_planilla" mensajeVacio="No hay planillas para el mes y año seleccionados." />
          </div>
        </section>
      )}

      {pestana === 'parametros' && (
        <section className="space-y-5">
          <div className="rounded-xl border border-celeste bg-celeste/30 p-4 text-sm">
            <strong>{esAdministrador ? 'Administración legal:' : 'Consulta legal:'}</strong>{' '}
            {esAdministrador
              ? 'Los cambios se aplican a nuevas planillas; las existentes conservan sus cálculos.'
              : 'Solo Administrador puede cambiar estos valores. Las planillas existentes conservan sus cálculos.'}
          </div>
          <div className="space-y-3">
            <h2 className="text-lg font-bold">Parámetros legales</h2>
            <div className="space-y-3">
              {parametros.map((parametro) => {
                const esPorcentaje = parametro.clave.endsWith('_PORCENTAJE');
                const valor = valoresParametro[parametro.clave] || { valor: '', vigente_desde: '' };
                return (
                  <form
                    key={parametro.clave}
                    className="grid gap-3 rounded-xl border border-oliva/30 p-4 sm:grid-cols-[1fr_180px_190px_auto] sm:items-end"
                    onSubmit={(evento) => { evento.preventDefault(); guardarParametro(parametro); }}
                  >
                    <div>
                      <p className="font-semibold">{parametro.descripcion || parametro.clave}</p>
                      <p className="text-xs text-oliva">{parametro.clave}</p>
                    </div>
                    <label className="text-sm font-medium">
                      Valor {esPorcentaje ? '(%)' : '($)'}
                      <input
                        className="campo mt-1"
                        type="number"
                        min="0"
                        step="0.0001"
                        disabled={!esAdministrador}
                        value={esPorcentaje && valor.valor !== '' ? Number(valor.valor) * 100 : valor.valor}
                        onChange={(evento) => setValoresParametro((actual) => ({
                          ...actual,
                          [parametro.clave]: {
                            ...valor,
                            valor: String(esPorcentaje ? Number(evento.target.value) / 100 : evento.target.value)
                          }
                        }))}
                        required
                      />
                    </label>
                    <label className="text-sm font-medium">
                      Vigente desde
                      <input
                        className="campo mt-1"
                        type="date"
                        disabled={!esAdministrador}
                        value={valor.vigente_desde}
                        onChange={(evento) => setValoresParametro((actual) => ({
                          ...actual,
                          [parametro.clave]: { ...valor, vigente_desde: evento.target.value }
                        }))}
                      />
                    </label>
                    {esAdministrador && <button type="submit" className="btn-claro flex items-center justify-center gap-2" disabled={guardando}><Save size={15} /> Guardar</button>}
                  </form>
                );
              })}
            </div>
          </div>
          <div>
            <h2 className="mb-3 text-lg font-bold">Tramos de retención de renta</h2>
            <div className="mb-3 rounded-xl border border-celeste bg-celeste/30 p-4 text-sm">
              <strong>Consulta de tramos:</strong> estos valores se muestran como referencia y no pueden editarse desde esta pantalla.
            </div>
            <Tabla
              columnas={[
                { campo: 'periodicidad', titulo: 'Periodicidad' },
                { campo: 'tramo', titulo: 'Tramo' },
                { campo: 'desde', titulo: 'Desde', render: (fila) => MONEDA.format(Number(fila.desde)) },
                { campo: 'hasta', titulo: 'Hasta', render: (fila) => fila.hasta == null ? 'Sin límite' : MONEDA.format(Number(fila.hasta)) },
                { campo: 'sobre_exceso', titulo: 'Sobre exceso', render: (fila) => MONEDA.format(Number(fila.sobre_exceso)) },
                { campo: 'porcentaje_exceso', titulo: '% exceso', render: (fila) => `${(Number(fila.porcentaje_exceso) * 100).toFixed(2)}%` },
                { campo: 'cuota_fija', titulo: 'Cuota fija', render: (fila) => MONEDA.format(Number(fila.cuota_fija)) }
              ]}
              datos={tramos}
              clave="id_tramo"
              mensajeVacio="No hay tramos configurados."
            />
          </div>
        </section>
      )}

      {pestana === 'usuarios' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Usuarios y roles</h2>
              <div className="mt-2 rounded-xl border border-celeste bg-celeste/30 p-4 text-sm">
                <strong>Administración de accesos:</strong> solo Administrador puede crear usuarios o modificar roles. Por seguridad, tu cuenta actual no se puede desactivar ni cambiar de rol desde esta pantalla.
              </div>
            </div>
            <button
              type="button"
              className="btn-oscuro flex items-center gap-2"
              onClick={() => {
                setNuevoUsuario({
                  id_empleado: String(empleadosSinUsuario[0]?.id_empleado || ''),
                  id_rol: String(roles[0]?.id_rol || ''),
                  nombre_usuario: '',
                  password: ''
                });
                setUsuarioModal(true);
                setError('');
              }}
            ><KeyRound size={16} /> Crear usuario</button>
          </div>
          <Tabla columnas={columnasUsuarios} datos={usuarios} clave="id_usuario" mensajeVacio="No hay usuarios registrados." />
        </section>
      )}

      <Modal
        abierto={empleadoModal}
        onCerrar={() => !guardando && setEmpleadoModal(false)}
        titulo={empleadoEditando ? 'Editar empleado' : 'Registrar empleado'}
        ancho="max-w-3xl"
        ocultarCerrar={guardando}
      >
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={guardarEmpleadoFormulario}>
          {[
            ['nombres', 'Nombres', 'text'],
            ['apellidos', 'Apellidos', 'text'],
            ['dui', 'DUI · 00000000-0', 'text'],
            ['nit', 'NIT · 0000-000000-000-0', 'text'],
            ['numero_isss', 'Número ISSS', 'text'],
            ['numero_afp', 'Número AFP', 'text'],
            ['cargo', 'Cargo', 'select'],
            ['salario_mensual', 'Salario mensual', 'number'],
            ['fecha_ingreso', 'Fecha de ingreso', 'date']
          ].map(([campo, etiqueta, tipo]) => (
            <label key={campo} className="text-sm font-medium">
              {etiqueta}
              {campo === 'cargo' ? (
                <select
                  className="campo mt-1"
                  required
                  value={formEmpleado[campo]}
                  onChange={(evento) => setFormEmpleado({ ...formEmpleado, [campo]: evento.target.value })}
                >
                  <option value="">Seleccionar cargo</option>
                  {CARGOS.map((cargo) => <option key={cargo} value={cargo}>{cargo}</option>)}
                </select>
              ) : (
                <input
                  className="campo mt-1"
                  type={tipo}
                  inputMode={['dui', 'nit'].includes(campo) ? 'numeric' : undefined}
                  maxLength={campo === 'dui' ? 10 : campo === 'nit' ? 17 : undefined}
                  pattern={campo === 'dui' ? '\\d{8}-\\d' : campo === 'nit' ? '\\d{4}-\\d{6}-\\d{3}-\\d' : undefined}
                  min={tipo === 'number' ? '0' : undefined}
                  step={tipo === 'number' ? '0.01' : undefined}
                  required
                  value={formEmpleado[campo]}
                  onChange={(evento) => {
                    const valor = campo === 'dui'
                      ? formatearDui(evento.target.value)
                      : campo === 'nit'
                        ? formatearNit(evento.target.value)
                        : evento.target.value;
                    setFormEmpleado({ ...formEmpleado, [campo]: valor });
                  }}
                />
              )}
            </label>
          ))}
          <label className="text-sm font-medium">
            Sucursal
            <select className="campo mt-1" value={formEmpleado.id_sucursal} onChange={(evento) => setFormEmpleado({ ...formEmpleado, id_sucursal: evento.target.value })} required>
              <option value="">Seleccionar sucursal</option>
              {sucursales.map((sucursal) => <option key={sucursal.id_sucursal} value={sucursal.id_sucursal}>{sucursal.nombre}</option>)}
            </select>
          </label>
          {empleadoEditando && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={formEmpleado.activo} onChange={(evento) => setFormEmpleado({ ...formEmpleado, activo: evento.target.checked })} />
              Empleado activo
            </label>
          )}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-claro" onClick={() => setEmpleadoModal(false)} disabled={guardando}>Cancelar</button>
            <button type="submit" className="btn-oscuro" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar empleado'}</button>
          </div>
        </form>
      </Modal>

      <Modal
        abierto={usuarioModal}
        onCerrar={() => !guardando && setUsuarioModal(false)}
        titulo="Crear acceso de usuario"
        ancho="max-w-lg"
        ocultarCerrar={guardando}
      >
        <form className="space-y-4" onSubmit={guardarUsuario}>
          <label className="block text-sm font-medium">
            Empleado activo sin usuario
            <select className="campo mt-1" required value={nuevoUsuario.id_empleado} onChange={(evento) => setNuevoUsuario({ ...nuevoUsuario, id_empleado: evento.target.value })}>
              <option value="">Seleccionar empleado</option>
              {empleadosSinUsuario.map((empleado) => <option key={empleado.id_empleado} value={empleado.id_empleado}>{formatoNombre(empleado)} · {empleado.cargo}</option>)}
            </select>
            {!empleadosSinUsuario.length && <span className="mt-1 block text-xs text-oliva">No hay empleados activos disponibles. Registra un empleado primero.</span>}
          </label>
          <label className="block text-sm font-medium">
            Rol
            <select className="campo mt-1" required value={nuevoUsuario.id_rol} onChange={(evento) => setNuevoUsuario({ ...nuevoUsuario, id_rol: evento.target.value })}>
              <option value="">Seleccionar rol</option>
              {roles.map((rol) => <option key={rol.id_rol} value={rol.id_rol}>{rol.nombre}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">Nombre de usuario
            <input className="campo mt-1" minLength="3" required value={nuevoUsuario.nombre_usuario} onChange={(evento) => setNuevoUsuario({ ...nuevoUsuario, nombre_usuario: evento.target.value })} />
          </label>
          <label className="block text-sm font-medium">Contraseña inicial
            <input className="campo mt-1" type="password" minLength="6" autoComplete="new-password" required value={nuevoUsuario.password} onChange={(evento) => setNuevoUsuario({ ...nuevoUsuario, password: evento.target.value })} />
          </label>
          <div className="flex justify-end gap-2 border-t border-oliva/20 pt-4">
            <button type="button" className="btn-claro" onClick={() => setUsuarioModal(false)} disabled={guardando}>Cancelar</button>
            <button type="submit" className="btn-oscuro" disabled={guardando || !empleadosSinUsuario.length}>Crear usuario</button>
          </div>
        </form>
      </Modal>

      <Modal
        abierto={Boolean(planillaDetalle)}
        onCerrar={() => setPlanillaDetalle(null)}
        titulo="Detalle de planilla"
        ancho="max-w-6xl"
      >
        {planillaDetalle && (
          <DetallePlanilla
            planillaDetalle={planillaDetalle}
            accionEnCurso={accionPlanilla}
            onAccion={ejecutarAccionPlanilla}
          />
        )}
      </Modal>
    </div>
  );
}

function DetallePlanilla({ planillaDetalle, accionEnCurso, onAccion }) {
  const planilla = planillaDetalle.planilla || {};
  const detalle = planillaDetalle.detalle || [];
  const totales = planillaDetalle.totales || {};
  const columnas = [
    { campo: 'empleado', titulo: 'Empleado', render: (fila) => `${fila.nombres} ${fila.apellidos}` },
    { campo: 'cargo', titulo: 'Cargo' },
    { campo: 'salario_quincenal', titulo: 'Salario', render: (fila) => MONEDA.format(Number(fila.salario_quincenal)) },
    { campo: 'otros_ingresos', titulo: 'Otros ingresos', render: (fila) => MONEDA.format(Number(fila.otros_ingresos)) },
    { campo: 'isss', titulo: 'ISSS', render: (fila) => <span className="text-red-700">−{MONEDA.format(Number(fila.isss))}</span> },
    { campo: 'afp', titulo: 'AFP', render: (fila) => <span className="text-red-700">−{MONEDA.format(Number(fila.afp))}</span> },
    { campo: 'renta', titulo: 'Renta', render: (fila) => <span className="text-red-700">−{MONEDA.format(Number(fila.renta))}</span> },
    { campo: 'otras_deducciones', titulo: 'Otras deducciones', render: (fila) => <span className="text-red-700">−{MONEDA.format(Number(fila.otras_deducciones))}</span> },
    { campo: 'salario_neto', titulo: 'Neto a pagar', render: (fila) => <strong>{MONEDA.format(Number(fila.salario_neto))}</strong> }
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Período', `${planilla.mes}/${planilla.anio} · Quincena ${planilla.quincena}`],
          ['Sucursal', planilla.sucursal || '—'],
          ['Estado', planilla.estado || '—'],
          ['Empleados', totales.empleados ?? detalle.length]
        ].map(([etiqueta, valor]) => <div key={etiqueta} className="rounded-xl bg-oliva/10 p-3"><p className="text-xs text-oliva">{etiqueta}</p><p className="font-semibold">{valor}</p></div>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['ISSS total', totales.isss],
          ['AFP total', totales.afp],
          ['Renta total', totales.renta],
          ['Neto total', totales.salario_neto]
        ].map(([etiqueta, valor]) => <div key={etiqueta} className="rounded-xl border border-oliva/30 p-3"><p className="text-xs text-oliva">{etiqueta}</p><p className="text-lg font-bold">{MONEDA.format(Number(valor || 0))}</p></div>)}
      </div>
      {planilla.estado === 'PAGADA' && (
        <p role="status" className="rounded-xl border border-celeste bg-celeste/30 p-4 text-sm">
          Pagada el {fechaHoraPago(planilla.fecha_pago)} por {planilla.usuario_paga || 'usuario no disponible'}.
        </p>
      )}
      <div className="rounded-xl border border-celeste bg-celeste/30 p-4 text-sm">
        <strong>Planilla autocalculada:</strong> esta vista es de consulta. Los importes y deducciones no se pueden modificar.
      </div>
      <Tabla columnas={columnas} datos={detalle} clave="id_planilla_detalle" mensajeVacio="La planilla no contiene empleados." />
      {planilla.estado === 'BORRADOR' && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-oliva/20 pt-4">
          <button type="button" className="btn-claro text-red-700" onClick={() => onAccion('eliminar')} disabled={Boolean(accionEnCurso)}>
            {accionEnCurso === 'eliminar' ? 'Eliminando…' : 'Eliminar borrador'}
          </button>
          <button type="button" className="btn-oscuro" onClick={() => onAccion('aprobar')} disabled={Boolean(accionEnCurso)}>
            {accionEnCurso === 'aprobar' ? 'Aprobando…' : 'Aprobar planilla'}
          </button>
        </div>
      )}
      {planilla.estado === 'APROBADA' && (
        <div className="flex justify-end border-t border-oliva/20 pt-4">
          <button type="button" className="btn-oscuro" onClick={() => onAccion('pagar')} disabled={Boolean(accionEnCurso)}>
            {accionEnCurso === 'pagar' ? 'Registrando pago…' : 'Marcar como pagada'}
          </button>
        </div>
      )}
    </div>
  );
}
