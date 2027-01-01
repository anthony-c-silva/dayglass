import "server-only";
import { cache } from "react";
import { calendar } from "@googleapis/calendar";
import { lerPreferencias } from "./preferencias";
import { clienteGoogle, lerSessao, loginDisponivel } from "./sessao";
import { dataISO, inicioDoDia, somarDias } from "./tempo";

export type Compromisso = {
  id: string;
  titulo: string;
  local: string | null;
  diaInteiro: boolean;
  inicio: string;
  fim: string;
};

export type Agenda =
  | { estado: "ok"; itens: Compromisso[] }
  | { estado: "sem-config" }
  | { estado: "sem-login" }
  | { estado: "expirou" }
  | { estado: "erro" };

/** O Google responde invalid_grant quando a autorização venceu ou foi retirada. */
function autorizacaoAcabou(erro: unknown) {
  const resposta = (erro as { response?: { data?: { error?: unknown } } })?.response;
  return resposta?.data?.error === "invalid_grant";
}

/** Compromissos de hoje da pessoa que está logada, e só dela. */
export const buscarAgenda = cache(async (): Promise<Agenda> => {
  if (!loginDisponivel()) return { estado: "sem-config" };
  const sessao = await lerSessao();
  if (!sessao) return { estado: "sem-login" };

  const { fuso } = (await lerPreferencias()).cidade;
  const hoje = dataISO(new Date(), fuso);
  const google = clienteGoogle();
  google.setCredentials({ refresh_token: sessao.refresh });

  try {
    const { data } = await calendar({ version: "v3", auth: google }).events.list(
      {
        calendarId: "primary",
        timeMin: inicioDoDia(hoje, fuso).toISOString(),
        timeMax: inicioDoDia(somarDias(hoje, 1), fuso).toISOString(),
        singleEvents: true, // expande os recorrentes
        orderBy: "startTime",
      },
      { timeout: 10_000 },
    );
    const itens = (data.items ?? [])
      .filter(
        (e) =>
          e.eventType !== "workingLocation" &&
          !e.attendees?.some((a) => a.self && a.responseStatus === "declined"),
      )
      .map((e, i) => ({
        id: e.id ?? String(i),
        titulo: e.summary ?? "Sem título",
        local: e.location ?? null,
        diaInteiro: !e.start?.dateTime,
        inicio: e.start?.dateTime ?? e.start?.date ?? "",
        fim: e.end?.dateTime ?? e.end?.date ?? "",
      }));
    return { estado: "ok", itens };
  } catch (erro) {
    if (autorizacaoAcabou(erro)) return { estado: "expirou" };
    console.error("[agenda]", erro instanceof Error ? erro.message : "falhou");
    return { estado: "erro" };
  }
});
