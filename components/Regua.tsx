"use client";

import { minutosDoDia } from "@/lib/tempo";
import { useAgora } from "./useAgora";

export type Marca = {
  id: string;
  tipo: "compromisso" | "jogo";
  titulo: string;
  de: number; // minutos desde a meia-noite
  ate: number;
};

const pct = (min: number) => `${(min / 1440) * 100}%`;

/** O dia inteiro numa linha: o que já passou, o agora e o que falta. */
export function Regua({
  agora: inicial,
  fuso,
  marcas,
}: {
  agora: string;
  fuso: string;
  marcas: Marca[];
}) {
  const agora = minutosDoDia(useAgora(inicial, 10_000), fuso);

  return (
    <div className="regua" aria-hidden="true">
      <div className="trilho">
        <div className="passado" style={{ width: pct(agora) }} />
        {marcas.map((m) => (
          <div
            key={m.id}
            className={`marca ${m.tipo}`}
            title={m.titulo}
            style={{ left: pct(m.de), width: pct(Math.max(m.ate - m.de, 12)) }}
          />
        ))}
        <div className="agora" style={{ left: pct(agora) }} />
      </div>
      <div className="horas">
        {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => (
          <span key={h} style={{ left: pct(h * 60) }}>
            {String(h).padStart(2, "0")}
          </span>
        ))}
      </div>
    </div>
  );
}
