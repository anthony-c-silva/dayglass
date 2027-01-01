import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { auth } from "@googleapis/calendar";
import { EncryptJWT, jwtDecrypt } from "jose";

/*
 * Login com Google sem banco de dados. A autorização de cada pessoa (refresh
 * token) fica só no navegador dela, num cookie criptografado que o JavaScript
 * da página não lê. O servidor não guarda nada.
 */

export const ESCOPO_AGENDA =
  "https://www.googleapis.com/auth/calendar.events.readonly";

const COOKIE = "dayglass_sessao";
const COOKIE_IDA = "dayglass_ida";
const SEIS_MESES = 60 * 60 * 24 * 180;
const DEZ_MINUTOS = 60 * 10;

export type Sessao = { refresh: string; email: string };
export type Ida = { state: string; verificador: string };

const segredo = () => process.env.SESSION_SECRET ?? "";

export function loginDisponivel() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      segredo().length >= 32,
  );
}

export function clienteGoogle(retorno?: string) {
  return new auth.OAuth2({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: retorno,
  });
}

const chave = () => createHash("sha256").update(segredo()).digest();

function criptografar(dados: Sessao | Ida, uso: string, segundos: number) {
  return new EncryptJWT({ ...dados })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setAudience(uso)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + segundos)
    .encrypt(chave());
}

async function ler<T>(cookie: string): Promise<T | null> {
  const valor = (await cookies()).get(cookie)?.value;
  if (!valor || !loginDisponivel()) return null;
  try {
    const { payload } = await jwtDecrypt(valor, chave(), { audience: cookie });
    return payload as T;
  } catch {
    return null; // vencido, adulterado ou de outro segredo
  }
}

async function gravar(cookie: string, dados: Sessao | Ida, segundos: number) {
  (await cookies()).set(cookie, await criptografar(dados, cookie, segundos), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: segundos,
  });
}

export const lerSessao = cache(() => ler<Sessao>(COOKIE));
export const gravarSessao = (s: Sessao) => gravar(COOKIE, s, SEIS_MESES);
export const apagarSessao = async () => {
  (await cookies()).delete(COOKIE);
};

/** Dados da ida ao Google, conferidos na volta. Valem uma vez só. */
export const gravarIda = (i: Ida) => gravar(COOKIE_IDA, i, DEZ_MINUTOS);
export async function consumirIda() {
  const ida = await ler<Ida>(COOKIE_IDA);
  (await cookies()).delete(COOKIE_IDA);
  return ida;
}
