import { useState } from 'react';

import { Cabecera } from './components/Cabecera';
import { Pestanas } from './components/Pestanas';
import { CompradorScreen } from './screens/CompradorScreen';
import { CooperativaScreen } from './screens/CooperativaScreen';
import { LoginScreen } from './screens/LoginScreen';
import { MisPedidosScreen } from './screens/MisPedidosScreen';
import { PedidosCooperativaScreen } from './screens/PedidosCooperativaScreen';
import { VentasScreen } from './screens/VentasScreen';
import { useAppSelector } from './store/hooks';

type SeccionCooperativa = 'productos' | 'pedidos' | 'ventas';
type SeccionComprador = 'armar' | 'misPedidos';

export default function App() {
  const { token, rol } = useAppSelector((state) => state.auth);
  const [seccionCooperativa, setSeccionCooperativa] = useState<SeccionCooperativa>('productos');
  const [seccionComprador, setSeccionComprador] = useState<SeccionComprador>('armar');

  if (token === null || rol === null) {
    return <LoginScreen />;
  }

  if (rol === 'cooperativa') {
    return (
      <>
        <Cabecera rol={rol} />
        <Pestanas
          pestanas={[
            { id: 'productos', etiqueta: 'Productos' },
            { id: 'pedidos', etiqueta: 'Pedidos' },
            { id: 'ventas', etiqueta: 'Ventas' },
          ]}
          activa={seccionCooperativa}
          onCambiar={setSeccionCooperativa}
        />
        {seccionCooperativa === 'productos' && <CooperativaScreen token={token} />}
        {seccionCooperativa === 'pedidos' && <PedidosCooperativaScreen token={token} />}
        {seccionCooperativa === 'ventas' && <VentasScreen token={token} />}
      </>
    );
  }

  return (
    <>
      <Cabecera rol={rol} />
      <Pestanas
        pestanas={[
          { id: 'armar', etiqueta: 'Armar pedido' },
          { id: 'misPedidos', etiqueta: 'Mis pedidos' },
        ]}
        activa={seccionComprador}
        onCambiar={setSeccionComprador}
      />
      {seccionComprador === 'armar' && <CompradorScreen token={token} />}
      {seccionComprador === 'misPedidos' && <MisPedidosScreen token={token} />}
    </>
  );
}
