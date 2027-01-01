import { getJson } from "./http";

export type Feriado = { data: string; nome: string };

// A BrasilAPI só traz os nacionais. Data magna dos estados que têm uma fixa.
const ESTADUAIS: Record<string, [dia: string, nome: string]> = {
  AC: ["06-15", "Aniversário do Acre"],
  AL: ["09-16", "Emancipação de Alagoas"],
  AM: ["09-05", "Dia do Amazonas"],
  BA: ["07-02", "Independência da Bahia"],
  CE: ["03-25", "Data magna do Ceará"],
  MA: ["07-28", "Adesão do Maranhão"],
  MS: ["10-11", "Criação do Mato Grosso do Sul"],
  PA: ["08-15", "Adesão do Pará"],
  PB: ["08-05", "Fundação da Paraíba"],
  PE: ["03-06", "Data magna de Pernambuco"],
  PI: ["10-19", "Dia do Piauí"],
  RJ: ["04-23", "Dia de São Jorge (RJ)"],
  RO: ["01-04", "Criação de Rondônia"],
  RR: ["10-05", "Criação de Roraima"],
  RS: ["09-20", "Revolução Farroupilha (RS)"],
  SE: ["07-08", "Emancipação de Sergipe"],
  SP: ["07-09", "Revolução Constitucionalista (SP)"],
  TO: ["10-05", "Criação do Tocantins"],
};

export async function buscarFeriados(anos: number[], uf: string): Promise<Feriado[]> {
  const estadual = ESTADUAIS[uf];
  const listas = await Promise.all(
    anos.map(async (ano) => {
      const nacionais = await getJson<{ date: string; name: string }[]>(
        `https://brasilapi.com.br/api/feriados/v1/${ano}`,
        86_400,
      );
      return [
        ...nacionais.map((f) => ({ data: f.date, nome: f.name })),
        ...(estadual ? [{ data: `${ano}-${estadual[0]}`, nome: estadual[1] }] : []),
      ];
    }),
  );
  return listas.flat().sort((a, b) => a.data.localeCompare(b.data));
}
