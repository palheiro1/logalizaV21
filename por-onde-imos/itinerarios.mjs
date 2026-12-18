import { atlas } from "./atlas.mjs";

const minho = ["O Minho · Turismo de Galicia", "https://blog.turismo.gal/percorrido-polo-rio-mino/"];
const ulha = ["O Ulha · Enciclopedia Galega Universal", "https://egu.xunta.gal/gl/termo/195682/ulla"];
const frances = ["Caminho Francês · Gronze","https://www.gronze.com/camino-frances"];
const sil = ["O Sil · Turismo de Galicia", "https://blog.turismo.gal/recorrido-por-el-rio-sil/"];
const rail = ["Rede ferroviária · Ministerio de Transportes", "https://mapas.fomento.gob.es/arcgis2/rest/services/Hermes/1_INFRAESTRUCTURA_B%C3%81SICA_/MapServer/909"];
const road = ["Rede de estradas · Ministerio de Transportes", "https://mapas.fomento.gob.es/arcgis2/rest/services/Hermes/1_INFRAESTRUCTURA_B%C3%81SICA_/MapServer/923"];
const dorsal = ["Dorsal Ocidental Galega · EGU", "https://egu.xunta.gal/gl/termo/115867/dorsal-occidental-galega"];
const route = s => s.split(" ");

// Escalas do litoral e do estuário do Ulha. Contam as comarcas banhadas
// polo mar e polas rias, até à ponte entre Padrom e Ponte Cesures.
export const coastCodes = route("TNA MAR ORT TRA EUM MAS COR BER COS MUR BAR COM CAL SAL PON MOR VIG BAM");

// Nesta viagem o Minho atravessa-se por um dos dous passos assinalados.
// As margens estám representadas por pares de comarcas, como no Tambre.
const east = route("ANC BUR VDI TNA BEZ CAB VDO SEA VIA MON COU TCA TTR TLE SAR ARN CEL BAL LIM");
const passes = { LUGSAR: "Porto Marim", CHATLE: "Belesar" };
const closed = Object.keys(atlas).filter(k => !east.includes(k)).flatMap(k =>
  atlas[k].near.filter(other => east.includes(other) && !passes[k + other]).map(other => [k,other]));

export const landscapes = [
  {
    id: "folha", short: "Umha folha no Sil", symbol: "wave",
    title: "Umha folha no Sil",
    note: "Leva-a do Barco ao Atlántico pola margem direita, mesmo ao mudares de rio. Conta os treitos de 1 km ou mais.",
    shareTitle: "Umha folha cai ao Sil no Barco. Leva-a ao Atlántico.",
    route: route("VDO COU TLE OUR RIB PAR CND BAM"),
    discovery: "O rio que muda de nome",
    fact: "Nos Peares, o Sil entrega as águas ao Minho. Perto da mesma confluência desemboca também o Búbal. A folha já viaja polo Minho quando chega à cidade de Ourense.",
    source: sil,
  },
  {
    id: "tambre", short: "A volta ao Tambre", symbol: "wave",
    title: "Da Corunha a Compostela sem atravessar o Tambre.",
    note: "Podes entrar nas comarcas ribeirinhas. Nom podes cruzar o rio nem o esteiro.",
    start: "COR", goal: "COM", blocked: [],
    crossings: [["COS","MUR"],["COS","COM"],["ORD","COM"],["ORD","ARC"],["MAS","ARC"],["MAS","TME"]],
    discovery: "Dar a volta à nascente",
    fact: "Para mudares de margem sem cruzar o Tambre tiveste de contornar a cabeceira, na zona de Sobrado. No outro extremo do rio, a água doce mistura-se coa do mar na ria de Muros e Noia.",
    source: ["O Tambre · Enciclopedia Galega Universal", "https://egu.xunta.gal/es/termo/190328/tambre"],
  },
  {
    id: "litoral", short: "De cabo em cabo", symbol: "wave",
    title: "De Fisterra a Ferrol polo litoral.",
    note: "Segue a costa de oeste a leste, sem atalhar polas pontes das rias.",
    route: route("COS BER COR MAS EUM TRA"),
    discovery: "Quatro rias num golfo",
    fact: "Depois da costa aberta de Bergantinhos, a linha de costa dobra-se várias vezes para dentro. As rias da Corunha, de Betanços, de Ares e de Ferrol formam o golfo Ártabro.",
    source: ["As rias galegas · Turismo de Galicia", "https://www.turismo.gal/osdam/filestore/2/5/6/2/8_a7f831d53a79327/25628_dfa7955f33184b6.pdf#page=17"],
  },
  {
    id: "minho", title: "Sobe o Minho da foz à nascente.", short: "Minho acima", symbol: "wave",
    note: "Segue a margem direita, à tua esquerda ao subires o rio. Conta os treitos de 1 km ou mais.",
    route: route("BAM CND PAR RIB OUR CHA LUG TCH"),
    discovery: "Duas nascentes na mesma comarca",
    fact: "Chegaste ao Pedregal de Irímia, em Meira. Ali pode ouvir-se a água correr por baixo das pedras. A outra nascente tradicional do Minho, na lagoa de Fonminhá, também fica na Terra Chá.",
    source: ["O Pedregal de Irímia · Turismo de Galicia", "https://blog.turismo.gal/ali-onde-nace-o-mino-pedregal-de-irimia/"],
  },
  {
    id: "cando", short: "O desvio do Cando",
    title: "Do Condado a Ordes sem passar pola serra do Cando.",
    note: "Evita as três comarcas que partilham a serra.",
    start: "CND", goal: "ORD", blocked: ["TMO", "TAV", "CAR"],
    discovery: "Umha serra repartida",
    fact: "A serra abrange a Lama e Cotobade, Cerdedo e Forcarei, e ainda Veariz. É por isso que tiveste de evitar a Terra de Montes, Taveirós e o Carvalhinho. A mancha no mapa mostra o espaço protegido.",
    source: ["Serra do Cando · Xunta de Galicia", "https://gaia.xunta.gal/es/legislacion/decreto-722004-de-2-de-abril-por-el-que-se-declaran-determinados-espacios-como-zonas-de"],
  },
  {
    id: "arouca", short: "À volta da ria de Arouça", symbol: "wave",
    title: "De Ribeira ao Grove pola beira da ria de Arouça.",
    note: "Sobe o esteiro do Ulha até à ponte de Padrom a Ponte Cesures.",
    route: route("BAR COM CAL SAL"),
    discovery: "O fundo da ria",
    fact: "Dodro e Padrom pertencem à comarca de Compostela. Por isso, ao subires pola beira norte do esteiro, passaste por Compostela sem te aproximares da cidade. Na outra margem, Ponte Cesures e Catoira já pertencem a Caldas.",
    source: ulha,
  },
  {
    id: "ancares", short: "O desvio dos Ancares",
    title: "De Lugo ao Berzo sem atravessar os Ancares.",
    note: "Evita toda a comarca dos Ancares. Tanto podes ir polo norte como polo sul.",
    start: "LUG", goal: "BEZ", blocked: ["ANC"],
    discovery: "Duas portas para o Berzo",
    fact: "O Vale do Íbias permite entrar polo norte. Polo sul podes chegar através do Courel. A zona raiada, muito mais pequena que a comarca que evitaste, é a zona de proteçom das aves dos Ancares.",
    source: ["ZEPA dos Ancares · MITECO", "https://www.miteco.gob.es/es/biodiversidad/temas/espacios-protegidos/red-natura-2000/zepa_galicia.html"],
  },
  {
    id: "bacia", short: "As águas do Minho", symbol: "wave",
    title: "De Lugo a Ourense sem saíres da bacia do Minho.",
    note: "Conta onde vai dar a água do ponto de referência de cada comarca. Os afluentes também valem.",
    start: "LUG", goal: "OUR",
    only: route("ARN BAM BEZ CAB CAR CEL CHA CND COU LUG OUR PAR RIB SAR TCH TCA TLE TTR VDO VIA"),
    discovery: "Até onde chega a bacia?",
    fact: "De Chantada podes ir diretamente a Ourense. Outra soluçom passa por Sárria e a Terra de Lemos. O rio de Sárria vai ao Neira e o Cabe vai ao Sil. Por caminhos diferentes, ambos levam água ao Minho.",
    source: ["Bacias hidrográficas · MITECO", "https://www.miteco.gob.es/es/cartografia-y-sig/ide/descargas/agua/cuencas-y-subcuencas.html"], more: [minho, sil],
  },
  {
    id: "dorsal", short: "A Dorsal Galega",
    title: "Segue a Dorsal Galega da Estaca de Bares ao Faro de Aviom.",
    note: "Avança para sul polas serras indicadas. Termina na vertente de Covelo.",
    start: "ORT", goal: "PAR", bearing: "south",
    only: route("ORT EUM MAS TCH LUG TME ULH DEC CAR TAV TMO RIB PAR"),
    stops: [
      {label:"Cova da Serpe",places:{MAS:"Aranga", TCH:"Guitiriz", LUG:"Friol", TME:"Sobrado"}},
      {label:"Farelo",places:{ULH:"Antas de Ulha", DEC:"Agolada"}},
      {label:"Testeiro",places:{CAR:"Veariz", TAV:"Forcarei"}},
    ],
    discovery: "Cumes que fazem de fronteira",
    fact: "A Dorsal é umha cadeia de serras que atravessa o país de norte a sul. O cume do Farelo reparte-se entre Antas de Ulha e Agolada. No fim, o Faro de Aviom separa Covelo e a Caniça de Aviom e Melom.",
    source: dorsal, more: [["Cova da Serpe · EGU","https://egu.xunta.gal/es/termo/107015/cova-da-serpe-serra-da"],["Farelo · EGU","https://egu.xunta.gal/gl/termo/125567/farelo"],["Testeiro · EGU","https://egu.xunta.gal/es/termo/191908/testeiro-montes-do"],["Faro de Aviom · EGU","https://egu.xunta.gal/es/termo/125685/faro-de-avion-serra-do"]],
  },
  {
    id: "zebreiro", short: "A porta do Zebreiro", symbol: "walk",
    title: "Do Berzo a Compostela entrando polo Zebreiro.",
    note: "Primeiro cruza o porto. Depois podes escolher qualquer caminho sem repetir comarcas.",
    start: "BEZ", goal: "COM", entry: "ANC",
    discovery: "O porto e a aldeia",
    fact: "O Zebreiro fica no concelho de Pedra Fita do Zebreiro, nos Ancares. Para quem vem do Berzo polo Caminho Francês, a subida desemboca numha aldeia de palhoças e na igreja de Santa Maria a Real.",
    source: frances,
  },
  {
    id: "passo", short: "Umha só travessia", symbol: "wave",
    title: "De Arçua ao Courel, cruza o Minho só umha vez.",
    note: "Os dous passos abertos ficam em Porto Marim e Belesar. Escolhe um deles.",
    start: "ARC", goal: "COU", crossings: closed, once: true,
    stops: [{label:"Passo do Minho",links:passes}],
    discovery: "Dous caminhos de peregrinaçom",
    fact: "O Caminho Francês cruza o Minho em Porto Marim, entre as comarcas de Lugo e Sárria. O de Inverno atravessa-o em Belesar, entre Chantada e a Terra de Lemos. Nesta carta cada ponte conta como umha ligaçom.",
    source: ["Belesar · Turismo de Galicia","https://www.turismo.gal/docs/mdaw/mzey/~edisp/turga312582.pdf#page=4"], more: [frances],
  },
  {
    id: "ulha", short: "Ulha abaixo", symbol: "wave",
    title: "Segue o Ulha de Antas a Ponte Cesures.",
    note: "Fai escala nas comarcas de Vila de Cruzes e da Estrada, por esta ordem.",
    route: route("ULH DEC TAV CAL"),
    discovery: "Um rio que separa e une",
    fact: "No curso médio do Ulha, a água separa em muitos treitos as províncias da Corunha e de Ponte Vedra. Em Pontevea, umha ponte de pedra une Teio, do lado norte, com a Estrada, a sul.",
    source: ulha,
  },
];

export const journeys = [
  {
    id: "n541", short: "As curvas da N-541", symbol: "road",
    title: "De Pungim a Ponte Vedra pola N-541.",
    route: route("CAR TAV TMO PON"),
    discovery: "Um concelho, duas comarcas",
    fact: "A estrada atravessa Cerdedo antes de chegar a Cotobade. Hoje formam um único concelho. No mapa da Logaliza, Cerdedo fica em Taveirós e Cotobade na Terra de Montes. É por isso que deste dous passos.",
    source: road,
  },
  {
    id: "ap9", title: "Segue a AP-9 de norte a sul.", short: "A autoestrada do Atlántico", symbol: "road",
    route: route("TRA EUM MAS COR ORD COM CAL PON SAL PON MOR VIG BAM"), rande: true,
    discovery: "Um desvio de 120 metros",
    fact: "Entre dous troços de Barro, a AP-9 entra em Méis durante apenas 120 metros. Por isso passaste do Salnês de volta a Ponte Vedra. Mais ao sul, a ponte de Rande levou-te do Morraço a Vigo.",
    source: ["Troços da AP-9 por concelho · Audasa", "https://www.audasa.es/wp-content/uploads/pdf/pliegos/2025/conservacion/PPTP-Conservacion-y-mantenimiento-AP-9.pdf#page=65"],
  },
  {
    id: "primitivo", short: "O Caminho Primitivo", symbol: "walk",
    title: "Segue o Caminho Primitivo desde a Fonsagrada.",
    route: route("BUR LUG ULH TME ARC COM"),
    discovery: "Dous caminhos que se fazem um",
    fact: "Depois de passar por Lugo, o Primitivo chega a Melide por Toques. É em Melide que se junta ao Francês. Desde aí coincidem até ao Obradoiro.",
    source: ["Caminho Primitivo · Gronze","https://www.gronze.com/camino-primitivo"],
  },
  {
    id: "cantabrico", short: "O comboio do Cantábrico", symbol: "train",
    title: "De Ferrol a Návia pola via estreita do Cantábrico.",
    note: "Segue a via, mesmo nas curvas que voltam a entrar noutra comarca.",
    route: route("TRA ORT TRA ORT MAR TNA"),
    discovery: "Umha curva entre dous concelhos",
    fact: "Entre Moeche e Cerdido a via serpenteia arredor da divisória. Entra por uns centos de metros em Ortegal, regressa a Trasancos e volta a Ortegal. Ao cruzar a ria do Eu, o comboio deixa a Marinha.",
    source: rail,
  },
  {
    id: "caminho", short: "O Caminho Francês", symbol: "walk",
    title: "Segue o Caminho Francês até Compostela.",
    note: "Parte de Ponferrada e segue a via de Triacastela e Porto Marim.",
    route: route("BEZ ANC SAR LUG ULH TME ARC COM"),
    discovery: "Lugo sem passar pola cidade",
    fact: "O caminho cruza o Minho em Porto Marim. Como esse concelho pertence à comarca de Lugo, passaste por Lugo sem teres de chegar à cidade da muralha.",
    source: frances,
  },
  {
    id: "monforte", short: "Pola beira do Minho", symbol: "train",
    title: "Segue a linha de comboio de Vigo a Monforte.",
    note: "Parte de Vigo-Guixar. Conta cada entrada da via numha comarca, mesmo sem estaçom.",
    route: route("VIG CND BAM CND PAR RIB CAR OUR TLE"),
    discovery: "Por que voltaste ao Condado?",
    fact: "A via entra em Salzeda de Caselas e pouco depois passa ao concelho de Tui. Quando vira para leste à beira do Minho, regressa ao Condado por Salvaterra. Antes de Ourense ainda corta um recanto de Pungim.",
    source: rail,
  },
  {
    id: "ingles", short: "O Caminho Inglês", symbol: "walk",
    title: "Segue o Caminho Inglês desde Ferrol.",
    note: "Conta também as entradas breves numha comarca que já visitaste.",
    route: route("TRA EUM MAS EUM MAS COR ORD COM"),
    discovery: "Dous portos de partida",
    fact: "O ramal de Ferrol passa por Ponted’Eume e entra no concelho de Minho. Ainda volta por um curto trecho a Ponted’Eume. Mais adiante recebe o ramal que sai do porto da Corunha, perto do Hospital de Bruma.",
    source: ["Caminho Inglês · Gronze","https://www.gronze.com/camino-ingles"],
  },
  {
    id: "via-velha", short: "A via velha de Seabra", symbol: "train",
    title: "De Ourense à Póvoa de Seabra pola velha linha de comboio.",
    note: "Segue o traçado convencional, contando também as passagens por baixo da terra.",
    route: route("OUR ARN LIM MON LIM MON VIA SEA"),
    discovery: "A fronteira que nom se vê da janela",
    fact: "A linha antiga cruza várias vezes o limite entre Vilar de Bairro e Laça. É aí que passas da Límia a Monte Rei e regressas por um momento. Depois da Godinha, a via segue para a Mesquita e Luviám.",
    source: rail, more: [["A inauguraçom da linha · Carrileiros","https://carrileiros.com/wp-content/re/N%C2%BA%204%20A%20Inauguraci%C3%B3n%20do%20ferrocarril%20Puebla-Ourense-Carballi%C3%B1o.pdf#page=4"]],
  },
  {
    id: "portugues", short: "O Caminho Português da Costa", symbol: "walk",
    title: "Segue o Caminho Português da Costa desde a Guarda.",
    route: route("BAM VIG PON MOR PON CAL COM"),
    discovery: "O Caminho afasta-se do mar",
    fact: "Em Redondela a rota da costa junta-se à que vem por Tui. Depois de Ponte Sampaio entras em Vila Boa, no Morraço, antes de regressares à comarca de Ponte Vedra.",
    source: ["Caminho Português da Costa · Gronze","https://www.gronze.com/camino-portugues-costa"],
  },
  {
    id: "comboio", short: "A grande volta em comboio", symbol: "train",
    title: "De Vigo à Corunha em comboio sem passar por Compostela.",
    note: "Segue as vias convencionais polo interior, contando mesmo os passos sem estaçom.",
    route: route("VIG CND BAM CND PAR RIB CAR OUR TLE SAR LUG TCH MAS COR"),
    discovery: "A volta de Monforte",
    fact: "Primeiro a via segue o Minho para o interior. Em Monforte de Lemos encontras a linha que sobe por Sárria e Lugo, atravessa a Terra Chá e vira para Betanços antes de chegar à Corunha.",
    source: rail,
  },
];
