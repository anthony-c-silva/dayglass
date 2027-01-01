export const ESTADOS: Record<string, string> = {
  AC: "Acre",
  AL: "Alagoas",
  AM: "Amazonas",
  AP: "Amapá",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MG: "Minas Gerais",
  MS: "Mato Grosso do Sul",
  MT: "Mato Grosso",
  PA: "Pará",
  PB: "Paraíba",
  PE: "Pernambuco",
  PI: "Piauí",
  PR: "Paraná",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RO: "Rondônia",
  RR: "Roraima",
  RS: "Rio Grande do Sul",
  SC: "Santa Catarina",
  SE: "Sergipe",
  SP: "São Paulo",
  TO: "Tocantins",
};

/** Minúsculas e sem acento, para comparar nomes. */
export function simples(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

const PELO_NOME = new Map(
  Object.entries(ESTADOS).map(([uf, nome]) => [simples(nome), uf]),
);
PELO_NOME.set("federal district", "DF");

/** Aceita a sigla ou o nome do estado; devolve a sigla ou "". */
export function paraUf(estado: string) {
  const sigla = estado.trim().toUpperCase();
  return sigla in ESTADOS ? sigla : (PELO_NOME.get(simples(estado)) ?? "");
}
