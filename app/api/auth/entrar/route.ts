import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  clienteGoogle,
  ESCOPO_AGENDA,
  gravarIda,
  loginDisponivel,
} from "@/lib/sessao";

/** Manda a pessoa para a tela de permissão do Google. */
export async function GET(req: NextRequest) {
  if (!loginDisponivel()) {
    return NextResponse.redirect(new URL("/?login=erro", req.nextUrl.origin));
  }

  const state = randomBytes(32).toString("base64url");
  const verificador = randomBytes(32).toString("base64url");
  await gravarIda({ state, verificador });

  const retorno = new URL("/api/auth/retorno", req.nextUrl.origin).href;
  const url = new URL(
    clienteGoogle(retorno).generateAuthUrl({
      scope: ["openid", "email", ESCOPO_AGENDA],
      access_type: "offline", // sem isto o acesso dura só uma hora
      prompt: "consent select_account",
      state,
    }),
  );
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set(
    "code_challenge",
    createHash("sha256").update(verificador).digest("base64url"),
  );
  return NextResponse.redirect(url);
}
