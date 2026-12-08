const formatoMoneda = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatearMonto(monto: number): string {
  return `$ ${formatoMoneda.format(monto)}`;
}
