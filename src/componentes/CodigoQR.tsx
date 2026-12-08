// Espacio para el código QR de pago. El dibujo se genera a partir de la referencia
// y es solo ilustrativo: el prototipo no realiza cobros reales.
export function CodigoQR({ texto }: { texto: string }) {
  const lado = 21;
  // Número pseudoaleatorio estable: la misma referencia siempre dibuja el mismo patrón.
  let semilla = 7;
  for (const letra of texto) semilla = (semilla * 31 + letra.charCodeAt(0)) % 2147483647;
  const siguiente = () => {
    semilla = (semilla * 48271) % 2147483647;
    return semilla / 2147483647;
  };

  // Las tres esquinas llevan el marcador cuadrado típico de un QR.
  const enEsquina = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= lado - 7 && y < 7) || (x < 7 && y >= lado - 7);
  const marcador = (x: number, y: number) => {
    const cx = x >= lado - 7 ? x - (lado - 7) : x;
    const cy = y >= lado - 7 ? y - (lado - 7) : y;
    const borde = cx === 0 || cy === 0 || cx === 6 || cy === 6;
    const centro = cx >= 2 && cx <= 4 && cy >= 2 && cy <= 4;
    return borde || centro;
  };

  const celdas: { x: number; y: number }[] = [];
  for (let y = 0; y < lado; y += 1) {
    for (let x = 0; x < lado; x += 1) {
      const llena = enEsquina(x, y) ? marcador(x, y) : siguiente() > 0.52;
      if (llena) celdas.push({ x, y });
    }
  }

  return (
    <svg
      viewBox={`-2 -2 ${lado + 4} ${lado + 4}`}
      className="size-52 rounded-2xl border bg-card"
      role="img"
      aria-label="Código QR de demostración"
    >
      {celdas.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" className="fill-foreground" />
      ))}
    </svg>
  );
}
