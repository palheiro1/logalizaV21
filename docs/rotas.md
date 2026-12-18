# Desafio

[Jogar hoje](https://logaliza.vercel.app/desafio/) · [As 76 viagens com ligaçons diretas](rotas-catalogo.md) · [Preparar umha versom](#preparar-umha-versom)

## Sete dias, sete categorias

A categoria é fixa para cada dia da semana. A viagem seguinte dessa categoria chega sete dias depois. Cada série recomeça quando se esgotam os seus títulos. A primeira semana começa na segunda-feira 14 de dezembro de 2026. A data muda à meia-noite na Galiza, no fuso `Europe/Madrid`, mesmo se quem joga estiver noutro país.

| Dia | Categoria | Viagens | Primeira da série |
| --- | --- | ---: | --- |
| Segunda-feira | À volta de umha comarca | 22 | [À volta de Lugo](https://logaliza.vercel.app/desafio/?rota=volta-lug) |
| Terça-feira | Rios, serras e mar | 12 | [Umha folha no Sil](https://logaliza.vercel.app/desafio/?rota=folha) |
| Quarta-feira | Caminhos e transportes | 10 | [As curvas da N-541](https://logaliza.vercel.app/desafio/?rota=n541) |
| Quinta-feira | História e cultura | 9 | [Antes e depois de Rande](https://logaliza.vercel.app/desafio/?rota=rande) |
| Sexta-feira | Sabores e ofícios | 6 | [Dous queijos de vaca](https://logaliza.vercel.app/desafio/?rota=queijos) |
| Sábado | As falas | 6 | [Umha voz da raia](https://logaliza.vercel.app/desafio/?rota=sela) |
| Domingo | Rumos e fronteiras | 11 | [A voo de ave](https://logaliza.vercel.app/desafio/?rota=voo) |

Os sete ícones da semana abrem o catálogo da categoria sem interromper a partida. Durante os testes, **Viagens** permite jogar qualquer dia, mudar de categoria e repetir quantas viagens quiseres. As setas no fundo do catálogo mudam de página. **Desafio de hoje** recupera a partida do dia. Cada viagem de treino conserva o progresso no separador durante o dia, se `sessionStorage` estiver disponível. A conta da Logaliza permite retomar a partida do campeonato noutro dispositivo. Para repetir umha viagem acabada escolhe a sua fila, marcada com **Jogar de novo**. As rotas livres som adicionais e ficam fora do calendário.

## Paragens e limite de erros

Um círculo assinala cada paragem pendente. Um visto indica que já a cumpriste. As paragens continuam à vista com o teclado aberto. No desafio dos queijos, passar polo Courel permite recolher o Zebreiro. Para levar também o de Sam Simom da Costa há que passar pola Terra Chá.

Ao quarto erro termina a partida, tanto no treino como no campeonato. Repetir o mesmo erro sem avançar só desconta umha vez. A soluçom a dourado prolonga o caminho que já figeste. **Ver soluçom** mostra a continuaçom e as paragens. Os passos revelados nom contam como acertos nem se incluem na partilha. Em Rande, o limite aplica-se ao conjunto das duas viagens.

## Pelerinaxes · Julho de 1927

[Joga a viagem da geraçom Nós](https://logaliza.vercel.app/desafio/?rota=pelerinaxes). Em cada passo, lê a data e os lugares e escreve a comarca correspondente. Um erro mantém o texto e o troço anterior. Ao chegares, **Diário de viagem** abre as oito jornadas com ligaçons aos textos de Afonso Mato no [especial do Consello da Cultura Galega](https://consellodacultura.gal/especiais/nos/pelerinaxes.php).

O desafio ocupa a terceira das nove quintas-feiras de História e cultura. Estreia no calendário a 31 de dezembro de 2026 e volta a 8 de julho de 2027, durante o centenário. A [migraçom do calendário](../supabase/migrations/20261218084929_por_onde_imos_pelerinaxes.sql) mantém os dous primeiros títulos e desloca os seis seguintes umha semana. O teste de PostgreSQL compara todas as regras migradas com o catálogo.

<details>
<summary>Ver o itinerário e os critérios cartográficos</summary>

| Julho de 1927 | Lugares da viagem | Comarca da Logaliza |
| --- | --- | --- |
| 4 | Ourense e Cudeiro | Ourense, partida |
| 4 | A Barrela, Bucinhos e Viana de Chantada | Chantada |
| 5 e 6 | Monterroso e Palas de Rei | Ulhoa |
| 7 | Lugo, Outeiro de Rei e Rábade | Lugo |
| 8 | O Trobo e Vilalba | Terra Chá |
| 9 | As Pontes de Garcia Rodríguez | Eume |
| 10 e 11 | Ortigueira, Mera e Santo André de Teixido, em Cedeira | Ortegal, chegada automática |

A unidade é a comarca das paragens documentadas. A Viana do primeiro dia fica em Chantada. O [quarto dia](https://consellodacultura.gal/especiais/nos/detalle_pelerinaxes.php?c=7303) inclui a mudança de planos pola chuva. O [sétimo](https://consellodacultura.gal/especiais/nos/detalle_pelerinaxes.php?c=7307) e o [oitavo](https://consellodacultura.gal/especiais/nos/detalle_pelerinaxes.php?c=7308) incluem a viagem em automóvel, a travessia em lancha e a subida à Capelada.

A linha a pontos é umha reconstruçom aproximada entre localidades. Emprega o [nomenclátor de assentamentos da Xunta](https://ideg.xunta.gal/servizos/rest/services/NomesXeograficos/visor_AsentamentosPoboacion/MapServer/0), referências geográficas do monte Caxado e do santuário, e o mesmo ajuste Web Mercator do atlas. Os pontos de cada troço guardam-se em `por-onde-imos/pelerinaxes.mjs`, em longitude e latitude. Só aparecem ao acertar a comarca. A linha nom representa um trilho para navegaçom.

</details>

## Conta e campeonato mensal

A página [Desafio](https://logaliza.vercel.app/desafio/) partilha a sessom, o perfil e o avatar da Logaliza. A taça da cabeceira abre as classificaçons do mês corrente e do anterior. As ligaçons antigas com `/por-onde-imos/` e as do domínio [por-onde-imos.vercel.app](https://por-onde-imos.vercel.app/) levam à mesma página, conservando a rota e a data. O progresso anónimo do antigo domínio fica nesse navegador e nom se incorpora à conta.

- Entra antes de jogar e abre **Desafio de hoje**. Cada conta tem umha partida de campeonato por dia. As viagens do catálogo, as rotas livres e as repetiçons ficam disponíveis para treino.
- A partida vale 100 pontos. Cada erro distinto no mesmo passo desconta 25. Ao quarto erro a partida fica registada com zero pontos. Umha viagem sem erros e com o mínimo de passos ganha 20 de bónus.
- Se ativares o **Modo fácil** durante a viagem do campeonato, o jogo pede confirmaçom. Ao confirmares, o resto dessa partida passa a treino até à meia-noite na Galiza. Um resultado já concluído fica guardado.
- Desempatam mais viagens perfeitas, menos erros e menos passos adicionais, por esta ordem. Se persistir o empate, partilha-se a posiçom. Vês as 100 primeiras pessoas e a tua própria posiçom, ainda que fiques fora das 100. A variaçom compara o lugar de hoje com o de ontem dentro do mesmo mês.
- Dezembro de 2026 é a pré-temporada. O primeiro campeonato completo começa a 1 de janeiro de 2027. Cada mês começa com zero pontos. A data vem do servidor, no fuso `Europe/Madrid`.

## Integraçom com Supabase

O Vite compila `desafio/index.html` com `src/por-onde-imos/main.tsx`. O cliente Supabase e os componentes de conta e classificaçom som comuns aos jogos. O regresso da autenticaçom só permite destinos locais reconhecidos com rota e data. O jogo nom importa partidas de convidado para o campeonato nem escreve nas estatísticas da Logaliza ou de «Liga!».

A [migraçom](../supabase/migrations/20261215091151_por_onde_imos_monthly_championship.sql) criou o esquema privado `rotas_private` com o calendário, as regras, as partidas e os movimentos. Mantém esse esquema fora da API de dados. As tabelas tenhem RLS e carecem de acesso direto para visitantes e membros.

| Funçom pública | Acesso | Uso |
| --- | --- | --- |
| `get_imos_day` | Todos | Data, desafio vigente e pré-temporada |
| `play_imos` | Conta autenticada | Ler a viagem, escolher comarca ou confirmar o modo fácil |
| `get_imos_monthly_leaderboard` | Todos | Classificaçom mensal e posiçom pessoal quando há sessom |

O servidor comprova a identidade, o dia, o desafio e a versom da partida. Um identificador por pedido e o bloqueio da fila protegem dos envios repetidos. Nos percursos abertos, o navegador calcula umha continuaçom possível. O servidor verifica cada ligaçom e as paragens no grafo do desafio e só anota a comarca escolhida e, se couber, a chegada automática. Os pontos calculam-se na base de dados. Se a resposta se perder, **Retomar a partida** consulta a última jogada confirmada.

Para atualizar o catálogo, gera as regras com `node scripts/por-onde-imos/rules.mjs --sql`. Prepara umha nova migraçom que mantenha os identificadores históricos e as viagens em curso. Coordena a mudança do calendário com a publicaçom do navegador. Conserva as migraçons já aplicadas.

## Preparar umha versom

A página está em `desafio/index.html` e a lógica do jogo em `por-onde-imos/`. Na raiz de Logaliza, com Node 24 e as dependências do projeto, executa as provas e gera a cópia autónoma.

```sh
node --test scripts/test-rotas.mjs
scripts/por-onde-imos/test-postgres.sh
node scripts/empacotar-rotas.mjs
npm run build
```

O teste SQL cria umha instáncia privada e descartável de PostgreSQL, sem rede e com contas fictícias. Usa `pg_config` e precisa das ferramentas do servidor. Para testar também a interface, serve a compilaçom local e executa `ROTAS_SITE=http://127.0.0.1:3000/desafio/ scripts/por-onde-imos/test-postgres.sh` com Playwright e Chromium disponíveis. O teste interceta as chamadas a Supabase e usa unicamente essa instáncia temporária.

A publicaçom principal usa a compilaçom completa da Logaliza. O [redirecionamento](../deploy/por-onde-imos/vercel.json) pertence ao projeto Vercel separado `por-onde-imos`. Publica primeiro a Logaliza e verifica os três jogos. O ficheiro `output/por-onde-imos.html` inclui o mapa, os dous áudios e os conteúdos para treinar sem internet. O empacotador também pode gerar um diretório autónomo de treino, sem contas nem campeonato.

## Adaptaçom ao ecrám

O mapa ocupa a altura que resta entre o enunciado e a zona de resposta. Num telefone deitado passa para o lado. `ecra.mjs` mede a janela visível ao rodar o dispositivo e ao abrir o teclado. A última comarca permanece à vista mesmo se a viagem ocupar mais de umha linha. A seta junto do título permite recolher o teclado nos ecráns baixos.

Na chegada, se faltar espaço para o texto completo, toca no título da **Descoberta** para ler o texto e consultar as fontes. **O teu percurso** abre os passos da viagem. Estas janelas mantêm o tabuleiro na mesma posiçom.

Para repetir a prova de ecráns, gera o HTML autónomo e executa `node scripts/test-rotas-ecra.cjs chromium` num ambiente com Playwright e o navegador instalados. Admite também `firefox` e `webkit`. A variável opcional `PLAYWRIGHT_EXECUTABLE_PATH` indica o executável. O teste percorre o catálogo por páginas e verifica os controlos de cada jogada em seis tamanhos.

## Como se joga

- `atlas.mjs` guarda a silhueta exterior com as ilhas e as 51 comarcas da Logaliza. `mapa.mjs` usa a mesma carta nos dous modos. A partida tem um marcador azul e a meta umha bandeira. **Modo fácil** permite ver as fronteiras e consultar os nomes.
- Em ambos os modos há que escrever. `escrita.mjs` procura entre todas as comarcas só depois de escreveres. Admite variantes como A Coruña e A Corunha, com ou sem acentos. As sugestons independem da soluçom. Também se pode usar o teclado com as setas, Enter e Escape.
- Os acertos ficam a verde-água. Um erro deixa umha mancha vermelha com umha cruz, sem avançar. A comarca muda para verde-água quando a escolha passa a ser válida. Repetir um erro no mesmo passo só conta umha vez.
- `percursos.mjs` verifica as regras antes de avançar. Num percurso aberto, aceita qualquer passo que permita acabar. Se o desafio pedir o trajeto mais curto, valem todos os mínimos. As paragens obrigatórias contam quando se entra na comarca correspondente.
- Ao escolheres a penúltima comarca, o jogo verifica se podes entrar na meta. Se for possível, completa o último troço e mostra o resultado. Só as escolhas certas contam como passos. A partida e a meta ficam fora da conta. Umha rota livre entre vizinhas termina ao abrir, com zero passos.
- `catalogo.mjs` organiza as sete séries. Cada desafio do catálogo termina com umha **Descoberta** própria e fontes para saber mais. Só ao acabar a partida aparecem **Partilhar** e **Copiar resultado**. A ligaçom identifica o desafio sem incluir as respostas. O texto leva o título, o enunciado, os passos e os erros, com a data no desafio do dia.
- `geografia.mjs` e `tracados.mjs` guardam as linhas reais. `paisagem.mjs` mostra cada trecho percorrido a partir do primeiro acerto, incluindo a saída. As linhas de pontos unem comarcas nos percursos de livre escolha. Os obstáculos a evitar só se revelam ao concluir.

## Como representar o território por comarcas

- As 22 voltas percorrem anéis completos de quatro ou mais vizinhas da comarca central no atlas. Passa-se umha vez por cada vizinha, contando a partida e a meta.
- No [Minho](https://logaliza.vercel.app/desafio/?rota=minho) e na [viagem do Sil ao mar](https://logaliza.vercel.app/desafio/?rota=folha) conta a margem direita segundo o sentido da corrente. Só se incluem treitos de polo menos 1 km. Na subida do Minho essa margem fica à esquerda de quem sobe.
- Em [As águas do Minho](https://logaliza.vercel.app/desafio/?rota=bacia) conta o ponto de referência de cada comarca dentro da bacia hidrográfica, incluídos os afluentes. Em [Umha só travessia](https://logaliza.vercel.app/desafio/?rota=passo) há duas ligaçons abertas entre margens, de Lugo a Sárria por Porto Marim e de Chantada à Terra de Lemos por Belesar.
- No [Cando](https://logaliza.vercel.app/desafio/?rota=cando) o bloqueio aplica-se a comarcas inteiras, segundo os [concelhos que abrangem a serra](https://gaia.xunta.gal/es/legislacion/decreto-722004-de-2-de-abril-por-el-que-se-declaran-determinados-espacios-como-zonas-de). A serra só aparece ao chegar a Ordes.
- No [Tambre](https://logaliza.vercel.app/desafio/?rota=tambre) é possível entrar nas comarcas ribeirinhas. Para representar o rio à escala do jogo, seis ligaçons entre margens ficam fechadas nos dous sentidos, incluindo a passagem polo esteiro. O cálculo da rota mais curta aplica a mesma regra. Só ao chegar a Compostela se revela o curso do rio.
- No [desvio dos Ancares](https://logaliza.vercel.app/desafio/?rota=ancares) evita-se a comarca inteira. Na chegada vê-se o perímetro da zona de proteçom das aves, que só ocupa parte da comarca.
- Na costa contam as rias e o esteiro do Ulha até à ponte de Padrom a Ponte Cesures. Nas estradas, vias férreas e Caminhos contam também as reentradas que se verificam nos limites municipais.
- [Antes e depois de Rande](https://logaliza.vercel.app/desafio/?rota=rande) tem duas viagens. A de 1970 representa a volta polo fundo da ria, à altura de Ponte Sampaio, com umha linha esquemática. Na de 1990 destaca-se o troço da AP-9 sobre a ponte.
- Nas falas usam-se exemplos locais e os [mapas de variedades do ILG](https://ilg.usc.gal/sites/default/files/publicacions_investigadores/dubert_lingua_galega.pdf#page=24). As fronteiras de comarca só orientam o jogo. Dentro de umha mesma comarca convivem formas diferentes.
- Em [Sela](https://logaliza.vercel.app/desafio/?rota=sela) procura-se o lugar onde gravárom Antonio Lorenzo ([FRONTESPO](https://www.frontespo.org/es/grabaciones/arbo-01-sela-sesion-04-animales), CC BY-SA 4.0). Na [Cernada](https://logaliza.vercel.app/desafio/?rota=cernada) conta a procedência de Ana Corredoira ([Fálase 35](https://praza.gal/acontece/falase-or-sen-cartos-para-o-agro-ecoloxico-e-o-asalto-a-fama-de-feijoo), CC BY-SA 3.0). Os tempos, a autoria e as adaptaçons estám em `falas.mjs` e `public/audio/credits.json`.

## Cartografia e fontes

As linhas da AP-9, dos rios e dos Caminhos procedem de dados © [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright). Estes dados e a raia distribuem-se sob a [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

| Elemento | Origem e preparaçom |
| --- | --- |
| AP-9 | [Traçado de OSRM](https://router.project-osrm.org/route/v1/driving/-8.207253,43.500925;-8.642,42.069?overview=full&steps=true&geometries=geojson&radiuses=8;1000), troços de autoestrada entre Ferrol e Tui. A [relaçom da Audasa](https://www.audasa.es/wp-content/uploads/pdf/pliegos/2025/conservacion/PPTP-Conservacion-y-mantenimiento-AP-9.pdf#page=65) permite identificar o curto passo por Méis. |
| Minho | [WaterwayMap](https://waterwaymap.org/river/R%C3%ADo%20Mi%C3%B1o%20/%20Rio%20Minho%20000264534915/geometry.geojson), em sentido inverso ao curso do rio. Usamos a margem direita para jogar por comarcas. |
| Tambre | [WaterwayMap](https://waterwaymap.org/river/R%C3%ADo%20Tambre%20000471172096/geometry.geojson), desde a cabeceira até ao esteiro. [Enciclopedia Galega Universal](https://egu.xunta.gal/es/termo/190328/tambre). |
| Caminho Francês | [Waymarked Trails](https://hiking.waymarkedtrails.org/api/v1/details/relation/2163573), via principal das relaçons 2163561, 2163565 e 2163559, a partir de Ponferrada. |
| Raia | [geoBoundaries, Portugal ADM0](https://www.geoboundaries.org/api/current/gbOpen/PRT/ADM0/), geometria simplificada PRT-ADM0-28288879. Treito setentrional até à foz do Minho. |
| Serra do Cando | [Rede Natura 2000, MITECO](https://services1.arcgis.com/nCKYwcSONQTkPA4K/arcgis/rest/services/Red_Natura_2000/FeatureServer/0), perímetro do espaço ES1140014. |
| Localidades | Pontos de referência de `src/domain/comarcas.position.ts`, ajustados para as localidades dos desafios. |
| Sil e Ulha | [Sil](https://waterwaymap.org/river/R%C3%ADo%20Sil%20000254038213/geometry.geojson) e [Ulha](https://waterwaymap.org/river/R%C3%ADo%20Ulla%20000264540358/geometry.geojson) em WaterwayMap. O Sil continua polo Minho desde Os Peares. |
| Outros Caminhos | Waymarked Trails. [Inglês](https://hiking.waymarkedtrails.org/api/v1/details/relation/1102966), [Português da Costa](https://hiking.waymarkedtrails.org/api/v1/details/relation/12786089) e [continuaçom](https://hiking.waymarkedtrails.org/api/v1/details/relation/12786090), [Geira e Arrieiros](https://hiking.waymarkedtrails.org/api/v1/details/relation/10868596) e [Primitivo](https://hiking.waymarkedtrails.org/api/v1/details/relation/19298101) até Melide, onde se une ao Francês. |
| N-541 e comboios | Ministerio de Transportes, [estradas](https://mapas.fomento.gob.es/arcgis2/rest/services/Hermes/1_INFRAESTRUCTURA_B%C3%81SICA_/MapServer/923) e [vias férreas](https://mapas.fomento.gob.es/arcgis2/rest/services/Hermes/1_INFRAESTRUCTURA_B%C3%81SICA_/MapServer/909). Conferência com os [limites municipais da Xunta](https://ideg.xunta.gal/servizos/rest/services/EGU/LimitesAdministrativos_EGU/MapServer/1). |
| Bacia do Minho e Ancares | [Bacias hidrográficas do MITECO](https://www.miteco.gob.es/es/cartografia-y-sig/ide/descargas/agua/cuencas-y-subcuencas.html), Pfafstetter modificado 10038. Rede Natura 2000, zona de proteçom das aves ES0000374. |
| Dorsal | [Enciclopedia Galega Universal](https://egu.xunta.gal/gl/termo/115867/dorsal-occidental-galega). Passagem por Estaca de Bares, Cova da Serpe, Farelo, Testeiro e Faro de Aviom. Pontos de referência do [IGN](https://datos-geodesia.ign.es/Red_Geodesica/Hoja0122/012265.pdf) e do [OpenStreetMap](https://www.openstreetmap.org/node/7027538076). |
| Litoral e bordo oriental | Treitos do contorno do atlas. Na ria de Arouça acrescenta-se o esteiro do Ulha. |
| Voo e paralelo | Interseçons com os polígonos do atlas. A reta do voo liga a Torre de Hércules (−8,4066°, 43,3859°) às Burgas (−7,864°, 42,334°) nesta projeçom. O paralelo 43° N vai de 9,5° O a 6,59° O, recortado no limite do mapa. |

O ficheiro `relevo.webp` da versom anterior fica fora da publicaçom. Usa [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) em formato Terrarium no nível 10, colunas 485–497 e filas 373–383. A altitude em metros obtém-se com `256 × R + G + B / 256 − 32768`. O sombreado usa luz do noroeste e as cores indicam faixas de altitude. O degradado do mar é gráfico. [Créditos do relevo](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Produced using Copernicus data and information funded by the European Union – EU-DEM layers. ETOPO1 © NOAA. SRTM e GMTED2010, USGS.

## Coordenadas e cortes por comarca

As linhas geográficas ocupam umha quadrícula de 2048 × 1792 unidades lógicas. A projeçom Web Mercator toma como origem o canto noroeste da quadrícula (241, 185) no nível 9. Para longitude e latitude em graus, a conversom é

```js
const x = ((lon + 180) / 360 * 512 - 241) * 256
const y = (256 * (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) - 185) * 256
```

Os cortes marcam paragens aproximadas dentro das comarcas. As distâncias medem-se ao longo de cada linha original, antes da simplificaçom. Na raia a origem de mediçom fica perto de 6,51° O e 41,84° N e o jogo começa no km 25.

| Linha | Cortes acumulados em km, com ponto decimal |
| --- | --- |
| AP-9 | 9.4, 16.3, 25.7, 46.6, 64, 108, 133, 138, 139.39, 152.6, 166.1, 189, fim |
| Minho | 26, 51, 75, 104, 141, 191, 255, fim |
| Caminho | 25, 61, 100, 119, 135, 152, 181, fim |
| Raia | 45, 80, 150, 194, 249, 284, 308, 328, fim |
| Caminho Inglês | 17, 29, 32, 33.2, 49, 65, 90, fim |
| Caminho Português da Costa | 18, 66, 86, 90, 103, 127, fim |
| Caminho Primitivo | 14, 61, 85, 101, 128, fim |
| Geira e Arrieiros desde Cortegada | 20, 49, 99, fim |
| N-541 desde Pungim | 26, 51, 70, fim |
| Vigo a Monforte | 21, 34, 40, 52, 77, 111, 118.25, 135, fim |
| Vigo à Corunha | 21, 34, 40, 52, 77, 111, 118.25, 135, 176, 213, 249, 284, 336, fim |
| Via velha de Seabra | 13, 33, 49, 55, 55.55, 68, 93, fim |
| Comboio do Cantábrico | 22, 34.9, 35.28, 58, 125, fim |
| Sil e Minho | 11, 39, 73, 118, 144, 177, 197, fim |
| Ulha desde Antas | 17, 67, 113, fim |

Cada trecho conserva os dous extremos ao aplicar Douglas–Peucker. Em `geografia.mjs` as toleráncias em unidades lógicas som 0,14 para a AP-9, 0,21 para o Tambre, 0,23 para as outras linhas e 0,25 para o perímetro do Cando. Em `tracados.mjs` som 0,235 para as linhas com estes cortes, 0,28 para o esteiro e 0,23 para os outros acidentes. A matriz afim `atlasMatrix` permite sobrepor os traçados ao mapa original da Logaliza nos dous modos.
