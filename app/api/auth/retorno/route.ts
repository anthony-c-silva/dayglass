import { NextResponse, type NextRequest } from "next/server";
import { decodeJwt } from "jose";
import {
  clienteGoogle,
  consumirIda,
  ESCOPO_AGENDA,
  gravarSessao,
} from "@/lib/sessao";

/** O Google devolve a pessoa aqui, com um código que vale uma vez. */
export async function GET(req: NextRequest) {
  const voltar = (login?: "erro" | "negado" | "sem-permissao") =>
    NextResponse.redirect(
      new URL(login ? `/?login=${login}` : "/", req.nextUrl.origin),
    );

  const ida = await consumirIda();
  const { searchParams } = req.nextUrl;
  const code = searchParams.get("code");

  // Sem a ida correspondente, o pedido não partiu deste navegador
  if (!ida || searchParams.get("state") !== ida.state) return voltar("erro");
  if (searchParams.get("error") === "access_denied") return voltar("negado");
  if (!code) return voltar("erro");

  try {
    const retorno = new URL("/api/auth/retorno", req.nextUrl.origin).href;
    const { tokens } = await clienteGoogle(retorno).getToken({
      code,
      codeVerifier: ida.verificador,
    });
    // A pessoa pode desmarcar a agenda na tela do Google e continuar
    if (!tokens.scope?.split(" ").includes(ESCOPO_AGENDA)) {
      return voltar("sem-permissao");
    }
    if (!tokens.refresh_token || !tokens.id_token) return voltar("erro");

    // O id_token veio direto do Google por HTTPS; aqui só serve para exibir
    const { email } = decodeJwt(tokens.id_token);
    await gravarSessao({
      refresh: tokens.refresh_token,
      email: typeof email === "string" ? email : "",
    });
    return voltar();
  } catch (erro) {
    console.error("[login]", erro instanceof Error ? erro.message : "falhou");
    return voltar("erro");
  }
}
