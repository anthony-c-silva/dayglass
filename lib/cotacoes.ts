import { getJson } from "./http";

type Par = { bid: string; pctChange: string };

const MOEDAS = [
  { par: "USD-BRL", nome: "Dólar", sigla: "USD", casas: 2 },
  { par: "EUR-BRL", nome: "Euro", sigla: "EUR", casas: 2 },
  { par: "BTC-BRL", nome: "Bitcoin", sigla: "BTC", casas: 0 },
];

export async function buscarCotacoes() {
  const pares = MOEDAS.map((m) => m.par).join(",");
  const token = process.env.AWESOMEAPI_TOKEN;
  const url =
    `https://economia.awesomeapi.com.br/json/last/${pares}` +
    (token ? `?token=${token}` : "");
  const dados = await getJson<Record<string, Par>>(url, 600);

  return MOEDAS.map(({ par, nome, sigla, casas }) => {
    const c = dados[par.replace("-", "")];
    return {
      nome,
      sigla,
      valor: Number(c.bid).toLocaleString("pt-BR", {
        minimumFractionDigits: casas,
        maximumFractionDigits: casas,
      }),
      variacao: Number(c.pctChange),
    };
  });
}
