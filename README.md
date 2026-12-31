# Dayglass

O dia inteiro numa tela só, sem rolagem: relógio, clima, Google Agenda, feriados, cotações, jogos do Grêmio e NBA. Os blocos são de vidro, sobre um céu que muda de cor com a hora.

Feito com Next.js, React e TypeScript, sem biblioteca de interface: a grade se adapta do celular à TV 4K só com CSS.

## Rodar

Precisa do Node 20.9 ou mais novo.

```
npm install
npm run dev
```

Abra http://localhost:3000. Só a agenda precisa de configuração; o resto funciona sem chave.

## Conectar a Google Agenda

1. No [Google Cloud Console](https://console.cloud.google.com), crie um projeto e ative a **Google Calendar API**.
2. Em **IAM e administrador > Contas de serviço**, crie uma conta e gere uma chave JSON.
3. No Google Agenda, abra as configurações da sua agenda e compartilhe com o e-mail da conta de serviço (`...@...iam.gserviceaccount.com`), com permissão de ver todos os detalhes.
4. Copie `.env.example` para `.env.local` e preencha:

```
GOOGLE_CLIENT_EMAIL=valor de client_email no JSON
GOOGLE_PRIVATE_KEY="valor de private_key no JSON, com os \n"
GOOGLE_CALENDAR_ID=seu Gmail
```

5. Reinicie o `npm run dev`.

O `.env.local` e o JSON da chave não devem ir para o Git. O `.gitignore` já cobre o `.env.local`; guarde o JSON fora desta pasta.

## De onde vêm os dados

| Bloco | Fonte | Atualiza a cada |
|---|---|---|
| Clima | Open-Meteo | 15 min |
| Agenda | Google Calendar API | 1 min |
| Feriados | BrasilAPI (nacionais) + 20 de setembro | 1 dia |
| Cotações | AwesomeAPI | 10 min |
| Grêmio e NBA | ESPN | 1 min (placar do dia), 1 h (calendário do Grêmio) |

A API da ESPN não é oficial: não pede chave, mas pode mudar sem aviso. Se mudar, só os blocos de jogos param, e o ajuste fica em `lib/espn.ts`.

## Como cabe em qualquer tela

A página nunca rola. A grade tem três arranjos, escolhidos pela proporção da tela: 2 colunas em pé, 3 quase quadrada e 4 larga. Todas as medidas são em `rem`, e o `rem` cresce com a largura e a altura da tela, até o mínimo de 11px. Dali para baixo, cada bloco se compacta sozinho (container queries).

Se houver mais compromissos ou jogos do que cabem, só aquela lista rola, por dentro do bloco. As regras estão comentadas em `app/globals.css`.

## Onde mexer

- Cidade do clima: `lib/clima.ts`
- Moedas: `lib/cotacoes.ts`
- Competições do Grêmio: `COMPETICOES` em `lib/espn.ts`
- Feriados locais: `lib/feriados.ts`
- Cores, vidro, céu e grade: `app/globals.css`

## Antes de publicar

O painel não tem login. Publicado do jeito que está, qualquer pessoa com o endereço vê a sua agenda.
