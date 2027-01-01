import { cache } from "react";
import { getJson, tentar } from "./http";
import { dataISO } from "./tempo";

// API não oficial da ESPN: sem chave, mas pode mudar sem aviso.
const BASE = "https://site.api.espn.com/apis/site/v2/sports";

// A ESPN dá os nomes em inglês ("Brazilian Serie A")
const COMPETICOES: Record<string, string> = {
  "bra.1": "Brasileirão",
  "bra.2": "Série B",
  "bra.copa_do_brazil": "Copa do Brasil",
  "bra.supercopa_do_brazil": "Supercopa do Brasil",
  "bra.copa_do_nordeste": "Copa do Nordeste",
  "bra.camp.gaucho": "Gauchão",
  "bra.camp.carioca": "Carioca",
  "bra.camp.paulista": "Paulistão",
  "bra.camp.mineiro": "Mineiro",
  "conmebol.libertadores": "Libertadores",
  "conmebol.sudamericana": "Sul-Americana",
  "conmebol.recopa": "Recopa",
  "fifa.cwc": "Mundial de Clubes",
  "club.friendly": "Amistoso",
};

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
  league?: { slug?: string; name?: string };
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

const nomeDaLiga = (slug: string, original?: string) =>
  COMPETICOES[slug] ?? original?.replace(/^Brazilian /, "") ?? "";

/** Jogos de um time em todas as competições. `id` já chega validado. */
export const buscarJogosDoTime = cache(async (id: string, fuso: string) => {
  const hoje = dataISO(new Date(), fuso);
  const calendario = `${BASE}/soccer/all/teams/${id}/schedule`;
  const listas = await Promise.all([
    tentar(getJson<Resposta>(calendario, 3600)), // disputados
    tentar(getJson<Resposta>(`${calendario}?fixture=true`, 3600)), // marcados
  ]);
  if (listas.every((l) => l === null)) return null;

  const porId = new Map<string, Jogo>();
  const ligas = new Map<string, string>();
  for (const e of listas.flatMap((l) => l?.events ?? [])) {
    const slug = e.league?.slug ?? "";
    const nome = nomeDaLiga(slug, e.league?.name);
    if (/^[a-z0-9._]+$/.test(slug)) ligas.set(slug, nome);
    const jogo = paraJogo(e, nome);
    if (jogo) porId.set(jogo.id, jogo);
  }

  // O calendário atualiza de hora em hora; o placar do dia, a cada minuto.
  // Vem por último porque é o mais fresco e vence os repetidos.
  const placares = await Promise.all(
    [...ligas].map(async ([slug, nome]) => {
      const r = await tentar(
        getJson<Resposta>(
          `${BASE}/soccer/${slug}/scoreboard?dates=${hoje.replaceAll("-", "")}`,
          60,
        ),
      );
      return (r?.events ?? []).map((e) => paraJogo(e, nome));
    }),
  );
  for (const jogo of placares.flat()) {
    if (jogo && (jogo.casa.id === id || jogo.fora.id === id)) {
      porId.set(jogo.id, jogo);
    }
  }

  const todos = [...porId.values()].sort(cronologico);
  const dia = (j: Jogo) => dataISO(new Date(j.inicio), fuso);
  return {
    hoje: todos.filter((j) => dia(j) === hoje || j.estado === "in"),
    proximos: todos.filter((j) => j.estado === "pre" && dia(j) > hoje),
    ultimo:
      todos.findLast(
        (j) => j.estado === "post" && j.situacao === "normal" && dia(j) !== hoje,
      ) ?? null,
    incompleto: listas.includes(null),
  };
});

type RespostaTimes = {
  sports?: {
    leagues?: { teams?: { team: { id: string; displayName: string } }[] }[];
  }[];
};
export type OpcaoTime = { id: string; nome: string; divisao: string };

/**
 * Times para a pessoa escolher o dela. Na virada de temporada a ESPN põe os
 * promovidos nas duas divisões e deixa os rebaixados fora de ambas; a temporada
 * passada cobre esses, e os estaduais cobrem clubes das outras séries.
 */
export async function buscarTimes(): Promise<OpcaoTime[]> {
  const passada = `?season=${new Date().getUTCFullYear() - 1}`;
  const fontes = [
    { lista: "bra.1/teams", divisao: "Série A" },
    { lista: "bra.2/teams", divisao: "Série B" },
    { lista: `bra.1/teams${passada}`, divisao: "" },
    { lista: `bra.2/teams${passada}`, divisao: "" },
    { lista: "bra.camp.gaucho/teams", divisao: "" },
    { lista: "bra.camp.carioca/teams", divisao: "" },
    { lista: "bra.camp.paulista/teams", divisao: "" },
    { lista: "bra.camp.mineiro/teams", divisao: "" },
  ];
  const listas = await Promise.all(
    fontes.map(async ({ lista, divisao }) => {
      const r = await tentar(
        getJson<RespostaTimes>(`${BASE}/soccer/${lista}`, 86_400),
      );
      const times = r?.sports?.[0]?.leagues?.[0]?.teams ?? [];
      return times.map(({ team }) => ({
        id: team.id,
        nome: team.displayName,
        divisao,
      }));
    }),
  );

  // Um time, uma linha: vale a primeira lista em que ele aparece
  const porId = new Map<string, OpcaoTime>();
  for (const t of listas.flat()) {
    if (!porId.has(t.id)) porId.set(t.id, t);
  }
  return [...porId.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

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
