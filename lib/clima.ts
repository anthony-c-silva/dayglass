import { getJson } from "./http";
import type { Cidade } from "./preferencias";

type Resposta = {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
    is_day: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: (number | null)[];
  };
};

/** O que o ícone desenha. */
export type Ceu =
  | "limpo"
  | "parcial"
  | "nublado"
  | "neblina"
  | "garoa"
  | "chuva"
  | "neve"
  | "temporal";
type Tempo = { ceu: Ceu; descricao: string };

const NUBLADO: Tempo = { ceu: "nublado", descricao: "nublado" };

// Códigos WMO usados pela Open-Meteo
function traduzir(codigo: number): Tempo {
  if (codigo === 0) return { ceu: "limpo", descricao: "céu limpo" };
  if (codigo <= 2) return { ceu: "parcial", descricao: "poucas nuvens" };
  if (codigo === 3) return NUBLADO;
  if (codigo <= 48) return { ceu: "neblina", descricao: "neblina" };
  if (codigo <= 57) return { ceu: "garoa", descricao: "garoa" };
  if (codigo <= 67) return { ceu: "chuva", descricao: "chuva" };
  if (codigo <= 77) return { ceu: "neve", descricao: "neve" };
  if (codigo <= 82) return { ceu: "chuva", descricao: "pancadas" };
  if (codigo <= 86) return { ceu: "neve", descricao: "neve" };
  return { ceu: "temporal", descricao: "temporal" };
}

/**
 * O código do dia é o do pior momento: uma garoa de 2% de chance já o define.
 * Com chance baixa, a palavra "garoa" diria o contrário do número ao lado.
 */
const tempoDoDia = (codigo: number, chuva: number) =>
  codigo > 48 && chuva < 20 ? NUBLADO : traduzir(codigo);

export async function buscarClima({ lat, lon, fuso }: Cidade) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    `&timezone=${encodeURIComponent(fuso)}&forecast_days=4`;
  const { current, daily } = await getJson<Resposta>(url, 900);

  return {
    agora: Math.round(current.temperature_2m),
    sensacao: Math.round(current.apparent_temperature),
    umidade: Math.round(current.relative_humidity_2m),
    vento: Math.round(current.wind_speed_10m),
    ...traduzir(current.weather_code),
    dia: current.is_day === 1,
    dias: daily.time.map((data, i) => {
      const chuva = daily.precipitation_probability_max[i] ?? 0;
      return {
        data,
        ...tempoDoDia(daily.weather_code[i], chuva),
        max: Math.round(daily.temperature_2m_max[i]),
        min: Math.round(daily.temperature_2m_min[i]),
        chuva,
      };
    }),
  };
}
