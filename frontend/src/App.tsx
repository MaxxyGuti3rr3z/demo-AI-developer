import { Cabecera } from './components/Cabecera';
import { CompradorScreen } from './screens/CompradorScreen';
import { CooperativaScreen } from './screens/CooperativaScreen';
import { LoginScreen } from './screens/LoginScreen';
import { useAppSelector } from './store/hooks';

export default function App() {
  const { token, rol } = useAppSelector((state) => state.auth);

  if (token === null || rol === null) {
    return <LoginScreen />;
  }

  return (
    <>
      <Cabecera rol={rol} />
      {rol === 'cooperativa' ? (
        <CooperativaScreen token={token} />
      ) : (
        <CompradorScreen token={token} />
      )}
    </>
  );
}
