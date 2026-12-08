import type { Rol } from '../api/types';
import { logout } from '../store/authSlice';
import { useAppDispatch } from '../store/hooks';

interface CabeceraProps {
  rol: Rol;
}

export function Cabecera({ rol }: CabeceraProps) {
  const dispatch = useAppDispatch();

  return (
    <header className="cabecera">
      <div className="cabecera-titulo">
        <strong>Feria Andina</strong>
        <span className="cabecera-rol">
          {rol === 'cooperativa' ? 'Cooperativa' : 'Comprador'}
        </span>
      </div>
      <button type="button" className="boton-salir" onClick={() => dispatch(logout())}>
        Salir
      </button>
    </header>
  );
}
