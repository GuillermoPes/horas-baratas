// Estimación del término de energía variable del PVPC 2.0TD (no es el PVPC oficial).
// ponytail: valores 2026, actualizar cada enero. Peajes: Resolución CNMC de 18-12-2025 (BOE-A-2025-26348, anexo 2.0TD).
// Cargos: Orden TED/1524/2025 (BOE-A-2025-26705, segmento tarifario 1 = 2.0TD). Peso del mercado diario: RD 446/2023 (BOE-A-2023-14048), 45 % en 2026 (futuros 55 %).
export const PVPC = {
  2026: {
    peaje: { P1: 0.033261, P2: 0.016409, P3: 0.000077 }, // €/kWh
    cargo: { P1: 0.064292, P2: 0.012858, P3: 0.003215 }, // €/kWh
    pesoDiario: 0.45, // diario + intradiario; el 55 % restante son futuros y no varía por hora
    refs: [
      ['Peajes de transporte y distribución', 'Resolución de 18 de diciembre de 2025 de la CNMC', 'BOE-A-2025-26348'],
      ['Cargos del sistema eléctrico', 'Orden TED/1524/2025, de 23 de diciembre', 'BOE-A-2025-26705'],
      ['Peso del mercado diario en el PVPC', 'Real Decreto 446/2023, de 13 de junio', 'BOE-A-2023-14048'],
    ],
  },
};
export const valores = (f) => PVPC[f.slice(0, 4)] ?? null;
// €/kWh = peso del diario * precio OMIE + peaje + cargo del periodo. Sin valores del año: null.
export const estimar = (f, eurMWh, per) => { const v = valores(f); return v ? v.pesoDiario * (eurMWh / 1000) + v.peaje[per] + v.cargo[per] : null; };
export function avisoAnio(hoy) {
  if (valores(hoy)) return;
  const m = `ATENCION: no hay peajes/cargos PVPC para ${hoy.slice(0, 4)} en src/pvpc.mjs. La web mostrará solo el precio mayorista OMIE. Actualiza la tabla (OPERACION.md).`;
  console.error('\n' + '!'.repeat(78) + `\n${m}\n` + '!'.repeat(78) + '\n');
  if (process.env.GITHUB_ACTIONS) console.log(`::warning title=PVPC sin valores::${m}`);
}
