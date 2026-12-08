import { useState, type FormEvent } from 'react';

import { login } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';

export function LoginScreen() {
  const dispatch = useAppDispatch();
  const { estado, error } = useAppSelector((state) => state.auth);
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const cargando = estado === 'cargando';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void dispatch(login({ usuario: usuario.trim(), password }));
  }

  return (
    <main className="pantalla pantalla-login">
      <h1>Feria Andina</h1>
      <p className="ayuda">Ingresá con tu usuario de cooperativa o comprador.</p>
      <form className="formulario" onSubmit={handleSubmit}>
        <label className="campo">
          <span>Usuario</span>
          <input
            value={usuario}
            onChange={(event) => setUsuario(event.target.value)}
            autoComplete="username"
            required
          />
        </label>
        <label className="campo">
          <span>Contraseña</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error !== null && (
          <p className="mensaje-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="boton-principal" disabled={cargando}>
          {cargando ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </main>
  );
}
