/** Data no formato AAAA-MM-DD, no fuso pedido. */
export function dataISO(d: Date, fuso: string) {
  return d.toLocaleDateString("en-CA", { timeZone: fuso });
}

export function hora(d: Date, fuso: string) {
  return d.toLocaleTimeString("pt-BR", {
    timeZone: fuso,
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function diaSemana(d: Date, fuso: string) {
  return d
    .toLocaleDateString("pt-BR", { timeZone: fuso, weekday: "short" })
    .replace(".", "");
}

/** "sáb 09/01" */
export function dataCurta(d: Date, fuso: string) {
  const dm = d.toLocaleDateString("pt-BR", {
    timeZone: fuso,
    day: "2-digit",
    month: "2-digit",
  });
  return `${diaSemana(d, fuso)} ${dm}`;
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

/** Minutos desde a meia-noite, no fuso pedido. */
export function minutosDoDia(d: Date, fuso: string) {
  const [h, m] = hora(d, fuso).split(":").map(Number);
  return h * 60 + m;
}

/** O instante em que o dia AAAA-MM-DD começa no fuso pedido. */
export function inicioDoDia(iso: string, fuso: string) {
  const utc = Date.parse(`${iso}T00:00:00Z`);
  const nome =
    new Intl.DateTimeFormat("en-US", { timeZone: fuso, timeZoneName: "longOffset" })
      .formatToParts(utc)
      .find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const [, sinal, h, m] = nome.match(/GMT([+-])(\d{2}):(\d{2})/) ?? ["", "+", "0", "0"];
  const desvio = (Number(h) * 60 + Number(m)) * (sinal === "-" ? -1 : 1);
  return new Date(utc - desvio * 60_000);
}

export function fusoValido(fuso: string) {
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: fuso });
    return true;
  } catch {
    return false;
  }
}

/** Parte do dia, para a cor do céu ao fundo. */
export function periodo(d: Date, fuso: string) {
  const h = minutosDoDia(d, fuso) / 60;
  if (h >= 6 && h < 12) return "manha";
  if (h >= 12 && h < 18) return "tarde";
  if (h >= 18 && h < 21) return "entardecer";
  return "noite";
}
