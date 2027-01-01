import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { paraUf } from "./estados";
import { fusoValido } from "./tempo";

export type Cidade = {
  nome: string;
  uf: string; // "" fora do Brasil
  lat: number;
  lon: number;
  fuso: string;
};
export type TimeEscolhido = { id: string; nome: string };
/** Na NBA o escudo é achado pela sigla, não pelo número. */
export type TimeNba = TimeEscolhido & { sigla: string };
export type Preferencias = { cidade?: Cidade; time?: TimeEscolhido; nba?: TimeNba };

/** De onde veio a cidade: escolhida pela pessoa ou estimada pela internet. */
export type OrigemCidade = "escolhida" | "internet" | "padrao";

const COOKIE = "dayglass_prefs";

const PADRAO: Cidade = {
  nome: "Santa Maria",
  uf: "RS",
  lat: -29.68,
  lon: -53.81,
  fuso: "America/Sao_Paulo",
};

/* O cookie e as Server Actions recebem dados do navegador: nada entra sem
   conferir, porque estes valores vão parar em endereços de APIs. */

export function validarCidade(c: unknown): Cidade | undefined {
  if (typeof c !== "object" || c === null) return;
  const { nome, uf, lat, lon, fuso } = c as Record<string, unknown>;
  if (typeof nome !== "string" || !nome.trim() || nome.length > 80) return;
  if (typeof lat !== "number" || !(Math.abs(lat) <= 90)) return;
  if (typeof lon !== "number" || !(Math.abs(lon) <= 180)) return;
  if (typeof fuso !== "string" || !fusoValido(fuso)) return;
  return {
    nome: nome.trim(),
    uf: typeof uf === "string" ? paraUf(uf) : "",
    // Duas casas dão cerca de 1 km: basta para o clima e não revela o endereço
    lat: Math.round(lat * 100) / 100,
    lon: Math.round(lon * 100) / 100,
    fuso,
  };
}

export function validarTime(t: unknown): TimeEscolhido | undefined {
  if (typeof t !== "object" || t === null) return;
  const { id, nome } = t as Record<string, unknown>;
  if (typeof id !== "string" || !/^\d{1,8}$/.test(id)) return;
  if (typeof nome !== "string" || !nome.trim() || nome.length > 60) return;
  return { id, nome: nome.trim() };
}

export function validarTimeNba(t: unknown): TimeNba | undefined {
  const time = validarTime(t);
  const sigla = (t as { sigla?: unknown } | null)?.sigla;
  if (!time || typeof sigla !== "string" || !/^[A-Z]{2,5}$/.test(sigla)) return;
  return { ...time, sigla };
}

async function lerCookie(): Promise<Preferencias> {
  const bruto = (await cookies()).get(COOKIE)?.value;
  if (!bruto) return {};
  try {
    const p = JSON.parse(bruto);
    return {
      cidade: validarCidade(p?.cidade),
      time: validarTime(p?.time),
      nba: validarTimeNba(p?.nba),
    };
  } catch {
    return {};
  }
}

/** Cabeçalhos que a Vercel preenche a partir do IP. Não existem em localhost. */
async function cidadePelaInternet(): Promise<Cidade | undefined> {
  const h = await headers();
  const nome = h.get("x-vercel-ip-city");
  const lat = h.get("x-vercel-ip-latitude");
  const lon = h.get("x-vercel-ip-longitude");
  if (!nome || !lat || !lon) return;
  let legivel = nome;
  try {
    legivel = decodeURIComponent(nome);
  } catch {
    // Nome que não veio codificado: usa como está
  }
  return validarCidade({
    nome: legivel,
    uf:
      h.get("x-vercel-ip-country") === "BR"
        ? (h.get("x-vercel-ip-country-region") ?? "")
        : "",
    lat: Number(lat),
    lon: Number(lon),
    fuso: h.get("x-vercel-ip-timezone") ?? PADRAO.fuso,
  });
}

export const lerPreferencias = cache(async () => {
  const { cidade, time, nba } = await lerCookie();
  if (cidade) return { cidade, origem: "escolhida" as OrigemCidade, time, nba };
  const estimada = await cidadePelaInternet();
  return {
    cidade: estimada ?? PADRAO,
    origem: (estimada ? "internet" : "padrao") as OrigemCidade,
    time,
    nba,
  };
});

/** Só pode ser chamada de uma Server Action. */
export async function gravarPreferencias(mudanca: Preferencias) {
  const novas = { ...(await lerCookie()), ...mudanca };
  (await cookies()).set(COOKIE, JSON.stringify(novas), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
