"use client";

export const ID_CONFIGURACOES = "configuracoes";
export const EVENTO_VISTA = "dayglass:vista";
export type Vista = "inicio" | "cidade" | "time" | "nba";

export function AbrirConfiguracoes({
  vista = "inicio",
  className = "acao",
  children,
}: {
  /** Abre direto na escolha de cidade ou de time. */
  vista?: Vista;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      aria-haspopup="dialog"
      onClick={() => {
        const modal = document.getElementById(ID_CONFIGURACOES);
        if (!(modal instanceof HTMLDialogElement)) return;
        modal.dispatchEvent(new CustomEvent<Vista>(EVENTO_VISTA, { detail: vista }));
        modal.showModal();
      }}
    >
      {children}
    </button>
  );
}
