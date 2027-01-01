"use client";

import { hora } from "@/lib/tempo";
import { useAgora } from "./useAgora";

export function Relogio({ agora: inicial, fuso }: { agora: string; fuso: string }) {
  const agora = useAgora(inicial, 1000);
  const data = agora.toLocaleDateString("pt-BR", {
    timeZone: fuso,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="relogio">
      <time className="hora" dateTime={hora(agora, fuso)}>
        {hora(agora, fuso)}
        <span className="segundos">
          {String(agora.getSeconds()).padStart(2, "0")}
        </span>
      </time>
      <h1>{data}</h1>
    </div>
  );
}
