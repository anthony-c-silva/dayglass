import { cache } from "react";
import { getJson, tentar } from "./http";
import { dataISO } from "./tempo";

// API não oficial da ESPN: sem chave, mas pode mudar sem aviso.
const BASE = "https://site.api.espn.com/apis/site/v2/sports";
const GREMIO = "6273";

const COMPETICOES = [
  { slug: "bra.1", nome: "Brasileirão" },
  { slug: "bra.copa_do_brazil", nome: "Copa do Brasil" },
  { slug: "bra.camp.gaucho", nome: "Gauchão" },
  { slug: "conmebol.libertadores", nome: "Libertadores" },
];

type Competidor = {
  homeAway: "home" | "away";
  // No calendário do time vem como objeto; no placar do dia, como texto
  score?: string | { displayValue?: string };
  team: {
    id: string;
    displayName: string;
    abbreviation?: string;
    shortDisplayName?: string;
    logo?: string;
    logos?: { href: string }[];
  };
};
type Status = {
  displayClock?: string;
  period?: number;
  type: { state: "pre" | "in" | "post"; name: string };
};
type Evento = {
  id: string;
  date: string;
  timeValid?: boolean;
  status?: Status;
  competitions: {
    timeValid?: boolean;
    status?: Status;
    venue?: { fullName?: string };
    competitors: Competidor[];
  }[];
};
type Resposta = { events?: Evento[] };

export type Time = {
  id: string;
  nome: string;
  sigla: string;
  logo: string | null;
  placar: string | null;
};
export type Jogo = {
  id: string;
  competicao: string;
  inicio: string;
  horaDefinida: boolean;
  estado: "pre" | "in" | "post";
  situacao: "normal" | "adiado" | "cancelado";
  relogio: string;
  periodo: number;
  estadio: string | null;
  casa: Time;
  fora: Time;
};

function paraJogo(e: Evento, competicao: string): Jogo | null {
  const c = e.competitions[0];
  const status = c?.status ?? e.status;
  const casa = c?.competitors.find((t) => t.homeAway === "home");
  const fora = c?.competitors.find((t) => t.homeAway === "away");
  if (!status || !casa || !fora) return null;

  const { state, name } = status.type;
  const time = (t: Competidor): Time => ({
    id: t.team.id,
    nome: t.team.shortDisplayName ?? t.team.displayName,
    sigla: t.team.abbreviation ?? t.team.displayName.slice(0, 3).toUpperCase(),
    logo: t.team.logo ?? t.team.logos?.[0]?.href ?? null,
    placar:
      state === "pre"
        ? null
        : ((typeof t.score === "object" ? t.score.displayValue : t.score) ??
          null),
  });

  return {
    id: e.id,
    competicao,
    inicio: e.date,
    horaDefinida: (c.timeValid ?? e.timeValid) !== false,
    estado: state,
    situacao: name.includes("POSTPONED")
      ? "adiado"
      : name.includes("CANCEL")
        ? "cancelado"
        : "normal",
    relogio: status.displayClock ?? "",
    periodo: status.period ?? 0,
    estadio: c.venue?.fullName ?? null,
    casa: time(casa),
    fora: time(fora),
  };
}

const cronologico = (a: Jogo, b: Jogo) =>
  Date.parse(a.inicio) - Date.parse(b.inicio);

export const buscarGremio = cache(async () => {
  const hoje = dataISO(new Date());
  const partes = await Promise.all(
    COMPETICOES.flatMap(({ slug, nome }) => {
      const time = `${BASE}/soccer/${slug}/teams/${GREMIO}/schedule`;
      const placar = `${BASE}/soccer/${slug}/scoreboard?dates=${hoje.replaceAll("-", "")}`;
      // O placar do dia vem por último: é o mais fresco e vence os repetidos
      return [
        { url: time, cache: 3600 },
        { url: `${time}?fixture=true`, cache: 3600 },
        { url: placar, cache: 60 },
      ].map(async (f, ordem) => {
        const r = await tentar(getJson<Resposta>(f.url, f.cache));
        return r && { ordem, jogos: (r.events ?? []).map((e) => paraJogo(e, nome)) };
      });
    }),
  );
  const validas = partes.filter((p) => p !== null);
  if (validas.length === 0) return null;

  const porId = new Map<string, Jogo>();
  for (const { jogos } of validas.sort((a, b) => a.ordem - b.ordem)) {
    for (const j of jogos) {
      if (j && (j.casa.id === GREMIO || j.fora.id === GREMIO)) porId.set(j.id, j);
    }
  }
  const todos = [...porId.values()].sort(cronologico);
  const deHoje = (j: Jogo) => dataISO(new Date(j.inicio)) === hoje;

  return {
    hoje: todos.filter((j) => deHoje(j) || j.estado === "in"),
    proximos: todos.filter(
      (j) => j.estado === "pre" && dataISO(new Date(j.inicio)) > hoje,
    ),
    ultimo:
      todos.findLast(
        (j) => j.estado === "post" && j.situacao === "normal" && !deHoje(j),
      ) ?? null,
    incompleto: validas.length < partes.length,
  };
});

export async function buscarNba() {
  // A rodada segue o dia de Nova York; assim os jogos que passam
  // da meia-noite aqui continuam aparecendo até acabarem.
  const dia = dataISO(new Date(), "America/New_York").replaceAll("-", "");
  const r = await getJson<Resposta>(
    `${BASE}/basketball/nba/scoreboard?dates=${dia}`,
    60,
  );
  return (r.events ?? [])
    .map((e) => paraJogo(e, "NBA"))
    .filter((j) => j !== null)
    // Encerrados por último: o que ainda interessa fica no topo
    .sort(
      (a, b) =>
        Number(a.estado === "post") - Number(b.estado === "post") ||
        cronologico(a, b),
    );
}
