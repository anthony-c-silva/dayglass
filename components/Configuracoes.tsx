"use client";

import Image from "next/image";
import { Suspense, use, useRef, useState, useTransition } from "react";
import { sair, salvarCidade, salvarTime } from "@/app/acoes";
import type { OpcaoTime } from "@/lib/espn";
import { simples } from "@/lib/estados";
import type { Cidade, OrigemCidade, TimeEscolhido } from "@/lib/preferencias";
import { ID_CONFIGURACOES } from "./AbrirConfiguracoes";
import { BuscaCidade } from "./BuscaCidade";

const nomeCompleto = (c: Cidade) => (c.uf ? `${c.nome}, ${c.uf}` : c.nome);

const ORIGEM: Record<OrigemCidade, string> = {
  escolhida: "",
  internet: "Estimada pela sua internet. Se não for a sua, corrija aqui.",
  padrao: "Cidade padrão. Escolha a sua.",
};

const duasCasas = (n: number) => Math.round(n * 100) / 100;

/** Posição do aparelho e o nome da cidade onde ele está. */
async function localizar(): Promise<Cidade> {
  const { coords } = await new Promise<GeolocationPosition>((ok, falha) =>
    navigator.geolocation.getCurrentPosition(ok, falha, {
      timeout: 10_000,
      maximumAge: 600_000,
    }),
  );
  // Arredonda antes de sair do aparelho: 1 km basta para achar a cidade
  const lat = duasCasas(coords.latitude);
  const lon = duasCasas(coords.longitude);
  const res = await fetch(
    "https://api.bigdatacloud.net/data/reverse-geocode-client" +
      `?latitude=${lat}&longitude=${lon}&localityLanguage=pt`,
    { signal: AbortSignal.timeout(10_000) },
  );
  if (!res.ok) throw new Error(String(res.status));
  const r = (await res.json()) as {
    city?: string;
    locality?: string;
    principalSubdivisionCode?: string;
  };
  const nome = r.city || r.locality;
  if (!nome) throw new Error("sem cidade");
  return {
    nome,
    uf: r.principalSubdivisionCode?.match(/^BR-(\w{2})$/)?.[1] ?? "",
    lat,
    lon,
    fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

function motivo(erro: unknown) {
  if (erro instanceof GeolocationPositionError && erro.code === 1) {
    return "O navegador não liberou a sua localização. Pesquise a cidade abaixo.";
  }
  return "Não deu para achar a sua localização. Pesquise a cidade abaixo.";
}

function ListaTimes({
  times,
  atual,
  ocupado,
  aoEscolher,
}: {
  times: Promise<OpcaoTime[]>;
  atual: TimeEscolhido | undefined;
  ocupado: boolean;
  aoEscolher: (t: TimeEscolhido) => void;
}) {
  const todos = use(times);
  const [busca, setBusca] = useState("");
  const filtrados = todos.filter((t) => simples(t.nome).includes(simples(busca)));

  if (todos.length === 0) {
    return <p className="aviso">A lista de times não respondeu. Tente mais tarde.</p>;
  }
  return (
    <div>
      <label htmlFor="busca-time">Pesquisar time</label>
      <input
        id="busca-time"
        type="search"
        autoComplete="off"
        placeholder="Grêmio"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <ul className="opcoes times">
        {filtrados.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              aria-pressed={t.id === atual?.id}
              disabled={ocupado}
              onClick={() => aoEscolher({ id: t.id, nome: t.nome })}
            >
              <Image
                src={`https://a.espncdn.com/i/teamlogos/soccer/500/${t.id}.png`}
                alt=""
                width={20}
                height={20}
                loading="lazy"
                unoptimized
              />
              <span>{t.nome}</span>
              {t.divisao && <span className="suave">{t.divisao}</span>}
            </button>
          </li>
        ))}
        {filtrados.length === 0 && (
          <li className="suave">Nenhum time com esse nome na lista da ESPN.</li>
        )}
      </ul>
    </div>
  );
}

export function Configuracoes({
  cidade,
  origem,
  time,
  times,
  email,
  loginDisponivel,
}: {
  cidade: Cidade;
  origem: OrigemCidade;
  time: TimeEscolhido | undefined;
  times: Promise<OpcaoTime[]>;
  email: string | null;
  loginDisponivel: boolean;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [ocupado, iniciar] = useTransition();
  const [recado, setRecado] = useState<{ tom: "suave" | "aviso"; texto: string }>();

  const executar = (acao: () => Promise<boolean>, pronto: string) =>
    iniciar(async () => {
      try {
        setRecado(
          (await acao())
            ? { tom: "suave", texto: pronto }
            : { tom: "aviso", texto: "Não deu para salvar. Tente de novo." },
        );
      } catch {
        setRecado({ tom: "aviso", texto: "Sem conexão. Tente de novo." });
      }
    });

  const escolherCidade = (c: Cidade) =>
    executar(() => salvarCidade(c), `Cidade salva: ${nomeCompleto(c)}.`);

  const usarLocalizacao = () => {
    setRecado({ tom: "suave", texto: "Procurando a sua cidade." });
    iniciar(async () => {
      try {
        const c = await localizar();
        const salvou = await salvarCidade(c);
        setRecado(
          salvou
            ? {
                tom: "suave",
                texto: `Cidade salva: ${nomeCompleto(c)}. Se não for essa, pesquise abaixo.`,
              }
            : { tom: "aviso", texto: "Não deu para salvar. Tente de novo." },
        );
      } catch (erro) {
        setRecado({ tom: "aviso", texto: motivo(erro) });
      }
    });
  };

  return (
    <dialog
      ref={modal}
      id={ID_CONFIGURACOES}
      aria-labelledby="titulo-configuracoes"
      onClick={(e) => {
        // O clique só cai no próprio dialog quando é fora do conteúdo
        if (e.target === modal.current) modal.current?.close();
      }}
      onClose={() => setRecado(undefined)}
    >
      <div className="modal">
        <header>
          <h2 id="titulo-configuracoes">Configurações</h2>
          <button type="button" className="acao" onClick={() => modal.current?.close()}>
            Fechar
          </button>
        </header>

        <p role="status" className={`recado ${recado?.tom ?? ""}`}>
          {recado?.texto}
        </p>

        <section>
          <h3>Cidade: {nomeCompleto(cidade)}</h3>
          {ORIGEM[origem] && <p className="suave">{ORIGEM[origem]}</p>}
          <button
            type="button"
            className="botao"
            disabled={ocupado}
            onClick={usarLocalizacao}
          >
            Usar minha localização
          </button>
          <BuscaCidade ocupado={ocupado} aoEscolher={escolherCidade} />
        </section>

        <section>
          <h3>Time do coração: {time?.nome ?? "nenhum"}</h3>
          <Suspense fallback={<p className="suave">Carregando os times</p>}>
            <ListaTimes
              times={times}
              atual={time}
              ocupado={ocupado}
              aoEscolher={(t) => executar(() => salvarTime(t), `Time salvo: ${t.nome}.`)}
            />
          </Suspense>
          {time && (
            <button
              type="button"
              className="acao"
              disabled={ocupado}
              onClick={() => executar(() => salvarTime(null), "Time removido.")}
            >
              Remover time
            </button>
          )}
        </section>

        {loginDisponivel && (
          <section>
            <h3>Conta Google</h3>
            {email === null ? (
              <a className="botao" href="/api/auth/entrar">
                Entrar com Google
              </a>
            ) : (
              <>
                <p className="suave quebra">Conectado como {email || "sua conta"}</p>
                <button
                  type="button"
                  className="acao"
                  disabled={ocupado}
                  onClick={() =>
                    executar(async () => {
                      await sair();
                      return true;
                    }, "Você saiu, e o acesso à agenda foi retirado.")
                  }
                >
                  Sair
                </button>
              </>
            )}
          </section>
        )}

        <p className="suave fontes">
          Dados de <a href="https://open-meteo.com/">Open-Meteo</a>,{" "}
          <a href="https://www.bigdatacloud.com/">BigDataCloud</a>,{" "}
          <a href="https://docs.awesomeapi.com.br/">AwesomeAPI</a>,{" "}
          <a href="https://frankfurter.dev/">Frankfurter</a>, Coinbase,{" "}
          <a href="https://brasilapi.com.br/">BrasilAPI</a> e{" "}
          <a href="https://www.espn.com.br/">ESPN</a>.{" "}
          <a href="/privacidade">Privacidade</a>
        </p>
      </div>
    </dialog>
  );
}
