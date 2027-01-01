import { getJson } from "./http";
import type { Cidade } from "./preferencias";

type Resposta = {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: (number | null)[];
  };
};

// Códigos WMO usados pela Open-Meteo
function descricao(codigo: number) {
  if (codigo === 0) return "céu limpo";
  if (codigo <= 2) return "poucas nuvens";
  if (codigo === 3) return "nublado";
  if (codigo <= 48) return "neblina";
  if (codigo <= 57) return "garoa";
  if (codigo <= 67) return "chuva";
  if (codigo <= 77) return "neve";
  if (codigo <= 82) return "pancadas";
  if (codigo <= 86) return "neve";
  return "temporal";
}

/**
 * O código do dia é o do pior momento: uma garoa de 2% de chance já o define.
 * Com chance baixa, a palavra "garoa" diria o contrário do número ao lado.
 */
function descricaoDoDia(codigo: number, chuva: number) {
  return codigo > 48 && chuva < 20 ? "nublado" : descricao(codigo);
}

export async function buscarClima({ lat, lon, fuso }: Cidade) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    `&timezone=${encodeURIComponent(fuso)}&forecast_days=4`;
  const { current, daily } = await getJson<Resposta>(url, 900);

  return {
    agora: Math.round(current.temperature_2m),
    sensacao: Math.round(current.apparent_temperature),
    umidade: Math.round(current.relative_humidity_2m),
    vento: Math.round(current.wind_speed_10m),
    descricao: descricao(current.weather_code),
    dias: daily.time.map((data, i) => {
      const chuva = daily.precipitation_probability_max[i] ?? 0;
      return {
        data,
        descricao: descricaoDoDia(daily.weather_code[i], chuva),
        max: Math.round(daily.temperature_2m_max[i]),
        min: Math.round(daily.temperature_2m_min[i]),
        chuva,
      };
    }),
  };
}
