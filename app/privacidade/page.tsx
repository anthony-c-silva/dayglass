import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacidade | Dayglass" };

export default function Privacidade() {
  return (
    <main className="texto">
      <h1>Privacidade no Dayglass</h1>
      <p>
        O Dayglass é um projeto pessoal, de código aberto e sem fins comerciais. Ele
        não tem banco de dados, anúncios nem rastreadores.
      </p>

      <h2>Google Agenda</h2>
      <p>
        Se você entrar com a sua conta Google, o Dayglass recebe o seu e-mail e a
        permissão de ler os eventos da sua agenda. Ele lê só os compromissos de hoje
        da agenda principal, para mostrar a você, e não cria, altera nem apaga nada.
      </p>
      <p>
        Os compromissos passam pelo servidor apenas para montar a sua página e não são
        guardados. A autorização fica num cookie criptografado no seu navegador, por
        até seis meses. Os dados do Google não são vendidos, usados em anúncios nem
        repassados a terceiros.
      </p>
      <p>
        Para encerrar, abra Configurações e clique em Sair: o cookie é apagado e o
        acesso é retirado. Você também pode retirar o acesso na{" "}
        <a href="https://myaccount.google.com/connections">página da sua conta Google</a>.
      </p>

      <h2>Cidade e time</h2>
      <p>
        Na primeira visita, a cidade é estimada pelo endereço de internet. A
        localização do aparelho só é lida se você clicar em Usar minha localização e
        permitir. Ela é arredondada para cerca de 1 km e enviada à BigDataCloud, que
        devolve o nome da cidade, e à Open-Meteo, que devolve o clima. A cidade e os
        times escolhidos ficam num cookie no seu navegador.
      </p>

      <h2>Contato</h2>
      <p>
        Dúvidas e pedidos:{" "}
        <a href="https://github.com/anthony-c-silva/dayglass/issues">
          página do projeto no GitHub
        </a>
        .
      </p>
      <p>
        <Link href="/">Voltar ao painel</Link>
      </p>
    </main>
  );
}
