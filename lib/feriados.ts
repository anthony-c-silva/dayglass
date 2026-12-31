import { getJson } from "./http";

export type Feriado = { data: string; nome: string };

export async function buscarFeriados(anos: number[]): Promise<Feriado[]> {
  const listas = await Promise.all(
    anos.map(async (ano) => {
      const nacionais = await getJson<{ date: string; name: string }[]>(
        `https://brasilapi.com.br/api/feriados/v1/${ano}`,
        86_400,
      );
      return [
        ...nacionais.map((f) => ({ data: f.date, nome: f.name })),
        // A BrasilAPI só traz os nacionais
        { data: `${ano}-09-20`, nome: "Revolução Farroupilha (RS)" },
      ];
    }),
  );
  return listas.flat().sort((a, b) => a.data.localeCompare(b.data));
}
