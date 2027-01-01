import type { Ceu } from "@/lib/clima";

const NUVEM =
  "M14 36h21.5a7.9 7.9 0 0 0 1.1-15.7A11.6 11.6 0 0 0 14.3 18.5 8.8 8.8 0 0 0 14 36Z";

const RAIOS = [0, 45, 90, 135, 180, 225, 270, 315];

function Sol({ x = 24, y = 24, r = 8.5 }: { x?: number; y?: number; r?: number }) {
  return (
    <g className="sol" transform={`translate(${x} ${y})`}>
      <circle r={r} />
      <g className="raios">
        {RAIOS.map((a) => (
          <path key={a} d={`M0 ${-(r + 4)}V${-(r + 8)}`} transform={`rotate(${a})`} />
        ))}
      </g>
    </g>
  );
}

function Lua({ transform }: { transform?: string }) {
  return (
    <path
      className="lua"
      d="M38 28.5A15 15 0 1 1 20.5 10A12 12 0 0 0 38 28.5Z"
      transform={transform}
    />
  );
}

/** `xs` são as posições das gotas ou flocos, da esquerda para a direita. */
function Gotas({ xs, altura }: { xs: number[]; altura: number }) {
  return (
    <g className="gotas">
      {xs.map((x, i) => (
        <path
          key={x}
          d={`M${x} 35.5l${-altura * 0.3} ${altura}`}
          style={{ animationDelay: `${-i * 0.45}s` }}
        />
      ))}
    </g>
  );
}

const nuvem = (classe = "") => (
  <path className={`nuvem ${classe}`} d={NUVEM} />
);
const nuvemAlta = (classe = "") => (
  <g transform="translate(0 -6)">{nuvem(classe)}</g>
);

const DESENHO: Record<Ceu, (dia: boolean) => React.ReactNode> = {
  limpo: (dia) => (dia ? <Sol /> : <Lua />),
  parcial: (dia) => (
    <>
      {dia ? (
        <Sol x={32} y={17} r={7} />
      ) : (
        <Lua transform="translate(15 -3) scale(.72)" />
      )}
      <g transform="translate(-3 4)">{nuvem()}</g>
    </>
  ),
  nublado: () => (
    <>
      <g transform="translate(15 1) scale(.72)">{nuvem("fundo")}</g>
      <g transform="translate(-3 4)">{nuvem()}</g>
    </>
  ),
  neblina: () => (
    <>
      {nuvemAlta()}
      <path className="nevoa" d="M9 36h26M15 42h24" />
    </>
  ),
  garoa: () => (
    <>
      {nuvemAlta()}
      <Gotas xs={[17, 26, 35]} altura={4} />
    </>
  ),
  chuva: () => (
    <>
      {nuvemAlta()}
      <Gotas xs={[15, 22, 29, 36]} altura={8} />
    </>
  ),
  neve: () => (
    <>
      {nuvemAlta()}
      <g className="flocos">
        {[15, 25, 35].map((x, i) => (
          <circle
            key={x}
            cx={x}
            cy={i % 2 ? 42 : 37}
            r={1.8}
            style={{ animationDelay: `${-i * 0.9}s` }}
          />
        ))}
      </g>
    </>
  ),
  temporal: () => (
    <>
      <Gotas xs={[14, 37]} altura={8} />
      {nuvemAlta("carregada")}
      <path className="raio" d="M26.5 25 19 36h5.5L22 45l9-12.5h-5.8l3.3-7.5Z" />
    </>
  ),
};

/** Decorativo: a palavra que descreve o tempo está sempre ao lado. */
export function IconeTempo({
  ceu,
  dia = true,
  vivo = false,
}: {
  ceu: Ceu;
  dia?: boolean;
  /** Com movimento. Só para o tempo de agora. */
  vivo?: boolean;
}) {
  return (
    <svg
      className={`icone-tempo${vivo ? " vivo" : ""}`}
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      {DESENHO[ceu](dia)}
    </svg>
  );
}
