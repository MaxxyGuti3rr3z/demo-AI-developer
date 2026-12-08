const formatoMoneda = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatearMonto(monto: number): string {
  return `$ ${formatoMoneda.format(monto)}`;
}

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

export function formatearFecha(fechaIso: string): string {
  return formatoFecha.format(new Date(fechaIso));
}
