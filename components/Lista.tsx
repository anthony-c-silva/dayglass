"use client";

import { useEffect, useRef } from "react";

/**
 * Lista que cabe no bloco. Se houver itens demais, ela rola por dentro (a
 * página não) e esmaece na borda em que há mais itens.
 */
export function Lista({
  className,
  rotulo,
  children,
}: {
  className: string;
  rotulo: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLUListElement>(null);

  // Sem dependências de propósito: reavalia a cada atualização dos dados
  useEffect(() => {
    const ul = ref.current;
    if (!ul) return;

    const marcar = () => {
      const sobra = ul.scrollHeight - ul.clientHeight;
      ul.toggleAttribute("data-acima", ul.scrollTop > 1);
      ul.toggleAttribute("data-abaixo", ul.scrollTop < sobra - 1);
      // Só entra na ordem do Tab quando há o que rolar
      if (sobra > 1) ul.tabIndex = 0;
      else ul.removeAttribute("tabindex");
    };

    marcar();
    const observador = new ResizeObserver(marcar);
    observador.observe(ul);
    ul.addEventListener("scroll", marcar, { passive: true });
    return () => {
      observador.disconnect();
      ul.removeEventListener("scroll", marcar);
    };
  });

  return (
    <ul ref={ref} className={`lista ${className}`} aria-label={rotulo}>
      {children}
    </ul>
  );
}
