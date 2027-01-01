"use client";

import Image from "next/image";
import { use, useState, type RefObject } from "react";
import type { OpcaoTime } from "@/lib/espn";
import { simples } from "@/lib/estados";

export function Escudo({ src }: { src: string }) {
  return <Image src={src} alt="" width={28} height={28} unoptimized />;
}

/** Sem digitar, a grade de escudos; digitando, qualquer time da lista. */
export function BuscaTime({
  campo,
  times,
  atual,
  dica,
  ocupado,
  aoEscolher,
}: {
  campo: RefObject<HTMLInputElement | null>;
  times: Promise<OpcaoTime[]>;
  atual: string | undefined;
  dica: string;
  ocupado: boolean;
  aoEscolher: (t: OpcaoTime) => void;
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
  const grade = todos.filter((t) => t.destaque);

  return (
    <>
      <input
        ref={campo}
        type="search"
        aria-label="Pesquisar time"
        autoComplete="off"
        placeholder={dica}
        value={digitado}
        onChange={(e) => setDigitado(e.target.value)}
      />
      <div className="escolha" aria-live="polite">
        {busca === "" && (
          <ul className={`escudos${grade.length > 20 ? " muitos" : ""}`}>
            {grade.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  title={t.nome}
                  aria-label={t.nome}
                  aria-pressed={t.id === atual}
                  disabled={ocupado}
                  onClick={() => aoEscolher(t)}
                >
                  <Escudo src={t.escudo} />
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
                  aria-pressed={t.id === atual}
                  disabled={ocupado}
                  onClick={() => aoEscolher(t)}
                >
                  <Escudo src={t.escudo} />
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
