import { pelerinaxes } from "./pelerinaxes.mjs";

const bridge = ["Ponte de Rande · Enciclopedia Galega Universal", "https://egu.xunta.gal/gl/termo/175264/rande-ponte-de"];
const drive = ["A ria antes da ponte · VigoÉ", "https://www.vigoe.es/vigo/mas-vigo/cuando-no-existia-el-puente-de-rande/"];
const history = {
  short: "Antes e depois de Rande", symbol: "road",
  shareTitle: "De Cangas à Guarda por estrada em 1970 e em 1990.",
  discovery: "O dia em que a ria ficou mais estreita",
  fact: "Até 1981 a viagem por estrada obrigava a contornar o fundo da ria de Vigo. A ponte de Rande uniu Vila Boa e Redondela. Em 1990 podias passar diretamente do Morraço à comarca de Vigo e poupar um passo.",
  source: bridge, more: [drive],
};

export const culture = [
  {
    ...history, id: "rande",
    title: "De Cangas à Guarda por estrada em 1970.",
    note: "Primeira viagem de duas. Contorna a ria com o menor número de passos, sem apanhar o barco.",
    route: ["MOR","PON","VIG","BAM"],
    after: {
      ...history, id: "rande-1990", rande: true,
      title: "Agora, de Cangas à Guarda em 1990.",
      note: "Segunda viagem. A ponte de Rande já abriu. Usa-a para encurtares o percurso de 1970.",
      route: ["MOR","VIG","BAM"],
    },
  },
  {
    id: "castelao", short: "A terra de Castelao",
    title: "De Fisterra a Vigo pola terra natal de Castelao.",
    start: "COS", goal: "VIG", stops: [{label:"Berço de Castelao", places:{BAR:"Rianjo"}}],
    discovery: "Umha vila da beira norte",
    fact: "Afonso Daniel Rodríguez Castelao nasceu em 1886 em Rianjo, na beira norte da ria de Arouça. Para visitares a sua terra natal tiveste de entrar na Barbança, entre Muros-Noia e Compostela.",
    source: ["Castelao · Real Academia Galega","https://academia.gal/letras-galegas/1964/daniel-rodriguez-castelao"],
  },
  // O terceiro lugar da série também coincide com 8 de julho de 2027,
  // quinta-feira do centenário da peregrinaçom.
  pelerinaxes,
  {
    id: "pambre", short: "O castelo de Pambre",
    title: "Da Corunha a Ourense polo castelo de Pambre.",
    start: "COR", goal: "OUR", stops: [{label:"Castelo de Pambre", places:{ULH:"Palas de Rei"}}],
    discovery: "Um castelo entre dous vales",
    fact: "O castelo fica em Palas de Rei, sobre o rio Pambre. Dali à vila de Melide há pouco caminho. No mapa, porém, umha paragem pertence à Ulhoa e a outra à Terra de Melide.",
    source: ["Castelo de Pambre · Turismo de Galicia","https://blog.turismo.gal/castelo-de-pambre-un-ejemplo-de-la-arquitectura-medieval-militar-de-galicia/"],
  },
  {
    id: "rosalia", short: "A casa de Rosalia",
    title: "De Vigo a Lugo pola terra de Rosalia de Castro.",
    note: "Visita a comarca em que nasceu e onde se conserva a Casa da Matança.",
    start: "VIG", goal: "LUG", stops: [{label:"Casa da Matança", places:{COM:"Padrom"}}],
    discovery: "Duas casas, umha comarca",
    fact: "Rosalia nasceu no Caminho Novo de Santiago. A Casa da Matança, onde viveu os últimos anos, está em Padrom. Os dous lugares pertencem à comarca de Compostela neste mapa.",
    source: ["A vida de Rosalia · Fundaçom Rosalia de Castro","https://www.rosalia.gal/inicio-es/vida-de-rosalia/"],
  },
  {
    id: "sobrado", short: "Os monges e a lagoa",
    title: "De Compostela à Marinha polo mosteiro de Sobrado.",
    start: "COM", goal: "MAR", stops: [{label:"Mosteiro de Santa Maria",places:{TME:"Sobrado de Monges"}}],
    discovery: "Umha lagoa feita à mao",
    fact: "A um quilómetro do mosteiro, os monges criárom umha lagoa no século XVI para abastecer as cozinhas e regar as terras. A igreja e a lagoa ficam na Terra de Melide, perto da cabeceira do Tambre.",
    source: ["Mosteiro e lagoa · Turismo de Galicia","https://blog.turismo.gal/mosteiro-e-lagoa-de-sobrado-dos-monxes-a-coruna/"],
  },
  {
    id: "muralhas", short: "As cidades amuralhadas",
    title: "De Ourense à Corunha por duas cidades amuralhadas.",
    note: "Passa pola cidade da muralha romana e pola das antigas portas de Betanços.",
    start: "OUR", goal: "COR",
    stops: [{label:"Muralha romana",places:{LUG:"Lugo"}},{label:"Portas medievais",places:{MAS:"Betanços"}}],
    discovery: "Duas maneiras de reconhecer umha muralha",
    fact: "Em Lugo ainda podes dar a volta inteira polo alto da muralha. Em Betanços as antigas portas ajudam a imaginar o recinto medieval, com as ruas a subir para o centro desde a parte baixa da vila.",
    source: ["Betanços · Turismo de Galicia","https://www.turismo.gal/docs/mdaw/mte3/~edisp/turga117001.pdf#page=11"], more: [["Lugo · Turismo de Galicia","https://www.turismo.gal/osdam/filestore/2/5/7/9/4_e8d853fd24071d2/25794_75580bf884b9dfe.pdf#page=146"]],
  },
  {
    id: "castros", short: "Três castros",
    title: "Da Marinha a Ourense, visita três castros.",
    note: "Encontra as comarcas de Borneiro, Baronha e Sam Cibrao de Las.",
    start:"MAR",goal:"OUR",
    stops: [{label:"Borneiro",places:{BER:"Cabana"}},{label:"Baronha",places:{BAR:"Porto d’Ozom"}},{label:"Sam Cibrao de Las",places:{CAR:"Santo Amaro e Pungim"}}],
    discovery: "Do istmo ao interior",
    fact: "Borneiro fica em Cabana de Bergantinhos. Em Baronha, um estreito istmo de areia liga a península do castro à terra. Sam Cibrao de Las estende-se entre dous concelhos do Carvalhinho, Santo Amaro e Pungim.",
    source: ["A Galiza castreja · Turismo de Galicia","https://blog.turismo.gal/galicia-castrena-los-mejores-yacimientos-castrenos-en-galicia/"], more: [["Castro de Baronha · Turismo de Galicia","https://blog.turismo.gal/castro-de-barona/"]],
  },
  {
    id:"irmandinha", short:"A revolta irmandinha",
    title:"Da Marinha ao Ribeiro polos castelos da revolta irmandinha.",
    note:"Visita Moeche e Vimianço em qualquer ordem.",
    start:"MAR",goal:"RIB",
    stops: [{label:"Moeche",places:{TRA:"Castelo de Moeche"}},{label:"Vimianço",places:{COS:"Castelo de Vimianço"}}],
    discovery: "Castelos que voltárom a erguer-se",
    fact: "Em 1467 a revolta irmandinha atingiu fortalezas de todo o país. Tanto Moeche, em Trasancos, como Vimianço, na Costa da Morte, conservam castelos reconstruídos depois da revolta. Hoje as duas vilas lembram os acontecimentos em festas populares.",
    source: ["Moeche · Turismo de Galicia","https://blog.turismo.gal/castelo-de-moeche-la-fortaleza-irmandina/"], more: [["História do castelo · Concelho de Vimianço","https://www.vimianzo.gal/turismo/info.php?id=103&idioma=es&sec=244"]],
  },
];
