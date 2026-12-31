"use client";

import { FUSO, hora } from "@/lib/tempo";
import { useAgora } from "./useAgora";

export function Relogio({ agora: inicial }: { agora: string }) {
  const agora = useAgora(inicial, 1000);
  const data = agora.toLocaleDateString("pt-BR", {
    timeZone: FUSO,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="relogio">
      <time className="hora" dateTime={hora(agora)}>
        {hora(agora)}
        <span className="segundos">
          {String(agora.getSeconds()).padStart(2, "0")}
        </span>
      </time>
      <h1>{data}</h1>
    </div>
  );
}
