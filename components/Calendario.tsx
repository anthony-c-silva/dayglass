"use client";

import { useState } from "react";
import type { Feriado } from "@/lib/feriados";
import { diasEntre, quando } from "@/lib/tempo";

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export function Calendario({
  hoje,
  feriados,
}: {
  hoje: string;
  feriados: Feriado[] | null;
}) {
  const [anoHoje, mesHoje] = hoje.split("-").map(Number);
  // Meses contados a partir do atual; vai do ano passado ao ano que vem
  const [desvio, setDesvio] = useState(0);
  const minimo = -11 - mesHoje;
  const maximo = 24 - mesHoje;

  const primeiro = new Date(Date.UTC(anoHoje, mesHoje - 1 + desvio, 1));
  const ano = primeiro.getUTCFullYear();
  const mes = primeiro.getUTCMonth();
  const total = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const prefixo = `${ano}-${String(mes + 1).padStart(2, "0")}`;
  const nomeMes = (month: "long" | "short") =>
    primeiro
      .toLocaleDateString("pt-BR", { timeZone: "UTC", month })
      .replace(".", "");

  const doMes = (feriados ?? []).filter((f) => f.data.startsWith(prefixo));
  const nomes = new Map(doMes.map((f) => [f.data, f.nome]));
  const proximo = feriados?.find((f) => f.data > hoje);

  return (
    <>
      <div className="cabecalho">
        <h2 aria-live="polite">
          <span className="longo">
            {nomeMes("long")} de {ano}
          </span>
          <span className="curto">
            {nomeMes("short")} {ano}
          </span>
        </h2>
        <div className="navegacao">
          {desvio !== 0 && (
            <button type="button" onClick={() => setDesvio(0)}>
              hoje
            </button>
          )}
          <button
            type="button"
            aria-label="Mês anterior"
            disabled={desvio <= minimo}
            onClick={() => setDesvio(desvio - 1)}
          >
            &lt;
          </button>
          <button
            type="button"
            aria-label="Próximo mês"
            disabled={desvio >= maximo}
            onClick={() => setDesvio(desvio + 1)}
          >
            &gt;
          </button>
        </div>
      </div>

      <div className="mes">
        {SEMANA.map((d) => (
          <span key={d} className="semana">
            {d}
          </span>
        ))}
        {Array.from({ length: total }, (_, i) => {
          const data = `${prefixo}-${String(i + 1).padStart(2, "0")}`;
          const feriado = nomes.get(data);
          return (
            <span
              key={data}
              className={`dia${feriado ? " feriado" : ""}`}
              aria-current={data === hoje ? "date" : undefined}
              title={feriado}
              style={i === 0 ? { gridColumnStart: primeiro.getUTCDay() + 1 } : undefined}
            >
              {i + 1}
            </span>
          );
        })}
      </div>

      <div className={`feriados${desvio !== 0 ? "" : nomes.has(hoje) ? " feriado-hoje" : " mes-atual"}`}>
        {feriados === null ? (
          <p className="aviso">Feriados fora do ar. Nova tentativa em 1 minuto.</p>
        ) : (
          <>
            <ul>
              {doMes.map((f) => (
                <li key={f.data + f.nome}>
                  <span className="feriado">{f.data.slice(8)}</span> {f.nome}
                </li>
              ))}
              {doMes.length === 0 && <li className="suave">Nenhum feriado neste mês.</li>}
            </ul>
            {desvio === 0 && proximo && (
              <p className="suave proximo">
                Próximo: {proximo.nome}, {quando(diasEntre(hoje, proximo.data))}
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}
