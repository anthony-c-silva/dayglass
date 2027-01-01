import { getJson, tentar } from "./http";
import { dataISO, somarDias } from "./tempo";

type Valor = { valor: number; variacao: number };
type Sigla = "USD" | "EUR" | "BTC";
type Fonte = {
  valores: Partial<Record<Sigla, Valor>>;
  /** Dia da taxa do dólar e do euro, quando não é a de agora. */
  referencia: string | null;
};

const MOEDAS: { sigla: Sigla; nome: string; casas: number }[] = [
  { sigla: "USD", nome: "Dólar", casas: 2 },
  { sigla: "EUR", nome: "Euro", casas: 2 },
  { sigla: "BTC", nome: "Bitcoin", casas: 0 },
];

const variacao = (antes: number, agora: number) => (agora / antes - 1) * 100;

/** Cotação do momento. */
async function pelaAwesomeApi(): Promise<Fonte> {
  const token = process.env.AWESOMEAPI_TOKEN;
  const pares = MOEDAS.map((m) => `${m.sigla}-BRL`).join(",");
  const dados = await getJson<Record<string, { bid: string; pctChange: string }>>(
    `https://economia.awesomeapi.com.br/json/last/${pares}` +
      (token ? `?token=${encodeURIComponent(token)}` : ""),
    600,
  );
  const valores: Fonte["valores"] = {};
  for (const { sigla } of MOEDAS) {
    const c = dados[`${sigla}BRL`];
    if (c) valores[sigla] = { valor: Number(c.bid), variacao: Number(c.pctChange) };
  }
  return { valores, referencia: null };
}

/**
 * Reserva. Sem chave, a AwesomeAPI recusa chamadas da Vercel, onde muitos sites
 * dividem os mesmos IPs. Dólar e euro vêm da taxa diária do Banco Central
 * Europeu; bitcoin, da Coinbase.
 */
async function pelaReserva(): Promise<Fonte> {
  const hoje = dataISO(new Date(), "UTC");
  const btc = "https://api.coinbase.com/v2/prices/BTC-BRL/spot";
  type Spot = { data: { amount: string } };
  const [cambio, agora, ontem] = await Promise.all([
    tentar(
      // Dez dias garantem dois dias úteis, mesmo com feriado prolongado
      getJson<{ rates: Record<string, { BRL: number; USD: number }> }>(
        `https://api.frankfurter.dev/v1/${somarDias(hoje, -10)}..?base=EUR&symbols=BRL,USD`,
        3600,
      ),
    ),
    tentar(getJson<Spot>(btc, 600)),
    tentar(getJson<Spot>(`${btc}?date=${somarDias(hoje, -1)}`, 3600)),
  ]);

  const valores: Fonte["valores"] = {};
  const dias = Object.keys(cambio?.rates ?? {}).sort();
  const [anterior, ultimo] = dias.slice(-2);
  if (cambio && ultimo) {
    const [a, b] = [cambio.rates[anterior], cambio.rates[ultimo]];
    valores.EUR = { valor: b.BRL, variacao: variacao(a.BRL, b.BRL) };
    valores.USD = {
      valor: b.BRL / b.USD,
      variacao: variacao(a.BRL / a.USD, b.BRL / b.USD),
    };
  }
  if (agora && ontem) {
    const valor = Number(agora.data.amount);
    valores.BTC = { valor, variacao: variacao(Number(ontem.data.amount), valor) };
  }
  return { valores, referencia: ultimo ?? null };
}

export async function buscarCotacoes() {
  const { valores, referencia } =
    (await tentar(pelaAwesomeApi())) ?? (await pelaReserva());

  const moedas = MOEDAS.flatMap(({ sigla, nome, casas }) => {
    const v = valores[sigla];
    if (!v || !Number.isFinite(v.valor)) return [];
    return [
      {
        sigla,
        nome,
        valor: v.valor.toLocaleString("pt-BR", {
          minimumFractionDigits: casas,
          maximumFractionDigits: casas,
        }),
        variacao: v.variacao,
      },
    ];
  });
  return moedas.length > 0 ? { moedas, referencia } : null;
}
