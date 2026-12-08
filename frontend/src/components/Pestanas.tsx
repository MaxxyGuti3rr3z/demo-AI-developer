interface Pestana<T extends string> {
  id: T;
  etiqueta: string;
}

interface PestanasProps<T extends string> {
  pestanas: Pestana<T>[];
  activa: T;
  onCambiar: (id: T) => void;
}

export function Pestanas<T extends string>({ pestanas, activa, onCambiar }: PestanasProps<T>) {
  return (
    <nav className="pestanas" aria-label="Navegación de pantallas">
      {pestanas.map((pestana) => (
        <button
          key={pestana.id}
          type="button"
          className={pestana.id === activa ? 'pestana activa' : 'pestana'}
          aria-current={pestana.id === activa ? 'page' : undefined}
          onClick={() => onCambiar(pestana.id)}
        >
          {pestana.etiqueta}
        </button>
      ))}
    </nav>
  );
}
