import { Suspense } from "react";
import { connection } from "next/server";
import { AbrirConfiguracoes } from "@/components/AbrirConfiguracoes";
import { Atualizador } from "@/components/Atualizador";
import {
  Agenda,
  CalendarioFeriados,
  Carregando,
  Clima,
  Cotacoes,
  Futebol,
  Nba,
  ReguaDoDia,
} from "@/components/blocos";
import { Configuracoes } from "@/components/Configuracoes";
import { Relogio } from "@/components/Relogio";
import { Regua } from "@/components/Regua";
import { buscarTimes, buscarTimesNba } from "@/lib/espn";
import { lerPreferencias } from "@/lib/preferencias";
import { lerSessao, loginDisponivel } from "@/lib/sessao";
import { periodo } from "@/lib/tempo";

export default async function Pagina({ searchParams }: PageProps<"/">) {
  await connection(); // sempre na hora do acesso, nunca no build
  const data = new Date();
  const agora = data.toISOString();
  const [{ login }, { cidade, origem, time, nba }, sessao] = await Promise.all([
    searchParams,
    lerPreferencias(),
    lerSessao(),
  ]);
  const { fuso } = cidade;

  return (
    <main className="painel">
      <Atualizador />
      <div className="ceu" data-periodo={periodo(data, fuso)} aria-hidden="true" />

      <section className="bloco hoje" aria-label="Hoje">
        <Relogio agora={agora} fuso={fuso} />
        <Suspense fallback={<Regua agora={agora} fuso={fuso} marcas={[]} />}>
          <ReguaDoDia agora={agora} fuso={fuso} time={time} nba={nba} />
        </Suspense>
      </section>

      <section className="bloco clima">
        <div className="cabecalho">
          <h2>
            <span className="so-amplo">Clima em </span>
            {cidade.nome}
          </h2>
          {origem !== "escolhida" && (
            <AbrirConfiguracoes vista="cidade">ajustar</AbrirConfiguracoes>
          )}
        </div>
        <Suspense fallback={<Carregando />}>
          <Clima cidade={cidade} />
        </Suspense>
      </section>

      <section className="bloco agenda">
        <h2>Agenda de hoje</h2>
        <Suspense fallback={<Carregando />}>
          <Agenda fuso={fuso} login={typeof login === "string" ? login : undefined} />
        </Suspense>
      </section>

      <section className="bloco calendario">
        <Suspense fallback={<Carregando />}>
          <CalendarioFeriados cidade={cidade} />
        </Suspense>
      </section>

      <section className="bloco futebol">
        <h2>{time?.nome ?? "Seu time"}</h2>
        {time ? (
          <Suspense key={time.id} fallback={<Carregando />}>
            <Futebol time={time} fuso={fuso} />
          </Suspense>
        ) : (
          <div className="convite">
            <p className="suave">Veja os próximos jogos e o placar ao vivo.</p>
            <AbrirConfiguracoes vista="time" className="botao">
              Escolher time
            </AbrirConfiguracoes>
          </div>
        )}
      </section>

      <section className="bloco cotacoes">
        <h2>Cotações em reais</h2>
        <Suspense fallback={<Carregando />}>
          <Cotacoes />
        </Suspense>
      </section>

      <section className="bloco nba">
        <div className="cabecalho">
          <h2>NBA hoje</h2>
          {!nba && <AbrirConfiguracoes vista="nba">seu time</AbrirConfiguracoes>}
        </div>
        <Suspense fallback={<Carregando />}>
          <Nba fuso={fuso} time={nba} />
        </Suspense>
      </section>

      <footer>
        <span>
          Clima: <a href="https://open-meteo.com/">Open-Meteo</a>
        </span>
        <AbrirConfiguracoes>Configurações</AbrirConfiguracoes>
      </footer>

      <Configuracoes
        cidade={cidade}
        origem={origem}
        time={time}
        times={buscarTimes()}
        nba={nba}
        timesNba={buscarTimesNba()}
        email={sessao ? sessao.email : null}
        loginDisponivel={loginDisponivel()}
      />
    </main>
  );
}
