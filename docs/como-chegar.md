# Liga! · LoGaliZa

O jogo abre em [logaliza.vercel.app/liga/](https://logaliza.vercel.app/liga/).
As ligações antigas com `/como-chegar/` redirecionam para `/liga/` e mantêm a rota e a data da partida.
O Vite compila a Logaliza, «Liga!» e «Desafio» no mesmo domínio. Os três jogos usam o cliente de
`src/lib/supabase.ts`, o perfil e o login da Logaliza. O símbolo da Logaliza
volta ao jogo original. O regresso da autenticação aceita apenas o percurso
local, a rota e a data, durante 30 minutos, no mesmo separador.

O marcador de Liga! mostra os passos até à comarca atual, as pistas e os erros. Se umha comarca isolada se ligar ao caminho, deixa de contar como erro. O mínimo só se revela no fim.

Cada jogo mantém a sua classificação. A página nova desativa a importação
de partidas de convidado e a sincronização de estatísticas do jogo original.
O campeonato usa a chave de `public.user_profiles`. As tabelas `daily_results`
e `user_stats` e as funções do campeonato da Logaliza ficam intactas.

## Ativação

A migração `20261215085740` foi aplicada na Logaliza a 15 de dezembro de 2026.
A pré-temporada de dezembro tem pontuação e classificação próprias. A primeira
temporada completa começa a 1 de janeiro de 2027, à meia-noite na Galiza.
Os passos de instalação abaixo servem para um novo ambiente.

1. Para abrir a fase de treino, compilar com `VITE_COMO_CHEGAR_TREINO=1`.
   A conta partilhada funciona e as viagens de treino ficam em memória no
   separador. A aplicação dispensa as três funções do campeonato nesta fase.
2. Confirmar no projeto Supabase da Logaliza que `public.user_profiles`
   tem `id` UUID, `username`, `avatar_emoji` e `avatar_color`. Verificar que o
   esquema `route_private` está livre e ficará fora dos esquemas expostos
   pela API. Aplicar apenas a [migração do campeonato](../supabase/migrations/20261215085740_como_chegar_monthly_championship.sql)
   e depois a [validação dos caminhos contínuos](../supabase/migrations/20261215100836_como_chegar_connected_routes.sql)
   em transação através do gestor de migrações. Os ficheiros em
   `scripts/como-chegar` são exclusivos dos testes isolados.
3. Verificar os privilégios, a resposta de `get_route_day()`, a classificação
   vazia e a retoma de uma partida numa conta de teste autorizada. Publicar
   a versão sem a variável de treino. Se ainda não houver calendário acessível,
   o jogo oferece os sete percursos locais. Uma falha numa jogada em competição
   pede nova leitura do estado antes de prosseguir.
4. A migração abre a pré-temporada até ao fim do mês incompleto. O primeiro
   mês completo tem a primeira classificação oficial. A passagem à meia-noite
   segue `Europe/Madrid`. O servidor prepara os dois primeiros meses e gera
   os seguintes no primeiro pedido, uma vez por mês, com bloqueio transacional.
5. O [redirecionamento temporário](../deploy/onde-quedamos/vercel.json) pertence
   ao projeto separado `onde-quedamos`. Só se publica quando o jogo já responde
   na Logaliza. Verificar o parâmetro `?rota=com-vdo` e a capa das partilhas.

Para suspender o campeonato, publicar a versão de treino. Para voltar à
aplicação anterior, primeiro restaurar o endereço antigo do jogo e depois
a publicação anterior da Logaliza. Preservar os registos e o calendário.

## Regras

- Cada conta pode retomar um Clássico e um Desvio por dia. O servidor só
  desbloqueia o Desvio depois de terminar o Clássico. O modo fácil confirmado
  exclui a modalidade pelo resto do dia. Repetições e viagens livres são treino.
- A partida termina quando as comarcas escolhidas ligam os dois extremos,
  em qualquer ordem. A última fronteira conta automaticamente. O percurso
  mostrado é o mais curto entre as escolhas do jogador. O mínimo no mapa
  completo só aparece no fim. A comarca fechada do Desvio fica fora de ambos.
- O Clássico vale até 100 pontos. Cada passo acima do mínimo, cada pista
  e cada erro descontam 25 até ao mínimo de zero. Contam como erros as
  comarcas escolhidas fora do percurso final e tentar a meta antes de a
  ligar. Repetir uma escolha não desconta pontos. Um Desvio perfeito
  exige o caminho mínimo sem erros nem pistas e soma mais 20.
  O máximo é 120 pontos diários.
- A classificação mostra os primeiros 100 jogadores, a posição pessoal,
  a variação desde ontem e o mês anterior. Desempatam mais Clássicos perfeitos,
  mais Desvios perfeitos e menos pistas nas partidas concluídas. Um empate
  completo dá a mesma posição.
- `play_route` valida a conta da sessão, o dia, a versão e cada passo. A versão
  impede que dois dispositivos avancem sobre o mesmo estado. A chave de pedido
  evita aplicar a mesma jogada duas vezes. A classificação pública omite
  identificadores, respostas e emails. Na passagem para a segunda versão das
  regras, só se reavaliam as partidas em curso no dia da mudança. Os
  resultados fechados e o histórico de jogadas ficam intactos.
- `?rota=com-vdo` abre um treino. Só as ligações que correspondam ao desafio
  do servidor e incluam o `dia` atual podem retomar a partida oficial.

## Testes

Com as dependências habituais da Logaliza e PostgreSQL local disponível,
executar na raiz do repositório, com uma conta normal do sistema.

```sh
npm test
npm run build
scripts/como-chegar/test-postgres.sh
```

O último comando cria um servidor descartável, só com socket privado, e perfis
fictícios. Verifica calendário, empates, mudança de mês, identidade, permissões,
reenvio de pedidos, pontos e exclusão do modo fácil. O teste de interface
compara também as 51 comarcas e as suas vizinhanças com o grafo do servidor.
