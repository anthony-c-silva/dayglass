"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Recarrega os dados a cada minuto e ao voltar para a aba. */
export function Atualizador() {
  const router = useRouter();

  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const id = setInterval(atualizar, 60_000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [router]);

  return null;
}
