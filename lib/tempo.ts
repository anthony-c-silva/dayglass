export const FUSO = "America/Sao_Paulo";

/** Data no formato AAAA-MM-DD, no fuso pedido. */
export function dataISO(d: Date, fuso = FUSO) {
  return d.toLocaleDateString("en-CA", { timeZone: fuso });
}

export function hora(d: Date) {
  return d.toLocaleTimeString("pt-BR", {
    timeZone: FUSO,
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function diaSemana(d: Date) {
  return d
    .toLocaleDateString("pt-BR", { timeZone: FUSO, weekday: "short" })
    .replace(".", "");
}

/** "sáb 09/01" */
export function dataCurta(d: Date) {
  const dm = d.toLocaleDateString("pt-BR", {
    timeZone: FUSO,
    day: "2-digit",
    month: "2-digit",
  });
  return `${diaSemana(d)} ${dm}`;
}

export function somarDias(iso: string, dias: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Diferença em dias entre duas datas AAAA-MM-DD. */
export function diasEntre(de: string, ate: string) {
  return Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000);
}

export function quando(dias: number) {
  if (dias === 0) return "hoje";
  if (dias === 1) return "amanhã";
  return `em ${dias} dias`;
}

/** Parte do dia, para a cor do céu ao fundo. */
export function periodo(d: Date) {
  const h = minutosDoDia(d) / 60;
  if (h >= 6 && h < 12) return "manha";
  if (h >= 12 && h < 18) return "tarde";
  if (h >= 18 && h < 21) return "entardecer";
  return "noite";
}

/** Minutos desde a meia-noite, no fuso do painel. */
export function minutosDoDia(d: Date) {
  const [h, m] = hora(d).split(":").map(Number);
  return h * 60 + m;
}
