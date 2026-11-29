import { useEffect, useMemo, useState } from 'react';
import { Building2, Pencil, Plus, RefreshCw } from 'lucide-react';
import Modal from '../components/ui/Modal.jsx';
import Tabla from '../components/ui/Tabla.jsx';
import {
  listarSucursalesAdmin,
  crearSucursal,
  actualizarSucursal
} from '../services/sucursalesService';

// Administración general del sistema (solo Administrador).
// Aquí viven las configuraciones que afectan a toda la empresa, como las sucursales.
const SUCURSAL_VACIA = { nombre: '', direccion: '', telefono: '', activa: true };
const REGEX_TELEFONO = /^[0-9+()\-\s]{7,20}$/;

function validar(form) {
  const errores = {};
  const nombre = form.nombre.trim();
  if (nombre.length < 2 || nombre.length > 100) {
    errores.nombre = 'El nombre debe tener entre 2 y 100 caracteres.';
  }
  if (form.direccion.trim().length > 250) {
    errores.direccion = 'La dirección no debe superar 250 caracteres.';
  }
  const telefono = form.telefono.trim();
  if (telefono && !REGEX_TELEFONO.test(telefono)) {
    errores.telefono = 'Usa entre 7 y 20 caracteres: números, espacios, +, - o paréntesis.';
  }
  return errores;
}

export default function AdministracionPage() {
  const [sucursales, setSucursales] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [mostrarInactivas, setMostrarInactivas] = useState(false);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(SUCURSAL_VACIA);
  const [errores, setErrores] = useState({});
  const [errorModal, setErrorModal] = useState('');
  const [guardando, setGuardando] = useState(false);

  async function cargar() {
    setCargando(true);
    setError('');
    try {
      setSucursales(await listarSucursalesAdmin());
    } catch (e) {
      setError(e.message || 'No se pudieron cargar las sucursales.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  const visibles = useMemo(
    () => sucursales.filter((s) => mostrarInactivas || s.activa),
    [sucursales, mostrarInactivas]
  );
  const activas = sucursales.filter((s) => s.activa).length;

  function abrirModal(sucursal = null) {
    setEditando(sucursal);
    setForm(sucursal
      ? {
        nombre: sucursal.nombre || '',
        direccion: sucursal.direccion || '',
        telefono: sucursal.telefono || '',
        activa: Boolean(sucursal.activa)
      }
      : SUCURSAL_VACIA);
    setErrores({});
    setErrorModal('');
    setMensaje('');
    setModalAbierto(true);
  }

  function cambiar(campo, valor) {
    setForm((actual) => ({ ...actual, [campo]: valor }));
    if (errores[campo]) setErrores((actual) => ({ ...actual, [campo]: undefined }));
  }

  async function guardar(evento) {
    evento.preventDefault();
    const nuevosErrores = validar(form);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    const datos = {
      nombre: form.nombre.trim(),
      direccion: form.direccion.trim() || null,
      telefono: form.telefono.trim() || null,
      ...(editando ? { activa: form.activa } : {})
    };

    setGuardando(true);
    setErrorModal('');
    try {
      if (editando) {
        await actualizarSucursal(editando.id_sucursal, datos);
        setMensaje(`Sucursal "${datos.nombre}" actualizada.`);
      } else {
        await crearSucursal(datos);
        setMensaje(`Sucursal "${datos.nombre}" creada. Ya tiene su Caja 1 y la numeración de Factura y CCF lista para vender.`);
      }
      setModalAbierto(false);
      await cargar();
    } catch (e) {
      setErrorModal(e.message || 'No se pudo guardar la sucursal.');
    } finally {
      setGuardando(false);
    }
  }

  const columnas = [
    {
      campo: 'nombre',
      titulo: 'Sucursal',
      render: (s) => <span className="font-semibold">{s.nombre}</span>
    },
    { campo: 'direccion', titulo: 'Dirección', render: (s) => s.direccion || '—' },
    { campo: 'telefono', titulo: 'Teléfono', render: (s) => <span className="whitespace-nowrap">{s.telefono || '—'}</span> },
    {
      campo: 'cajas',
      titulo: 'Cajas',
      render: (s) => <span className="tabular-nums">{s.cajas}</span>
    },
    {
      campo: 'activa',
      titulo: 'Estado',
      render: (s) => (
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${s.activa ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {s.activa ? 'Activa' : 'Inactiva'}
        </span>
      )
    },
    {
      campo: 'acciones',
      titulo: 'Acciones',
      render: (s) => (
        <button
          type="button"
          className="rounded-lg p-2 hover:bg-celeste/40"
          title="Editar sucursal"
          aria-label={`Editar ${s.nombre}`}
          onClick={() => abrirModal(s)}
        >
          <Pencil size={18} />
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Administración</h1>
          <p className="mt-1 text-sm text-oliva">Configuración general del sistema que afecta a todas las sucursales.</p>
        </div>
        <button type="button" className="btn-claro flex items-center gap-2" onClick={cargar} disabled={cargando || guardando}>
          <RefreshCw size={16} className={cargando ? 'animate-spin' : ''} /> Actualizar
        </button>
      </header>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {mensaje && <p role="status" className="mensaje-exito">{mensaje}</p>}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-3">
            <Building2 size={22} className="text-marino" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold">Sucursales</h2>
              <p className="text-sm text-oliva">{activas} activa{activas === 1 ? '' : 's'} de {sucursales.length}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={mostrarInactivas} onChange={(e) => setMostrarInactivas(e.target.checked)} />
              Incluir sucursales inactivas
            </label>
            <button type="button" className="btn-oscuro flex items-center gap-2" onClick={() => abrirModal()}>
              <Plus size={17} /> Nueva sucursal
            </button>
          </div>
        </div>

        {cargando ? (
          <div className="py-10 text-center text-oliva">Cargando sucursales...</div>
        ) : (
          <Tabla
            columnas={columnas}
            datos={visibles}
            clave="id_sucursal"
            mensajeVacio="No hay sucursales para mostrar."
            claseFila={(s) => (s.activa ? '' : 'opacity-60')}
          />
        )}
      </section>

      <Modal
        abierto={modalAbierto}
        onCerrar={() => !guardando && setModalAbierto(false)}
        titulo={editando ? 'Editar sucursal' : 'Nueva sucursal'}
        ancho="max-w-lg"
        ocultarCerrar={guardando}
      >
        <form className="space-y-4" onSubmit={guardar} noValidate>
          <label className="block text-sm font-medium">
            Nombre <span className="text-red-600">*</span>
            <input
              className={`campo mt-1 ${errores.nombre ? 'campo-error' : ''}`}
              value={form.nombre}
              maxLength={100}
              placeholder="Ej. Tarantines Santa Tecla"
              onChange={(e) => cambiar('nombre', e.target.value)}
              autoFocus
            />
            {errores.nombre && <span className="mt-1 block text-xs text-red-600">{errores.nombre}</span>}
          </label>

          <label className="block text-sm font-medium">
            Dirección
            <textarea
              className={`campo mt-1 ${errores.direccion ? 'campo-error' : ''}`}
              rows={2}
              value={form.direccion}
              maxLength={250}
              placeholder="Calle, colonia y municipio"
              onChange={(e) => cambiar('direccion', e.target.value)}
            />
            {errores.direccion && <span className="mt-1 block text-xs text-red-600">{errores.direccion}</span>}
          </label>

          <label className="block text-sm font-medium">
            Teléfono
            <input
              className={`campo mt-1 ${errores.telefono ? 'campo-error' : ''}`}
              value={form.telefono}
              maxLength={20}
              inputMode="tel"
              placeholder="Ej. 2222-3333"
              onChange={(e) => cambiar('telefono', e.target.value)}
            />
            {errores.telefono && <span className="mt-1 block text-xs text-red-600">{errores.telefono}</span>}
          </label>

          {editando ? (
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={form.activa}
                onChange={(e) => cambiar('activa', e.target.checked)}
              />
              <span>
                Sucursal activa
                <span className="block text-xs text-oliva">
                  Una sucursal inactiva deja de aparecer para abrir caja, vender y comprar. Su historial se conserva.
                </span>
              </span>
            </label>
          ) : (
            <p className="rounded-xl border border-celeste bg-celeste/30 p-3 text-sm">
              Al crearla se agrega automáticamente su <strong>Caja 1</strong> y la numeración de Factura y CCF (serie A001), para que pueda operar de inmediato.
            </p>
          )}

          {errorModal && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorModal}</p>}

          <div className="flex justify-end gap-3 border-t border-oliva/30 pt-4">
            <button type="button" className="btn-claro" onClick={() => setModalAbierto(false)} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" className="btn-oscuro" disabled={guardando}>
              {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear sucursal'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
