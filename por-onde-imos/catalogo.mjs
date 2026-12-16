import { rounds } from "./voltas.mjs";
import { coastCodes, journeys, landscapes } from "./itinerarios.mjs";
import { culture } from "./cultura.mjs";
import { flavours } from "./sabores.mjs";
import { speech } from "./falas.mjs";
import { atlas } from "./atlas.mjs";

const geography = ["Cartografia · Geoportal da Galiza", "https://mapas.xunta.gal/gl"];
const bearing = ["Paralelos e meridianos · Instituto Geográfico Nacional", "https://educativo.ign.es/atlas-didactico/cartografia-eso/paralelos_y_meridianos_latitud_y_longitud.html"];
const eo = ["O rio Eu · Turismo de Galicia", "https://blog.turismo.gal/rio-eo-2/"];
const province = (label,keys) => ({
  label, places: Object.fromEntries(keys.split(" ").map(k => [k,atlas[k].name])),
});

const compass = [
  {
    id:"voo",short:"A voo de ave",
    title:"Umha ave voa da Torre de Hércules às Burgas de Ourense.",
    note:"Segue a linha reta neste mapa. Conta todas as comarcas que a ave sobrevoa.",
    route:"COR MAS ORD ARC TME DEC CAR OUR".split(" "),
    discovery:"Um voo polo limite de Melide",
    fact:"Entre Arçua e o Deça, a linha ainda roça a Terra de Melide. A ave saiu do farol romano da Corunha e chegou aos mananciais de água quente das Burgas sem precisar seguir as curvas dos vales.",
    source:["A Torre de Hércules · Turismo de Galicia","https://blog.turismo.gal/5-imprescindibles-si-visitas-a-coruna/"],more:[["As Burgas · Turismo de Galicia","https://blog.turismo.gal/descubre-a-beleza-termal-de-ourense-o-carballino-laias-lobios-banos-de-molgas-verin-ourense/"]],
  },
  {
    id:"curto",short:"O caminho mais curto",
    title:"Da Costa da Morte ao Berzo no menor número de passos.",
    note:"Todos os caminhos mínimos valem. Um desvio que alongue a viagem conta como erro.",
    start:"COS",goal:"BEZ",quick:true,
    discovery:"Atalhos no centro da Galiza",
    fact:"Compostela chega até ao Deça. O Deça, por sua vez, toca Chantada e a Ulhoa. É por estas fronteiras interiores que podes avançar depressa para leste sem subir à costa norte.",
    source:geography,
  },
  {
    id:"raia",short:"Ao longo da raia",symbol:"flag",
    title:"Segue a raia de Seabra até à Guarda.",
    note:"Avança para oeste sem te afastares da fronteira com Portugal.",
    route:"SEA VIA MON LIM BAL CEL PAR CND BAM".split(" "),
    discovery:"Da raia seca à raia húmida",
    fact:"No último trecho, o Minho fai de fronteira até ao oceano. Na margem galega desta raia húmida ficam a Paradanta, o Condado e o Baixo Minho.",
    source:["O Minho · Turismo de Galicia","https://blog.turismo.gal/percorrido-polo-rio-mino/"],
  },
  {
    id:"norte",short:"Sempre para norte",
    title:"Do Baixo Minho à Marinha, sempre para norte.",
    note:"O centro de cada nova comarca tem de ficar mais acima no mapa.",
    start:"BAM",goal:"MAR",bearing:"y",
    discovery:"A costa norte ainda sobe mais",
    fact:"Chegaste ao Cantábrico, mas o ponto mais setentrional fica um pouco mais a oeste. É a Estaca de Bares, em Manhom, na comarca de Ortegal, um lugar de passagem para muitas aves marinhas.",
    source:["Estaca de Bares · Turismo de Galicia","https://www.turismo.gal/osdam/filestore/2/5/8/9/0_3234a145b556c13/25890_13ba5a49a9f662c.pdf#page=6"],
  },
  {
    id:"provincias",short:"Quatro províncias",
    title:"De Compostela a Ourense, umha comarca de cada província.",
    note:"A partida e a meta também contam. Toca as quatro províncias umha única vez.",
    start:"COM",goal:"OUR",exclusive:true,
    stops:[
      province("Corunha","ARC BAR BER COM COR COS EUM MAS MUR ORD ORT TME TRA"),
      province("Ponte Vedra","BAM CAL CND DEC MOR PAR PON SAL TAV TMO VIG"),
      province("Lugo","ANC BUR CHA COU LUG MAR SAR TCH TLE ULH"),
      province("Ourense","ARN BAL CAR CEL LIM MON OUR RIB TCA TTR VDO VIA"),
    ],
    discovery:"Passar polas quatro em dous passos",
    fact:"Saíste da província da Corunha e entraste na de Ponte Vedra polo Deça. Chantada permitiu-che tocar a de Lugo antes de chegar a Ourense. Na fronteira entre as duas comarcas do meio ergue-se a serra do Faro.",
    source:geography,
  },
  {
    id:"paralelo",short:"O paralelo 43° N",
    title:"Percorre o paralelo 43° N de oeste a leste.",
    note:"Conta cada entrada numha comarca, mesmo quando a linha volta a umha que já visitaste.",
    route:"COS COM COS COM ORD ARC TME LUG BUR ANC BUR ANC VDI".split(" "),
    discovery:"A mesma latitude, mais de umha entrada",
    fact:"Um paralelo une pontos à mesma latitude. A fronteira da Costa da Morte com Compostela corta esta linha várias vezes. O mesmo acontece no leste entre Burom e os Ancares. Por isso se repetem nomes sem teres voltado atrás.",
    source:bearing,
  },
  {
    id:"interior",short:"De mar a mar polo interior",
    title:"Da Marinha ao Baixo Minho sem tocar noutra comarca costeira.",
    note:"Evita também as comarcas com beira de ria, até ao fundo dos esteiros.",
    start:"MAR",goal:"BAM",blocked:coastCodes.filter(k=>k!=="MAR"&&k!=="BAM"),
    discovery:"A última porta antes do mar",
    fact:"O Baixo Minho só tem duas vizinhas neste mapa. Vigo tem costa, polo que tiveste de entrar polo Condado. Entre a Marinha e o Atlántico atravessaste o país sem voltares a tocar numha ria.",
    source:geography,
  },
  {
    id:"fronteira",short:"O bordo oriental",symbol:"flag",
    title:"Segue a fronteira oriental do mapa até Seabra.",
    note:"Parte do litoral de Návia e mantém-te na beira leste da carta da Logaliza.",
    route:"TNA VDI BEZ CAB SEA".split(" "),
    discovery:"Um mapa que atravessa limites administrativos",
    fact:"O mapa da Logaliza prolonga-se para leste das quatro províncias. Encontramos falares galegos no ocidente de Astúrias, no Berzo ocidental e nas Portelas de Seabra. A distribuiçom da língua tampouco coincide exatamente com os limites comarcais.",
    source:["O galego além das quatro províncias · Real Academia Galega","https://publicacions.academia.gal/index.php/rag/catalog/book/242"],
  },
  {
    id:"oeste",short:"Sempre para poente",
    title:"Do Berzo à Costa da Morte, sempre para oeste.",
    note:"O centro de cada nova comarca tem de ficar mais à esquerda no mapa.",
    start:"BEZ",goal:"COS",bearing:"x",
    discovery:"Mais a oeste que Fisterra",
    fact:"O nome de Fisterra lembra o fim da terra. Mas o ponto mais ocidental da Galiza continental é o cabo Tourinhám, no concelho de Mogia. Ambos ficam na Costa da Morte.",
    source:["Os cabos do Atlántico · Turismo de Galicia","https://blog.turismo.gal/?p=12812"],
  },
  {
    id:"cabos",short:"Do Atlántico ao Cantábrico",
    title:"De Fisterra a Ribad’Eu sem passar pola Corunha nem por Lugo.",
    start:"COS",goal:"MAR",blocked:["COR","LUG"],
    discovery:"O outro lado da ria",
    fact:"O Eu chega ao mar por umha ria comprida e estreita. Ribad’Eu, na Marinha, fica a oeste. A outra margem, a de Castro Pol, pertence no mapa à Terra de Návia-eu.",
    source:eo,
  },
  {
    id:"sil",short:"Do Sil à ria de Vigo",
    title:"De Valdeorras ao Morraço sem pisar Ourense.",
    note:"Vai por terra, sem utilizar a ponte de Rande.",
    start:"VDO",goal:"MOR",blocked:["OUR"],
    discovery:"Umha península entre duas rias",
    fact:"As rias de Ponte Vedra e Vigo abraçam o Morraço. Sem contar a ponte de Rande, a comarca de Ponte Vedra é a sua única vizinha por terra neste mapa.",
    source:["Ponte de Rande · Enciclopedia Galega Universal","https://egu.xunta.gal/gl/termo/175264/rande-ponte-de"],
  },
];

export const week = [
  { day:"Segunda-feira", name:"À volta de umha comarca", symbol:"loop", games:rounds },
  { day:"Terça-feira", name:"Rios, serras e mar", symbol:"wave", games:landscapes },
  { day:"Quarta-feira", name:"Caminhos e transportes", symbol:"train", games:journeys },
  { day:"Quinta-feira", name:"História e cultura", symbol:"arch", games:culture },
  { day:"Sexta-feira", name:"Sabores e ofícios", symbol:"taste", games:flavours },
  { day:"Sábado", name:"As falas", symbol:"sound", games:speech },
  { day:"Domingo", name:"Rumos e fronteiras", symbol:"compass", games:compass },
];

export const challenges = week.flatMap(({games}, weekday) =>
  games.map(game => Object.assign(game,{weekday})));
