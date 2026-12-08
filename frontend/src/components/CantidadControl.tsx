interface CantidadControlProps {
  cantidad: number;
  onCambiar: (cantidad: number) => void;
  max?: number;
  disabled?: boolean;
}

export function CantidadControl({
  cantidad,
  onCambiar,
  max = 99,
  disabled = false,
}: CantidadControlProps) {
  return (
    <div className="cantidad">
      <button
        type="button"
        className="boton-cantidad"
        onClick={() => onCambiar(Math.max(0, cantidad - 1))}
        disabled={disabled || cantidad === 0}
        aria-label="Quitar una unidad"
      >
        −
      </button>
      <span className="cantidad-valor" aria-live="polite">
        {cantidad}
      </span>
      <button
        type="button"
        className="boton-cantidad"
        onClick={() => onCambiar(Math.min(max, cantidad + 1))}
        disabled={disabled || cantidad >= max}
        aria-label="Agregar una unidad"
      >
        +
      </button>
    </div>
  );
}
