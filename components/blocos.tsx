import Image from "next/image";
import { buscarAgenda, type Compromisso } from "@/lib/agenda";
import { buscarClima } from "@/lib/clima";
import { buscarCotacoes } from "@/lib/cotacoes";
import {
  buscarJogosDoTime,
  buscarNba,
  buscarTimeNba,
  jogaEm,
  type Jogo,
  type Time,
} from "@/lib/espn";
import { buscarFeriados } from "@/lib/feriados";
import { tentar } from "@/lib/http";
import type { Cidade, TimeEscolhido, TimeNba } from "@/lib/preferencias";
import { dataCurta, dataISO, diaSemana, hora, minutosDoDia } from "@/lib/tempo";
import { Calendario } from "./Calendario";
import { IconeTempo } from "./IconeTempo";
import { Lista } from "./Lista";
import { Regua, type Marca } from "./Regua";

export function Carregando() {
  return <p className="suave">carregando</p>;
}

function ForaDoAr({ oque }: { oque: string }) {
  return (
    <p className="aviso">{oque} fora do ar. Nova tentativa em 1 minuto.</p>
  );
}

/* Hoje */

export async function ReguaDoDia({
  agora,
  fuso,
  time,
  nba,
}: {
  agora: string;
  fuso: string;
  time: TimeEscolhido | undefined;
  nba: TimeNba | undefined;
}) {
  const hoje = dataISO(new Date(agora), fuso);
  const [agenda, futebol, rodada] = await Promise.all([
    buscarAgenda(),
    time ? buscarJogosDoTime(time.id, fuso) : null,
    nba ? tentar(buscarNba()) : null,
  ]);
  const daNba = (rodada ?? []).filter((j) => nba && jogaEm(j, nba.id));

  const compromissos: Marca[] =
    agenda.estado === "ok"
      ? agenda.itens
          .filter((c) => !c.diaInteiro)
          .map((c) => {
            const [de, ate] = [new Date(c.inicio), new Date(c.fim)];
            return {
              id: c.id,
              tipo: "compromisso",
              titulo: `${hora(de, fuso)} ${c.titulo}`,
              // Evento que começou ontem ou termina amanhã é cortado no dia
              de: dataISO(de, fuso) < hoje ? 0 : minutosDoDia(de, fuso),
              ate: dataISO(ate, fuso) > hoje ? 1440 : minutosDoDia(ate, fuso),
            };
          })
      : [];
  const jogos: Marca[] = [...(futebol?.hoje ?? []), ...daNba]
    .filter((j) => j.horaDefinida && dataISO(new Date(j.inicio), fuso) === hoje)
    .map((j) => {
      const de = minutosDoDia(new Date(j.inicio), fuso);
      return {
        id: j.id,
        tipo: "jogo",
        titulo: `${j.casa.nome} x ${j.fora.nome}`,
        de,
        ate: Math.min(de + 120, 1440),
      };
    });

  return (
    <Regua agora={agora} fuso={fuso} marcas={[...compromissos, ...jogos]} />
  );
}

/* Clima */

export async function Clima({ cidade }: { cidade: Cidade }) {
  const c = await tentar(buscarClima(cidade));
  if (!c) return <ForaDoAr oque="Clima" />;
  const [hoje, ...proximos] = c.dias;

  return (
    <>
      <div className="clima-agora">
        <IconeTempo ceu={c.ceu} dia={c.dia} vivo />
        <span className="temperatura">{c.agora}°</span>
        <p>
          {c.descricao}
          <br />
          <span className="suave">
            sensação <span className="so-amplo">de </span>
            {c.sensacao}°
          </span>
        </p>
      </div>
      <p className="suave resumo">
        {hoje.min}° a {hoje.max}°, chuva {hoje.chuva}%
        <span className="so-amplo">, vento {c.vento} km/h</span>
      </p>
      <ul className="previsao">
        {proximos.map((d) => (
          <li key={d.data} title={d.descricao}>
            <span className="suave">
              {diaSemana(new Date(`${d.data}T12:00:00Z`), "UTC")}
            </span>
            <IconeTempo ceu={d.ceu} />
            <span className="descricao">{d.descricao}</span>
            <span className="num suave chuva">{d.chuva}%</span>
            <span className="num">
              <span className="minima">{d.min}° </span>
              {d.max}°
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/* Agenda */

function momento(c: Compromisso, agora: number) {
  if (c.diaInteiro) return "";
  if (Date.parse(c.fim) <= agora) return "passou";
  if (Date.parse(c.inicio) <= agora) return "acontecendo";
  return "";
}

const RECADO_LOGIN: Record<string, string> = {
  erro: "Não deu para entrar. Tente de novo.",
  negado: "A entrada foi cancelada. A agenda só aparece com a sua permissão.",
  "sem-permissao":
    "Faltou a permissão da agenda. Entre de novo e deixe a opção marcada na tela do Google.",
};

function EntrarComGoogle({ aviso, texto }: { aviso?: string; texto: string }) {
  return (
    <div className="convite">
      <p className={aviso ? "aviso" : "suave"}>{aviso ?? texto}</p>
      {/* <a> e não <Link>: o Link buscaria este endereço antes do clique */}
      <a className="botao" href="/api/auth/entrar">
        Entrar com Google
      </a>
    </div>
  );
}

export async function Agenda({
  fuso,
  login,
}: {
  fuso: string;
  login?: string;
}) {
  const agenda = await buscarAgenda();

  if (agenda.estado === "sem-config") {
    return (
      <p className="suave">
        O login com Google ainda não foi ligado neste site.
      </p>
    );
  }
  if (agenda.estado === "sem-login") {
    return (
      <EntrarComGoogle
        aviso={login && RECADO_LOGIN[login]}
        texto="Veja aqui os seus compromissos. O Dayglass só lê a agenda e não guarda os compromissos."
      />
    );
  }
  if (agenda.estado === "expirou") {
    return (
      <EntrarComGoogle texto="O acesso à sua agenda venceu. Entre de novo." />
    );
  }
  if (agenda.estado === "erro") return <ForaDoAr oque="Google Agenda" />;

  if (agenda.itens.length === 0) {
    return <p className="suave">Nenhum compromisso hoje.</p>;
  }

  const agora = Date.now();
  // O que já passou vai para o fim: o que ainda interessa fica no topo
  const passou = (c: Compromisso) => Number(momento(c, agora) === "passou");
  const itens = agenda.itens.toSorted((a, b) => passou(a) - passou(b));

  return (
    <Lista className="compromissos" rotulo="Compromissos de hoje">
      {itens.map((c) => (
        <li key={c.id} className={momento(c, agora)}>
          <span className="quando">
            {c.diaInteiro ? "dia todo" : hora(new Date(c.inicio), fuso)}
          </span>
          <span>
            {c.titulo}
            {!c.diaInteiro && (
              <span className="suave detalhe">
                até {hora(new Date(c.fim), fuso)}
                {c.local && `, ${c.local}`}
              </span>
            )}
          </span>
        </li>
      ))}
    </Lista>
  );
}

/* Calendário */

export async function CalendarioFeriados({ cidade }: { cidade: Cidade }) {
  const hoje = dataISO(new Date(), cidade.fuso);
  const ano = Number(hoje.slice(0, 4));
  const feriados = await tentar(
    buscarFeriados([ano - 1, ano, ano + 1], cidade.uf),
  );
  return <Calendario hoje={hoje} feriados={feriados} />;
}

/* Cotações */

export async function Cotacoes() {
  const cotacoes = await tentar(buscarCotacoes());
  if (!cotacoes) return <ForaDoAr oque="Cotação" />;
  const { moedas, referencia } = cotacoes;

  return (
    <>
        <dl className="moedas">
          {moedas.map((m) => (
            <div key={m.nome}>
              <dt>
                <span className="longo">{m.nome}</span>
                <abbr className="curto" title={m.nome}>
                  {m.sigla}
                </abbr>
              </dt>
              <dd className="num">{m.valor}</dd>
              <dd className={`num ${m.variacao < 0 ? "queda" : "alta"}`}>
                {m.variacao < 0 ? "-" : "+"}
                {Math.abs(m.variacao).toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                %
              </dd>
            </div>
          ))}
        </dl>
      {referencia && (
        <p className="suave detalhe">
          Dólar/euro de {referencia.slice(8)}/{referencia.slice(5, 7)}
        </p>
      )}
    </>
  );
}

/* Jogos */

function Escudo({ time }: { time: Time }) {
  return time.logo ? (
    <Image src={time.logo} alt="" width={20} height={20} unoptimized />
  ) : (
    <span className="sem-escudo" />
  );
}

function LinhaTime({ time }: { time: Time }) {
  return (
    <span className="time">
      <Escudo time={time} />
      <span className="nome longo">{time.nome}</span>
      <abbr className="nome curto" title={time.nome}>
        {time.sigla}
      </abbr>
      {time.placar !== null && (
        <span className="num placar">{time.placar}</span>
      )}
    </span>
  );
}

function horario(j: Jogo, fuso: string) {
  return j.horaDefinida ? hora(new Date(j.inicio), fuso) : "a definir";
}

function Destaque({
  jogo: j,
  hoje,
  fuso,
}: {
  jogo: Jogo;
  hoje: boolean;
  fuso: string;
}) {
  let legenda = hoje
    ? `Hoje, ${horario(j, fuso)}`
    : `${dataCurta(new Date(j.inicio), fuso)}, ${j.horaDefinida ? horario(j, fuso) : "horário a definir"}`;
  if (j.situacao !== "normal") legenda = `Jogo ${j.situacao}`;
  else if (j.estado === "in") legenda = `Ao vivo, ${j.relogio}`;
  else if (j.estado === "post") legenda = "Encerrado";

  return (
    <div className="destaque">
      <p className={j.estado === "in" ? "ao-vivo" : undefined}>{legenda}</p>
      <LinhaTime time={j.casa} />
      <LinhaTime time={j.fora} />
      <p className="suave onde">
        {j.competicao}
        {j.estadio && <span className="estadio">, {j.estadio}</span>}
      </p>
    </div>
  );
}

export async function Futebol({
  time,
  fuso,
}: {
  time: TimeEscolhido;
  fuso: string;
}) {
  const g = await buscarJogosDoTime(time.id, fuso);
  if (!g) return <ForaDoAr oque="Jogos" />;

  const destaques = g.hoje.length > 0 ? g.hoje : g.proximos.slice(0, 1);
  const seguintes = g.proximos.slice(g.hoje.length > 0 ? 0 : 1).slice(0, 8);

  return (
    <>
      {destaques.map((j) => (
        <Destaque key={j.id} jogo={j} hoje={g.hoje.length > 0} fuso={fuso} />
      ))}
      {destaques.length === 0 && <p className="suave">Nenhum jogo marcado.</p>}

      {seguintes.length > 0 && (
        <ul className="seguintes">
          {seguintes.map((j) => (
            <li key={j.id}>
              <span className="suave">
                {dataCurta(new Date(j.inicio), fuso)}
              </span>
              <span className="confronto">
                {j.casa.nome} x {j.fora.nome}
              </span>
              <span className="suave detalhe">
                {j.horaDefinida && `${horario(j, fuso)}, `}
                {j.competicao}
              </span>
            </li>
          ))}
        </ul>
      )}

      {g.ultimo && (
        <p className="suave ultimo">
          Último:{" "}
          <span className="longo">
            {g.ultimo.casa.nome} {g.ultimo.casa.placar} x {g.ultimo.fora.placar}{" "}
            {g.ultimo.fora.nome}
          </span>
          <span className="curto">
            {g.ultimo.casa.sigla} {g.ultimo.casa.placar} x{" "}
            {g.ultimo.fora.placar} {g.ultimo.fora.sigla}
          </span>
        </p>
      )}
      {g.incompleto && (
        <p className="aviso">Parte da ESPN não respondeu; pode faltar jogo.</p>
      )}
    </>
  );
}

function situacaoNba(j: Jogo, fuso: string) {
  if (j.situacao === "cancelado") return "canc.";
  if (j.situacao === "adiado") return "adiado";
  if (j.estado === "post") return "fim";
  if (j.estado === "in") {
    const periodo = j.periodo > 4 ? "pr." : `${j.periodo}º`;
    return (
      <>
        {periodo}
        <span className="cronometro"> {j.relogio}</span>
      </>
    );
  }
  if (!j.horaDefinida) return "a def.";
  return horario(j, fuso);
}

function Rotulo({ longo, curto }: { longo: string; curto: string }) {
  return (
    <span className="suave">
      <span className="rotulo-longo">{longo}</span>
      <span className="rotulo-curto">{curto}</span>
    </span>
  );
}

/** Uma linha sobre o time da pessoa, que encurta conforme o bloco. */
function Resumo({ jogo: j, id, fuso }: { jogo: Jogo; id: string; fuso: string }) {
  const inicio = new Date(j.inicio);
  const [meu, rival] = j.casa.id === id ? [j.casa, j.fora] : [j.fora, j.casa];

  if (j.estado === "pre") {
    return (
      <p>
        <Rotulo longo="Próximo:" curto="Próx." />{" "}
        <span className="longo">
          {dataCurta(inicio, fuso)}, {horario(j, fuso)}, {j.casa.nome} x {j.fora.nome}
        </span>
        <span className="curto">
          {diaSemana(inicio, fuso)} {horario(j, fuso)} {rival.sigla}
        </span>
      </p>
    );
  }
  const venceu = Number(meu.placar) > Number(rival.placar);
  return (
    <p>
      <Rotulo longo="Último:" curto="Últ." />{" "}
      <span className="longo">
        {j.casa.nome} {j.casa.placar} x {j.fora.placar} {j.fora.nome}
      </span>
      <span className="curto">
        {j.casa.sigla} {j.casa.placar} x {j.fora.placar} {j.fora.sigla}
      </span>
      <span className="suave desfecho">
        , {venceu ? "vitória" : "derrota"}
        <span className="data"> de {dataCurta(inicio, fuso)}</span>
      </span>
    </p>
  );
}

async function MeuTimeNba({
  time,
  rodada,
  fuso,
}: {
  time: TimeNba;
  rodada: Jogo[];
  fuso: string;
}) {
  const t = await buscarTimeNba(time.id, rodada);
  const joga = rodada.some((j) => jogaEm(j, time.id));
  if (!t) return <p className="aviso">{time.nome}: resultado fora do ar.</p>;

  return (
    <div className="meu-time">
      {t.ultimo && <Resumo jogo={t.ultimo} id={time.id} fuso={fuso} />}
      {!joga && t.proximo && <Resumo jogo={t.proximo} id={time.id} fuso={fuso} />}
      {!t.ultimo && !joga && !t.proximo && (
        <p className="suave">{time.nome}: nenhum jogo na temporada.</p>
      )}
    </div>
  );
}

export async function Nba({ fuso, time }: { fuso: string; time: TimeNba | undefined }) {
  const jogos = await tentar(buscarNba());
  if (!jogos) return <ForaDoAr oque="Jogos" />;

  // O jogo do time da pessoa abre a rodada
  const meu = (j: Jogo) => time !== undefined && jogaEm(j, time.id);
  const rodada = jogos.toSorted((a, b) => Number(meu(b)) - Number(meu(a)));

  return (
    <>
      {time && <MeuTimeNba time={time} rodada={jogos} fuso={fuso} />}
      {rodada.length === 0 && <p className="suave">Nenhum jogo hoje.</p>}
      {rodada.length > 0 && (
        <Lista className="rodada" rotulo="Jogos da NBA hoje">
          {rodada.map((j) => (
            <li
              key={j.id}
              className={`${meu(j) ? "meu" : ""} ${j.estado === "post" ? "passou" : ""}`}
            >
              <span className={j.estado === "in" ? "quando ao-vivo" : "quando"}>
                {situacaoNba(j, fuso)}
              </span>
              <LinhaTime time={j.casa} />
              <LinhaTime time={j.fora} />
            </li>
          ))}
        </Lista>
      )}
    </>
  );
}
