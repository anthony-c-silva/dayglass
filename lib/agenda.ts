import "server-only";
import { cache } from "react";
import { auth, calendar } from "@googleapis/calendar";
import { dataISO, somarDias } from "./tempo";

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
  | { estado: "erro" };

export const buscarAgenda = cache(async (): Promise<Agenda> => {
  const {
    GOOGLE_CLIENT_EMAIL: email,
    GOOGLE_PRIVATE_KEY: chave,
    GOOGLE_CALENDAR_ID: calendarId,
  } = process.env;
  if (!email || !chave || !calendarId) return { estado: "sem-config" };

  try {
    const cliente = calendar({
      version: "v3",
      auth: new auth.JWT({
        email,
        key: chave.replace(/\\n/g, "\n"),
        scopes: ["https://www.googleapis.com/auth/calendar.readonly"],
      }),
    });
    const hoje = dataISO(new Date());
    const { data } = await cliente.events.list(
      {
        calendarId,
        timeMin: `${hoje}T00:00:00-03:00`,
        timeMax: `${somarDias(hoje, 1)}T00:00:00-03:00`,
        singleEvents: true, // expande os recorrentes
        orderBy: "startTime",
      },
      { timeout: 10_000 },
    );
    const itens = (data.items ?? []).map((e, i) => ({
      id: e.id ?? String(i),
      titulo: e.summary ?? "Sem título",
      local: e.location ?? null,
      diaInteiro: !e.start?.dateTime,
      inicio: e.start?.dateTime ?? e.start?.date ?? "",
      fim: e.end?.dateTime ?? e.end?.date ?? "",
    }));
    return { estado: "ok", itens };
  } catch (erro) {
    console.error("[agenda]", erro instanceof Error ? erro.message : erro);
    return { estado: "erro" };
  }
});
