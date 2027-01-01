"use client";

import Image from "next/image";
import { use, useState, type RefObject } from "react";
import type { OpcaoTime } from "@/lib/espn";
import { simples } from "@/lib/estados";
import type { TimeEscolhido } from "@/lib/preferencias";

export function Escudo({ id }: { id: string }) {
  return (
    <Image
      src={`https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`}
      alt=""
      width={28}
      height={28}
      unoptimized
    />
  );
}

/** Sem digitar, os escudos da Série A; digitando, qualquer time da lista. */
export function BuscaTime({
  campo,
  times,
  atual,
  ocupado,
  aoEscolher,
}: {
  campo: RefObject<HTMLInputElement | null>;
  times: Promise<OpcaoTime[]>;
  atual: TimeEscolhido | undefined;
  ocupado: boolean;
  aoEscolher: (t: TimeEscolhido) => void;
}) {
  const todos = use(times);
  const [digitado, setDigitado] = useState("");
  const busca = simples(digitado);

  if (todos.length === 0) {
    return <p className="aviso">A lista de times não respondeu. Tente mais tarde.</p>;
  }

  // Quem começa com o texto vem antes: "inter" mostra o Internacional primeiro
  const achados = todos
    .filter((t) => simples(t.nome).includes(busca))
    .sort(
      (a, b) =>
        Number(simples(b.nome).startsWith(busca)) -
        Number(simples(a.nome).startsWith(busca)),
    )
    .slice(0, 5);
  const escolher = ({ id, nome }: OpcaoTime) => aoEscolher({ id, nome });

  return (
    <>
      <input
        ref={campo}
        type="search"
        aria-label="Pesquisar time"
        autoComplete="off"
        placeholder="Outro time"
        value={digitado}
        onChange={(e) => setDigitado(e.target.value)}
      />
      <div className="escolha" aria-live="polite">
        {busca === "" && (
          <ul className="escudos" aria-label="Times da Série A">
            {todos
              .filter((t) => t.divisao === "Série A")
              .map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    title={t.nome}
                    aria-label={t.nome}
                    aria-pressed={t.id === atual?.id}
                    disabled={ocupado}
                    onClick={() => escolher(t)}
                  >
                    <Escudo id={t.id} />
                  </button>
                </li>
              ))}
          </ul>
        )}
        {busca !== "" && achados.length === 0 && (
          <p className="suave">Nenhum time com esse nome na lista da ESPN.</p>
        )}
        {busca !== "" && achados.length > 0 && (
          <ul className="opcoes">
            {achados.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  aria-pressed={t.id === atual?.id}
                  disabled={ocupado}
                  onClick={() => escolher(t)}
                >
                  <Escudo id={t.id} />
                  {t.nome}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
