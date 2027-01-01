"use server";

import {
  gravarPreferencias,
  validarCidade,
  validarTime,
  validarTimeNba,
  type Cidade,
  type TimeEscolhido,
  type TimeNba,
} from "@/lib/preferencias";
import { apagarSessao, clienteGoogle, lerSessao } from "@/lib/sessao";

export async function salvarCidade(cidade: Cidade) {
  const valida = validarCidade(cidade);
  if (!valida) return false;
  await gravarPreferencias({ cidade: valida });
  return true;
}

export async function salvarTime(time: TimeEscolhido | null) {
  const valido = time === null ? undefined : validarTime(time);
  if (time !== null && !valido) return false;
  await gravarPreferencias({ time: valido });
  return true;
}

export async function salvarTimeNba(time: TimeNba | null) {
  const valido = time === null ? undefined : validarTimeNba(time);
  if (time !== null && !valido) return false;
  await gravarPreferencias({ nba: valido });
  return true;
}

export async function sair() {
  const sessao = await lerSessao();
  await apagarSessao();
  if (!sessao) return;
  try {
    // Além de sair, retira o acesso do Dayglass na conta Google
    await clienteGoogle().revokeToken(sessao.refresh);
  } catch {
    // Já revogado, ou Google fora do ar: a sessão local acabou de qualquer forma
  }
}
