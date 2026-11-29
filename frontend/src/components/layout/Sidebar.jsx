import { NavLink } from 'react-router-dom';
import { Home, ShoppingBag, Briefcase, Truck, Archive, Users, FileText, Settings } from 'lucide-react';
import logo from '../../assets/tarantines_logo.svg';
import { getUsuario } from '../../utils/sesion';
import { puedeAccederRuta } from '../../utils/constantes';

const ENLACES = [
  { a: '/resumen', texto: 'Resumen', Icono: Home },
  { a: '/caja', texto: 'Caja', Icono: Archive },
  // El turno de caja debe estar abierto antes de iniciar una venta.
  { a: '/catalogo', texto: 'Catálogo', Icono: FileText },
  { a: '/ventas', texto: 'Ventas', Icono: ShoppingBag },
  { a: '/inventario', texto: 'Inventario', Icono: Briefcase },
  { a: '/compras', texto: 'Compras', Icono: Truck },
  { a: '/personal', texto: 'Personal', Icono: Users },
  // Configuración general (sucursales): solo Administrador
  { a: '/administracion', texto: 'Administración', Icono: Settings }
];

export default function Sidebar({ abierto }) {
  const usuario = getUsuario();
  const enlacesVisibles = ENLACES.filter(({ a }) => puedeAccederRuta(a, usuario.rol));

  return (
    <aside
      className={`${abierto ? 'w-64 overflow-y-auto' : 'w-0 overflow-hidden'} sticky top-0 h-screen shrink-0 self-start bg-gradient-to-b from-marino via-[#1B3455] to-[#2C4667] text-crema transition-all duration-300`}
    >
      <div className="flex min-h-full w-64 flex-col items-center px-6 pt-10">
        <img src={logo} alt="Tarantines - Restaurante Típico" className="h-44 w-44 rounded-full" />
        <nav className="mt-14 w-full space-y-1">
          {enlacesVisibles.map(({ a, texto, Icono }) => (
            <NavLink
              key={a}
              to={a}
              title={texto}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-2.5 text-[15px] font-semibold transition ${
                  isActive ? 'bg-celeste text-marino' : 'text-crema hover:bg-crema/10'
                }`
              }
            >
              <Icono size={18} aria-hidden="true" />
              {texto}
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  );
}
