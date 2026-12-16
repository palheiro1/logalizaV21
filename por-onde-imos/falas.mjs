const dialects = ["Variedades do galego · Enciclopedia Galega Universal","https://egu.xunta.gal/es/termo/127497/galego-ga"];
const maps = "https://ilg.usc.gal/sites/default/files/publicacions_investigadores/dubert_lingua_galega.pdf#page=";
const sounds = ["A gheada e o seseio · ILG","https://ilg.usc.gal/linguaviva/recursos/queres-saber/que-esta-pasando-coa-gheada-e-co-seseo-parte-1"];

// O lugar de origem de umha pessoa e o lugar de gravaçom nom som o
// mesmo dado. Licenças e cortes conforme public/audio/credits.json.
export const recordings = {
  sela: {
    file: "../audio/frontespo-sela-animais.mp3",
    source: ["Antonio Lorenzo · FRONTESPO", "https://www.frontespo.org/es/grabaciones/arbo-01-sela-sesion-04-animales"],
    credits: "«Animales», ESPO01001-004. Antonio Lorenzo, entrevistado por David Rodríguez Lorenzo. Coordenaçom de Xosé Afonso Álvarez Pérez, FRONTESPO, Universidade de Alcalá. 30 de janeiro de 2016. Excerto de 42,05 a 61,42 s, convertido a MP3 mono e amplificado em 6 dB pola Logaliza.",
    license: "4.0", description: "Um vizinho de Sela, em Arvo, explica como se repartia o ganho da cria de bois.",
  },
  cernada: {
    file: "../audio/falase-35-ana-corredoira.mp3",
    source: ["Fálase 35 · Praza.gal","https://praza.gal/acontece/falase-or-sen-cartos-para-o-agro-ecoloxico-e-o-asalto-a-fama-de-feijoo"],
    credits: "«Fálase», episódio 35. Praza.gal, David Lombao e Marcos Pérez Pena. Voz de Ana Corredoira. Publicado a 19 de janeiro de 2023. Excerto de 402,30 a 427,75 s da versom conservada, convertido a MP3 estéreo pola Logaliza.",
    license: "3.0", description: "Ana Corredoira, gadeira da Cernada, em Palas de Rei, fala da produçom ecológica.",
  },
};

export const speech = [
  {
    id:"sela",short:"Umha voz da raia",symbol:"sound",audio:recordings.sela,
    title:"De Vigo a Ourense, passa pola comarca da gravaçom.",
    note:"Escuita a Antonio Lorenzo. Foi gravado em Sela, no concelho de Arvo, à beira do Minho.",
    start:"VIG",goal:"OUR",stops:[{label:"Gravaçom de Sela",places:{PAR:"Arvo"}}],
    discovery:"A voz de Antonio Lorenzo",
    fact:"Sela é umha paróquia de Arvo, na Paradanta. Nessa margem do Minho, a equipa de FRONTESPO gravou Antonio Lorenzo a contar como se repartia o ganho da cria de bois. É um testemunho da fala e dos tratos do campo.",
    source: recordings.sela.source,
  },
  {
    id:"gheada",short:"Pola zona da gheada",symbol:"sound",
    title:"De Carvalho a Tui sem sair da zona da gheada.",
    note:"Escolhe comarcas da faixa ocidental onde o atlas linguístico regista esta pronúncia tradicional.",
    start:"BER",goal:"BAM",
    only:"TRA ORT EUM MAS COR BER COS ORD COM ARC TME MUR BAR CAL SAL PON MOR VIG BAM CND PAR TMO TAV DEC CAR RIB CEL ULH TCH BAL".split(" "),
    discovery:"Como soa o g de gato?",
    fact:"Onde há gheada, o g de gato ou de amigo pode soar como umha aspiraçom. A linha que os linguistas desenham para situar um traço chama-se isoglossa. Pode atravessar umha comarca e até um concelho.",
    source:["Mapa da gheada · F. Dubert, ILG",maps+"25"],more:[sounds],
  },
  {
    id:"horreo",short:"Três nomes para o hórreo",symbol:"sound",
    title:"De Ordes à Barbança, procura três nomes para o hórreo.",
    note:"Visita a Corunha, Fisterra e Muros. Em cada paragem vais descobrir um nome local.",
    start:"ORD",goal:"BAR",
    stops:[
      {label:"Corunha",places:{COR:"hórreo"}},
      {label:"Fisterra",places:{COS:"cabazo"}},
      {label:"Muros",places:{MUR:"cabaceira"}},
    ],
    discovery:"Quantos nomes cabem num celeiro?",
    fact:"No arco Ártabro é habitual ouvir «hórreo». Em Fisterra recolhe-se «cabazo» e de Carnota a Muros, «cabaceira». A lista continua. No Morraço também lhe chamam «paneira». Várias palavras podem conviver no mesmo lugar.",
    source:["Os nomes do hórreo · Turismo de Galicia","https://blog.turismo.gal/tipos-de-horreos-segun-la-zona/"],
  },
  {
    id:"seseio",short:"A costa do seseio",symbol:"sound",
    title:"De Laje a Ribeira polo litoral do seseio.",
    note:"Segue a linha de costa polas comarcas com falares seseantes, sem atalhos.",
    route:["BER","COS","MUR","BAR"],
    discovery:"De «cinco» a «sinco»",
    fact:"Numha zona de seseio pleno pode ouvir-se «sinco» por «cinco» e «des» por «dez». A área em que aparece só no fim de sílaba chega mais para o interior. Ao longo desta costa encontram-se exemplos de seseio pleno.",
    source:["Mapa do seseio · F. Dubert, ILG",maps+"24"],more:[sounds],
  },
  {
    id:"blocos",short:"Os três blocos dialectais",symbol:"sound",
    title:"De Fisterra ao Berzo polos três blocos dialectais.",
    note:"Fai paragens em Laje, Vilalba e na Fonsagrada para comparar o plural de «can».",
    start:"COS",goal:"BEZ",
    stops:[
      {label:"Ocidental",places:{BER:"Laje · cans"}},
      {label:"Central",places:{TCH:"Vilalba · cas"}},
      {label:"Oriental",places:{BUR:"Fonsagrada · cais"}},
    ],
    discovery:"Cans, cas, cais",
    fact:"O plural das palavras acabadas em -n ajuda a reconhecer os três grandes blocos do galego. Um mesmo «can» pode dar «cans» no ocidente, «cas» no centro e «cais» no oriente. Há zonas de transiçom e mais de umha soluçom em muitos lugares.",
    source:dialects,more:[["Mapas dialectais · F. Dubert, ILG",maps+"26"]],
  },
  {
    id:"cernada",short:"A voz da Cernada",symbol:"sound",audio:recordings.cernada,
    title:"De Ponte Vedra a Lugo, passa pola terra de quem fala.",
    note:"Escuita a Ana Corredoira. A sua granja está na Cernada, no concelho de Palas de Rei.",
    start:"PON",goal:"LUG",stops:[{label:"Granja da Cernada",places:{ULH:"Palas de Rei"}}],
    discovery:"O lugar de quem fala",
    fact:"A Cernada fica em Palas de Rei, na Ulhoa. Ana Corredoira trabalha ali numha granja familiar de produçom ecológica. Neste caso seguiches a origem da voz. O fragmento pertence ao programa Fálase, de Praza.gal.",
    source:recordings.cernada.source,more:[["A granja da Cernada · AECOC","https://www.aecoc.es/contenido-digital/aecoc-talks/ana-corredoira-i-d-i-para-vivir-congreso/"]],
  },
];
