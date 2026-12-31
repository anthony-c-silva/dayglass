"use client";

import { useEffect, useState } from "react";

/** Hora atual, a partir da hora do servidor para não divergir na hidratação. */
export function useAgora(inicial: string, intervalo: number) {
  const [agora, setAgora] = useState(() => new Date(inicial));

  useEffect(() => {
    setAgora(new Date());
    const id = setInterval(() => setAgora(new Date()), intervalo);
    return () => clearInterval(id);
  }, [intervalo]);

  return agora;
}
