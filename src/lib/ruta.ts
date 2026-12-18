export interface Punto { lat: number; lng: number }

/** Distancia en km entre dos puntos (fórmula de Haversine). */
export function distanciaKm(a: Punto, b: Punto) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function largoRuta(base: Punto, paradas: Punto[]) {
  let total = 0;
  let prev = base;
  for (const p of paradas) {
    total += distanciaKm(prev, p);
    prev = p;
  }
  return total;
}

/**
 * Ordena las paradas para recorrer la menor distancia saliendo desde la base:
 * 1) Vecino más cercano (prioriza la vivienda más próxima en cada paso).
 * 2) Mejora 2-opt: invierte tramos mientras la ruta se acorte.
 * La ruta es abierta (el camión no necesita volver a la base para terminar).
 */
export function optimizarRuta<T extends Punto>(base: Punto, paradas: T[]): T[] {
  if (paradas.length < 2) return [...paradas];
  const pendientes = [...paradas];
  const ruta: T[] = [];
  let actual: Punto = base;
  while (pendientes.length) {
    let mejor = 0;
    let mejorD = Infinity;
    pendientes.forEach((p, i) => {
      const d = distanciaKm(actual, p);
      if (d < mejorD) { mejorD = d; mejor = i; }
    });
    actual = pendientes.splice(mejor, 1)[0];
    ruta.push(actual as T);
  }
  let mejoro = true;
  let vueltas = 0;
  while (mejoro && vueltas++ < 100) {
    mejoro = false;
    for (let i = 0; i < ruta.length - 1; i++) {
      for (let k = i + 1; k < ruta.length; k++) {
        const nueva = [...ruta.slice(0, i), ...ruta.slice(i, k + 1).reverse(), ...ruta.slice(k + 1)];
        if (largoRuta(base, nueva) + 1e-9 < largoRuta(base, ruta)) {
          ruta.splice(0, ruta.length, ...nueva);
          mejoro = true;
        }
      }
    }
  }
  return ruta;
}

/** Enlace para abrir la ruta en Google Maps (navegación en el celular del chofer). */
export function enlaceGoogleMaps(base: Punto, paradas: Punto[]) {
  if (!paradas.length) return "";
  const f = (p: Punto) => `${p.lat},${p.lng}`;
  const destino = paradas[paradas.length - 1];
  const intermedios = paradas.slice(0, -1).slice(0, 9).map(f).join("|");
  return `https://www.google.com/maps/dir/?api=1&origin=${f(base)}&destination=${f(destino)}${
    intermedios ? `&waypoints=${encodeURIComponent(intermedios)}` : ""
  }&travelmode=driving`;
}
