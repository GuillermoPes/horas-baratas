// Modelo de un día: medias horarias OMIE (cálculo propio), periodo tarifario y estimación PVPC por hora.
import { leerDia, horasDe, periodoMs } from './luz.mjs';
import { estimar } from './pvpc.mjs';

export function modeloDia(f) {
  const dia = leerDia(f);
  if (!dia) return null;
  const horas = horasDe(dia).map((h) => { const per = periodoMs(h.ms); return { ...h, per, est: estimar(f, h.mwh, per) }; });
  const est = horas.every((h) => h.est !== null); // false si el año no tiene peajes/cargos en src/pvpc.mjs
  // p = serie con la que se ordena y se compara: €/kWh PVPC estimado, o mayorista si no hay valores del año.
  return { f, dia, horas, est, p: horas.map((h) => (est ? h.est : h.mwh / 1000)) };
}
