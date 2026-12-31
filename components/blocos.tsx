import Image from "next/image";
import { buscarAgenda, type Compromisso } from "@/lib/agenda";
import { buscarClima } from "@/lib/clima";
import { buscarCotacoes } from "@/lib/cotacoes";
import { buscarGremio, buscarNba, type Jogo, type Time } from "@/lib/espn";
import { buscarFeriados } from "@/lib/feriados";
import { tentar } from "@/lib/http";
import { dataCurta, dataISO, diaSemana, hora, minutosDoDia } from "@/lib/tempo";
import { Calendario } from "./Calendario";
import { Lista } from "./Lista";
import { Regua, type Marca } from "./Regua";

export function Carregando() {
  return <p className="suave">carregando</p>;
}

function ForaDoAr({ oque }: { oque: string }) {
  return <p className="aviso">{oque} fora do ar. Nova tentativa em 1 minuto.</p>;
}

/* Hoje */

export async function ReguaDoDia({ agora }: { agora: string }) {
  const hoje = dataISO(new Date(agora));
  const [agenda, gremio] = await Promise.all([buscarAgenda(), buscarGremio()]);

  const compromissos: Marca[] =
    agenda.estado === "ok"
      ? agenda.itens
          .filter((c) => !c.diaInteiro)
          .map((c) => {
            const [de, ate] = [new Date(c.inicio), new Date(c.fim)];
            return {
              id: c.id,
              tipo: "compromisso",
              titulo: `${hora(de)} ${c.titulo}`,
              // Evento que começou ontem ou termina amanhã é cortado no dia
              de: dataISO(de) < hoje ? 0 : minutosDoDia(de),
              ate: dataISO(ate) > hoje ? 1440 : minutosDoDia(ate),
            };
          })
      : [];
  const jogos: Marca[] = (gremio?.hoje ?? [])
    .filter((j) => j.horaDefinida && dataISO(new Date(j.inicio)) === hoje)
    .map((j) => {
      const de = minutosDoDia(new Date(j.inicio));
      return {
        id: j.id,
        tipo: "jogo",
        titulo: `${j.casa.nome} x ${j.fora.nome}`,
        de,
        ate: Math.min(de + 120, 1440),
      };
    });

  return <Regua agora={agora} marcas={[...compromissos, ...jogos]} />;
}

/* Clima */

export async function Clima() {
  const c = await tentar(buscarClima());
  if (!c) return <ForaDoAr oque="Clima" />;
  const [hoje, ...proximos] = c.dias;

  return (
    <>
      <div className="clima-agora">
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
          <li key={d.data}>
            <span className="suave">{diaSemana(new Date(`${d.data}T12:00:00-03:00`))}</span>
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

export async function Agenda() {
  const agenda = await buscarAgenda();

  if (agenda.estado === "sem-config") {
    return (
      <p className="aviso">
        Falta conectar a sua Google Agenda. O passo a passo está no README.md, em
        “Conectar a Google Agenda”.
      </p>
    );
  }
  if (agenda.estado === "erro") {
    return (
      <p className="aviso">
        O Google não liberou a agenda. Confira se ela foi compartilhada com a
        conta de serviço e se o ID está certo no .env.local.
      </p>
    );
  }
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
            {c.diaInteiro ? "dia todo" : hora(new Date(c.inicio))}
          </span>
          <span>
            {c.titulo}
            {!c.diaInteiro && (
              <span className="suave detalhe">
                até {hora(new Date(c.fim))}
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

export async function CalendarioFeriados() {
  const hoje = dataISO(new Date());
  const ano = Number(hoje.slice(0, 4));
  const feriados = await tentar(buscarFeriados([ano, ano + 1]));
  return <Calendario hoje={hoje} feriados={feriados} />;
}

/* Cotações */

export async function Cotacoes() {
  const moedas = await tentar(buscarCotacoes());
  if (!moedas) return <ForaDoAr oque="Cotação" />;

  return (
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
      {time.placar !== null && <span className="num placar">{time.placar}</span>}
    </span>
  );
}

function horario(j: Jogo) {
  return j.horaDefinida ? hora(new Date(j.inicio)) : "a definir";
}

function DestaqueGremio({ jogo: j, hoje }: { jogo: Jogo; hoje: boolean }) {
  let legenda = hoje
    ? `Hoje, ${horario(j)}`
    : `${dataCurta(new Date(j.inicio))}, ${j.horaDefinida ? horario(j) : "horário a definir"}`;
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

export async function Gremio() {
  const g = await buscarGremio();
  if (!g) return <ForaDoAr oque="Jogos" />;

  const destaques = g.hoje.length > 0 ? g.hoje : g.proximos.slice(0, 1);
  const seguintes = g.proximos.slice(g.hoje.length > 0 ? 0 : 1).slice(0, 8);

  return (
    <>
      {destaques.map((j) => (
        <DestaqueGremio key={j.id} jogo={j} hoje={g.hoje.length > 0} />
      ))}
      {destaques.length === 0 && <p className="suave">Nenhum jogo marcado.</p>}

      {seguintes.length > 0 && (
        <ul className="seguintes">
          {seguintes.map((j) => (
            <li key={j.id}>
              <span className="suave">{dataCurta(new Date(j.inicio))}</span>
              <span className="confronto">
                {j.casa.nome} x {j.fora.nome}
              </span>
              <span className="suave detalhe">
                {j.horaDefinida && `${horario(j)}, `}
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
            {g.ultimo.casa.sigla} {g.ultimo.casa.placar} x {g.ultimo.fora.placar}{" "}
            {g.ultimo.fora.sigla}
          </span>
        </p>
      )}
      {g.incompleto && (
        <p className="aviso">Uma das competições não respondeu; pode faltar jogo.</p>
      )}
    </>
  );
}

function situacaoNba(j: Jogo) {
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
  return horario(j);
}

export async function Nba() {
  const jogos = await tentar(buscarNba());
  if (!jogos) return <ForaDoAr oque="Jogos" />;
  if (jogos.length === 0) return <p className="suave">Nenhum jogo hoje.</p>;

  return (
    <Lista className="rodada" rotulo="Jogos da NBA hoje">
      {jogos.map((j) => (
        <li key={j.id} className={j.estado === "post" ? "passou" : undefined}>
          <span className={j.estado === "in" ? "quando ao-vivo" : "quando"}>
            {situacaoNba(j)}
          </span>
          <LinhaTime time={j.casa} />
          <LinhaTime time={j.fora} />
        </li>
      ))}
    </Lista>
  );
}
