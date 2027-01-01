"use client";

import { Suspense, useEffect, useRef, useState, useTransition } from "react";
import { sair, salvarCidade, salvarTime, salvarTimeNba } from "@/app/acoes";
import { escudoFutebol, escudoNba } from "@/lib/escudos";
import type { OpcaoTime } from "@/lib/espn";
import type {
  Cidade,
  OrigemCidade,
  TimeEscolhido,
  TimeNba,
} from "@/lib/preferencias";
import { EVENTO_VISTA, ID_CONFIGURACOES, type Vista } from "./AbrirConfiguracoes";
import { BuscaCidade } from "./BuscaCidade";
import { BuscaTime, Escudo } from "./BuscaTime";

const nomeCompleto = (c: Cidade) => (c.uf ? `${c.nome}, ${c.uf}` : c.nome);

const ORIGEM: Record<OrigemCidade, string> = {
  escolhida: "",
  internet: "Estimada pela sua internet",
  padrao: "Cidade padrão",
};

const TITULO: Record<Vista, string> = {
  inicio: "Configurações",
  cidade: "Sua cidade",
  time: "Time de futebol",
  nba: "Time da NBA",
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
    return "O navegador não liberou a sua localização. Pesquise a cidade acima.";
  }
  return "Não deu para achar a sua localização. Pesquise a cidade acima.";
}

function Linha({
  rotulo,
  valor,
  nota,
  icone,
  children,
}: {
  rotulo: string;
  valor: string;
  nota?: string;
  icone?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="linha">
      <div>
        <p className="suave">{rotulo}</p>
        <p className="valor">
          {icone}
          <span>{valor}</span>
        </p>
        {nota && <p className="suave nota">{nota}</p>}
      </div>
      <div className="acoes">{children}</div>
    </div>
  );
}

export function Configuracoes({
  cidade,
  origem,
  time,
  times,
  nba,
  timesNba,
  email,
  loginDisponivel,
}: {
  cidade: Cidade;
  origem: OrigemCidade;
  time: TimeEscolhido | undefined;
  times: Promise<OpcaoTime[]>;
  nba: TimeNba | undefined;
  timesNba: Promise<OpcaoTime[]>;
  email: string | null;
  loginDisponivel: boolean;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const [vista, setVista] = useState<Vista>("inicio");
  const [ocupado, iniciar] = useTransition();
  const [recado, setRecado] = useState<{ tom: "suave" | "aviso"; texto: string }>();

  const irPara = (v: Vista) => {
    setRecado(undefined);
    setVista(v);
  };

  useEffect(() => {
    const el = modal.current;
    const aoAbrir = (e: Event) => irPara((e as CustomEvent<Vista>).detail);
    el?.addEventListener(EVENTO_VISTA, aoAbrir);
    return () => el?.removeEventListener(EVENTO_VISTA, aoAbrir);
  }, []);

  // Com mouse e teclado, já dá para digitar. No toque, o teclado cobriria a tela.
  useEffect(() => {
    if (matchMedia("(pointer: fine)").matches) campo.current?.focus();
  }, [vista]);

  /** Roda a ação, volta ao início se deu certo e diz o que aconteceu. */
  const executar = (
    acao: () => Promise<string | false>,
    seFalhar: (erro: unknown) => string = () => "Sem conexão. Tente de novo.",
  ) =>
    iniciar(async () => {
      try {
        const pronto = await acao();
        if (pronto) {
          setVista("inicio");
          setRecado({ tom: "suave", texto: pronto });
        } else {
          setRecado({ tom: "aviso", texto: "Não deu para salvar. Tente de novo." });
        }
      } catch (erro) {
        setRecado({ tom: "aviso", texto: seFalhar(erro) });
      }
    });

  const escolherCidade = (c: Cidade) =>
    executar(async () => (await salvarCidade(c)) && "Cidade salva.");

  const usarLocalizacao = () => {
    setRecado({ tom: "suave", texto: "Procurando a sua cidade." });
    executar(async () => {
      const c = await localizar();
      return (await salvarCidade(c)) && "Cidade salva. Se não for essa, troque.";
    }, motivo);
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
    >
      <div className="modal">
        <header>
          <h2 id="titulo-configuracoes">{TITULO[vista]}</h2>
          {vista !== "inicio" && (
            <button type="button" className="acao" onClick={() => irPara("inicio")}>
              Voltar
            </button>
          )}
          <button type="button" className="acao" onClick={() => modal.current?.close()}>
            Fechar
          </button>
        </header>

        {vista === "inicio" && (
          <div className="linhas">
            <Linha rotulo="Cidade" valor={nomeCompleto(cidade)} nota={ORIGEM[origem]}>
              <button type="button" className="acao" onClick={() => irPara("cidade")}>
                Trocar
              </button>
            </Linha>

            <Linha
              rotulo="Time de futebol"
              valor={time?.nome ?? "Nenhum"}
              icone={time && <Escudo src={escudoFutebol(time)} />}
            >
              {time && (
                <button
                  type="button"
                  className="acao"
                  disabled={ocupado}
                  onClick={() =>
                    executar(async () => (await salvarTime(null)) && "Time removido.")
                  }
                >
                  Remover
                </button>
              )}
              <button type="button" className="acao" onClick={() => irPara("time")}>
                {time ? "Trocar" : "Escolher"}
              </button>
            </Linha>

            <Linha
              rotulo="Time da NBA"
              valor={nba?.nome ?? "Nenhum"}
              icone={nba && <Escudo src={escudoNba(nba)} />}
            >
              {nba && (
                <button
                  type="button"
                  className="acao"
                  disabled={ocupado}
                  onClick={() =>
                    executar(
                      async () => (await salvarTimeNba(null)) && "Time removido.",
                    )
                  }
                >
                  Remover
                </button>
              )}
              <button type="button" className="acao" onClick={() => irPara("nba")}>
                {nba ? "Trocar" : "Escolher"}
              </button>
            </Linha>

            {loginDisponivel && (
              <Linha
                rotulo="Conta Google"
                valor={email === null ? "Não conectada" : email || "Conectada"}
              >
                {email === null ? (
                  <a className="acao" href="/api/auth/entrar">
                    Entrar
                  </a>
                ) : (
                  <button
                    type="button"
                    className="acao"
                    disabled={ocupado}
                    onClick={() =>
                      executar(async () => {
                        await sair();
                        return "Você saiu, e o acesso à agenda foi retirado.";
                      })
                    }
                  >
                    Sair
                  </button>
                )}
              </Linha>
            )}
          </div>
        )}

        {vista === "cidade" && (
          <BuscaCidade campo={campo} ocupado={ocupado} aoEscolher={escolherCidade}>
            <button
              type="button"
              className="botao"
              disabled={ocupado}
              onClick={usarLocalizacao}
            >
              Usar minha localização
            </button>
            <p className="suave">
              Ou pesquise acima. Com o estado fica mais certeiro: Santa Maria, RS.
            </p>
          </BuscaCidade>
        )}

        {vista === "time" && (
          <Suspense fallback={<p className="suave">Carregando os times</p>}>
            <BuscaTime
              campo={campo}
              times={times}
              atual={time?.id}
              dica="Outro time"
              ocupado={ocupado}
              aoEscolher={({ id, nome }) =>
                executar(async () => (await salvarTime({ id, nome })) && "Time salvo.")
              }
            />
          </Suspense>
        )}

        {vista === "nba" && (
          <Suspense fallback={<p className="suave">Carregando os times</p>}>
            <BuscaTime
              campo={campo}
              times={timesNba}
              atual={nba?.id}
              dica="Pesquisar time"
              ocupado={ocupado}
              aoEscolher={({ id, apelido, sigla }) =>
                executar(
                  async () =>
                    (await salvarTimeNba({ id, nome: apelido, sigla })) &&
                    "Time salvo.",
                )
              }
            />
          </Suspense>
        )}

        <p role="status" className={`recado ${recado?.tom ?? ""}`}>
          {recado?.texto}
        </p>

        {vista === "inicio" && (
          <p className="suave fontes">
            Dados: <a href="https://open-meteo.com/">Open-Meteo</a>,{" "}
            <a href="https://www.bigdatacloud.com/">BigDataCloud</a>,{" "}
            <a href="https://docs.awesomeapi.com.br/">AwesomeAPI</a>,{" "}
            <a href="https://frankfurter.dev/">Frankfurter</a>, Coinbase,{" "}
            <a href="https://brasilapi.com.br/">BrasilAPI</a> e{" "}
            <a href="https://www.espn.com.br/">ESPN</a>.{" "}
            <a href="/privacidade">Privacidade</a>
          </p>
        )}
      </div>
    </dialog>
  );
}
