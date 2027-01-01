const ESCUDOS = "https://a.espncdn.com/i/teamlogos";

export const escudoFutebol = ({ id }: { id: string }) =>
  `${ESCUDOS}/soccer/500/${id}.png`;

export const escudoNba = ({ sigla }: { sigla: string }) =>
  `${ESCUDOS}/nba/500/${sigla.toLowerCase()}.png`;
