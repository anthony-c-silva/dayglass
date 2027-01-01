# Dayglass

O dia inteiro numa tela só, sem rolagem: relógio, clima, Google Agenda, feriados, cotações, futebol e NBA. Os blocos são de vidro, sobre um céu que muda de cor com a hora.

Cada pessoa entra com a própria conta Google, escolhe a cidade e os times de futebol e da NBA, e o painel se ajusta: clima, fuso horário, feriado estadual, jogos e resultados.

Feito com Next.js, React e TypeScript, sem biblioteca de interface e sem banco de dados.

## Rodar

Precisa do Node 20.9 ou mais novo.

```
npm install
npm run dev
```

Abra http://localhost:3000. Só o login com Google precisa de configuração; o resto funciona sem chave.

## Ligar o login com Google

1. No [Google Cloud Console](https://console.cloud.google.com), crie um projeto e ative a **Google Calendar API**.
2. Em **Google Auth Platform**, preencha o nome do app e o seu e-mail, e escolha o público **Externo**. Como página inicial use `https://SEU-SITE`, e como política de privacidade, `https://SEU-SITE/privacidade`.
3. Em **Acesso a dados**, adicione os escopos `openid`, `email` e `https://www.googleapis.com/auth/calendar.events.readonly`.
4. Em **Clientes**, crie um cliente do tipo **Aplicativo da Web** com estes URIs de redirecionamento autorizados:

```
http://localhost:3000/api/auth/retorno
https://SEU-SITE/api/auth/retorno
```

5. Copie `.env.example` para `.env.local` e preencha. Na Vercel, ponha as mesmas três variáveis em **Settings > Environment Variables** e publique de novo.
6. Em **Público-alvo**, clique em **Publicar app**. No status "Testing", só entra quem está na lista de testes, e o acesso vence a cada 7 dias.

Sem a verificação do Google, o app aceita até 100 pessoas, e cada uma passa por um aviso de "app não verificado". O login não funciona nos endereços de preview da Vercel, porque eles não estão na lista de redirecionamento.

## Como a agenda fica protegida

- O acesso é só de leitura, e só os compromissos de hoje da agenda principal são lidos.
- A autorização fica num cookie criptografado (AES-256-GCM), que o JavaScript da página não lê. O servidor não guarda nada.
- A ida ao Google usa `state` e PKCE, e a volta vale uma vez só.
- "Sair" apaga o cookie e retira o acesso na conta Google.
- Trocar o `SESSION_SECRET` desconecta todo mundo.

O código está em `lib/sessao.ts`, `lib/agenda.ts` e `app/api/auth`.

## De onde vêm os dados

| Bloco | Fonte | Atualiza a cada |
|---|---|---|
| Clima e busca de cidade | Open-Meteo | 15 min |
| Cidade pela localização | BigDataCloud, chamada do navegador | ao clicar |
| Cidade na primeira visita | Cabeçalhos de IP da Vercel | cada visita |
| Agenda | Google Calendar API | 1 min |
| Feriados | BrasilAPI (nacionais) + tabela de estaduais | 1 dia |
| Cotações | AwesomeAPI; na falta dela, Frankfurter (dólar e euro do dia útil anterior) e Coinbase (bitcoin) | 10 min |
| Futebol e NBA | ESPN | 1 min (placar do dia), 1 h (calendário e resultados do time) |

Sem chave, a AwesomeAPI recusa chamadas da Vercel, e o painel usa a reserva. Para ter a cotação do momento, crie uma chave gratuita e ponha em `AWESOMEAPI_TOKEN`.

A API da ESPN não é oficial: não pede chave, mas pode mudar sem aviso. Se mudar, só os blocos de jogos param, e o ajuste fica em `lib/espn.ts`.

## Como cabe em qualquer tela

A página nunca rola. A grade tem três arranjos, escolhidos pela proporção da tela: 2 colunas em pé, 3 quase quadrada e 4 larga. Todas as medidas são em `rem`, e o `rem` cresce com a largura e a altura da tela, até o mínimo de 11px. Dali para baixo, cada bloco se compacta sozinho (container queries).

Se houver mais compromissos ou jogos do que cabem, só aquela lista rola, por dentro do bloco. As regras estão comentadas em `app/globals.css`.

## Onde mexer

- Cidade padrão, usada fora da Vercel: `lib/preferencias.ts`
- Moedas: `lib/cotacoes.ts`
- Nomes das competições e divisões dos times: `lib/espn.ts`
- Feriados estaduais: `lib/feriados.ts`
- Cores, vidro, céu e grade: `app/globals.css`
