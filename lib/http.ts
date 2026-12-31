/** GET em JSON com cache do Next por `segundos`. */
export async function getJson<T>(url: string, segundos: number): Promise<T> {
  const res = await fetch(url, {
    next: { revalidate: segundos },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`${res.status} em ${new URL(url).hostname}`);
  return res.json() as Promise<T>;
}

/** Uma API fora do ar derruba só o próprio bloco, não a página. */
export async function tentar<T>(promessa: Promise<T>): Promise<T | null> {
  try {
    return await promessa;
  } catch (erro) {
    console.error("[painel]", erro instanceof Error ? erro.message : erro);
    return null;
  }
}
