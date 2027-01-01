"use client";

export const ID_CONFIGURACOES = "configuracoes";

export function AbrirConfiguracoes({
  className = "acao",
  children,
}: {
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
        if (modal instanceof HTMLDialogElement) modal.showModal();
      }}
    >
      {children}
    </button>
  );
}
