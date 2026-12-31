import { Suspense } from "react";
import { connection } from "next/server";
import { Atualizador } from "@/components/Atualizador";
import {
  Agenda,
  CalendarioFeriados,
  Carregando,
  Clima,
  Cotacoes,
  Gremio,
  Nba,
  ReguaDoDia,
} from "@/components/blocos";
import { Relogio } from "@/components/Relogio";
import { Regua } from "@/components/Regua";
import { periodo } from "@/lib/tempo";

export default async function Pagina() {
  await connection(); // sempre na hora do acesso, nunca no build
  const data = new Date();
  const agora = data.toISOString();

  return (
    <main className="painel">
      <Atualizador />
      <div className="ceu" data-periodo={periodo(data)} aria-hidden="true" />

      <section className="bloco hoje" aria-label="Hoje">
        <Relogio agora={agora} />
        <Suspense fallback={<Regua agora={agora} marcas={[]} />}>
          <ReguaDoDia agora={agora} />
        </Suspense>
      </section>

      <section className="bloco clima">
        <h2>Clima em Santa Maria</h2>
        <Suspense fallback={<Carregando />}>
          <Clima />
        </Suspense>
      </section>

      <section className="bloco agenda">
        <h2>Agenda de hoje</h2>
        <Suspense fallback={<Carregando />}>
          <Agenda />
        </Suspense>
      </section>

      <section className="bloco calendario">
        <Suspense fallback={<Carregando />}>
          <CalendarioFeriados />
        </Suspense>
      </section>

      <section className="bloco gremio">
        <h2>Grêmio</h2>
        <Suspense fallback={<Carregando />}>
          <Gremio />
        </Suspense>
      </section>

      <section className="bloco cotacoes">
        <h2>Cotações em reais</h2>
        <Suspense fallback={<Carregando />}>
          <Cotacoes />
        </Suspense>
      </section>

      <section className="bloco nba">
        <h2>NBA hoje</h2>
        <Suspense fallback={<Carregando />}>
          <Nba />
        </Suspense>
      </section>

      <footer>
        Dados: <a href="https://open-meteo.com/">Open-Meteo</a>,{" "}
        <a href="https://docs.awesomeapi.com.br/">AwesomeAPI</a>,{" "}
        <a href="https://brasilapi.com.br/">BrasilAPI</a>,{" "}
        <a href="https://www.espn.com.br/">ESPN</a>
      </footer>
    </main>
  );
}
