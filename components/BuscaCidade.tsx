"use client";

import { useEffect, useState, type RefObject } from "react";
import { paraUf } from "@/lib/estados";
import type { Cidade } from "@/lib/preferencias";

type Local = {
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  admin1?: string;
  feature_code?: string;
};

async function pesquisar(nome: string, uf: string, signal: AbortSignal) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: nome,
    count: "40",
    language: "pt",
    countryCode: "BR",
  }).toString();
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(String(res.status));
  const { results = [] } = (await res.json()) as { results?: Local[] };

  const unicas = new Map<string, Cidade>();
  for (const l of results) {
    const estado = paraUf(l.admin1 ?? "");
    // PPL são localidades; PPLX são bairros
    if (!l.feature_code?.startsWith("PPL") || l.feature_code === "PPLX") continue;
    if (!estado || (uf && estado !== uf)) continue;
    const chave = `${l.name}, ${estado}`;
    if (!unicas.has(chave)) {
      unicas.set(chave, {
        nome: l.name,
        uf: estado,
        lat: l.latitude,
        lon: l.longitude,
        fuso: l.timezone,
      });
    }
  }
  return [...unicas.values()].slice(0, 5);
}

/** "Santa Maria, RS", "santa maria rs" e "Santa Maria - Rio Grande do Sul". */
function separarEstado(texto: string) {
  const m =
    texto.match(/^(.+?)\s*(?:,|\/|\s-)\s*(.+)$/) ?? texto.match(/^(.+)\s(\S{2})$/);
  const uf = m ? paraUf(m[2]) : "";
  return uf && m ? { nome: m[1].trim(), uf } : { nome: texto, uf: "" };
}

async function buscar(texto: string, signal: AbortSignal) {
  const { nome, uf } = separarEstado(texto);
  const achadas = await pesquisar(nome, uf, signal);
  // "Barra do Pi" ainda está sendo digitado; não é Piauí
  return achadas.length === 0 && uf ? pesquisar(texto, "", signal) : achadas;
}

type Resultado = { texto: string; cidades: Cidade[] | "erro" };

/** Campo de busca e, no espaço de baixo, os resultados ou o conteúdo inicial. */
export function BuscaCidade({
  campo,
  ocupado,
  aoEscolher,
  children,
}: {
  campo: RefObject<HTMLInputElement | null>;
  ocupado: boolean;
  aoEscolher: (c: Cidade) => void;
  children: React.ReactNode;
}) {
  const [digitado, setDigitado] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const texto = digitado.trim();
  const curto = texto.length < 3;

  useEffect(() => {
    if (curto) return;
    const controle = new AbortController();
    const espera = setTimeout(async () => {
      try {
        setResultado({ texto, cidades: await buscar(texto, controle.signal) });
      } catch {
        if (!controle.signal.aborted) setResultado({ texto, cidades: "erro" });
      }
    }, 300);
    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [texto, curto]);

  const atual = !curto && resultado?.texto === texto ? resultado.cidades : null;

  return (
    <>
      <input
        ref={campo}
        type="search"
        aria-label="Pesquisar cidade e estado"
        autoComplete="off"
        placeholder="Cidade e estado"
        value={digitado}
        onChange={(e) => setDigitado(e.target.value)}
      />
      <div className="escolha" aria-live="polite">
        {curto && children}
        {!curto && atual === null && <p className="suave">Pesquisando</p>}
        {atual === "erro" && (
          <p className="aviso">A busca não respondeu. Tente de novo em instantes.</p>
        )}
        {Array.isArray(atual) &&
          (atual.length === 0 ? (
            <p className="suave">Nenhuma cidade com esse nome. Confira a grafia.</p>
          ) : (
            <ul className="opcoes">
              {atual.map((c) => (
                <li key={`${c.nome}-${c.uf}`}>
                  <button type="button" disabled={ocupado} onClick={() => aoEscolher(c)}>
                    {c.nome}, {c.uf}
                  </button>
                </li>
              ))}
            </ul>
          ))}
      </div>
    </>
  );
}
