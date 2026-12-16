const sanSimon = ["Sam Simom da Costa · Agacal","https://experienciasdecalidade.gal/gl/de-onde-ves-sendo/dop-san-simon-da-costa"];
const cebreiro = ["Zebreiro · Agacal","https://experienciasdecalidade.gal/gl/produtos-de-sempre/dop-cebreiro"];
const pao = ["Pam de Ceia · Agacal","https://agacal.xunta.gal/sites/default/files/calidade-alimentaria/panaderia-e-reposteria/ficha-tecnica-ixp-pan-de-cea-2022.pdf#page=2"];
const ribeiro = ["O Ribeiro · Agacal","https://experienciasdecalidade.gal/gl/produtos-de-sempre/do-ribeiro"];
const sacra = ["Ribeira Sacra · Agacal","https://experienciasdecalidade.gal/gl/produtos-de-sempre/do-ribeira-sacra"];
const mexilhom = ["Mexilhom de Galicia · Conselho Regulador","https://www.mexillondegalicia.org/wp-content/uploads/2015/04/dossier_mexillongalicia_cast.pdf#page=2"];

export const flavours = [
  {
    id:"queijos", short:"Dous queijos de vaca",
    title:"Da Corunha ao Berzo com dous queijos na mochila.",
    note:"Procura o de Sam Simom da Costa e o do Zebreiro em duas comarcas produtoras.",
    start:"COR",goal:"BEZ",
    stops:[
      {label:"Sam Simom da Costa",places:{TCH:"Vilalba"}},
      {label:"Zebreiro",places:{ANC:"Pedra Fita do Zebreiro",BUR:"Fonsagrada",COU:"Folgoso do Courel",SAR:"Samos",LUG:"Castro Verde"}},
    ],
    discovery:"Como reconhecê-los sem provar?",
    fact:"O de Sam Simom da Costa afuma-se com madeira de vidoeiro e tem forma de pera. O do Zebreiro parece um cogumelo. Apesar do nome, a sua zona de produçom estende-se a concelhos de cinco comarcas deste mapa.",
    source: sanSimon, more:[cebreiro],
  },
  {
    id:"arrieiros",short:"O vinho dos arrieiros",symbol:"walk",
    title:"Leva o vinho do Ribeiro a Compostela polo caminho dos arrieiros.",
    note:"Segue a rota da Geira e dos Arrieiros a partir de Cortegada.",
    route:["RIB","CAR","TAV","COM"],
    discovery:"O que se levava polo caminho",
    fact:"A rota da Geira e dos Arrieiros liga Braga a Compostela. Nos últimos 92 quilómetros coincide com um dos caminhos que usavam os arrieiros para transportar o vinho do Ribeiro até Santiago.",
    source:["A Geira e os Arrieiros · Concelho de Forcarei","https://forcarei.gal/camino-da-geira-e-dos-arrieiros/"],
  },
  {
    id:"vinhos",short:"Três denominaçons de origem",
    title:"De Vigo a Valdeorras por três terras de vinho.",
    note:"Antes da meta, recolhe vinho em Salvaterra ou Cambados, em Ribad’Ávia e em Amandi ou Chantada.",
    start:"VIG",goal:"VDO",
    stops:[
      {label:"Rias Baixas",places:{CND:"Salvaterra",SAL:"Cambados"}},
      {label:"Ribeiro",places:{RIB:"Ribad’Ávia"}},
      {label:"Ribeira Sacra",places:{CHA:"Chantada",TLE:"Amandi"}},
    ],
    discovery:"Quatro vinhos no fim da viagem",
    fact:"O Condado do Tea e o vale do Salnês dam nome a duas subzonas das Rias Baixas. Também Amandi e Chantada partilham denominaçom, a da Ribeira Sacra. Na meta espera-te umha quarta denominaçom, Valdeorras.",
    source: sacra,more:[["Rias Baixas · Agacal","https://experienciasdecalidade.gal/es/de-donde-somos/do-rias-baixas"],ribeiro,["Vinhos da Galiza · Agacal","https://experienciasdecalidade.gal/gl/de-onde-ves-sendo"]],
  },
  {
    id:"oficios", short:"Da lousa à conserva",
    title:"Das pedreiras de Valdeorras às conserveiras de Boiro.",
    note:"Polo caminho, passa por um dos centros de olaria de Gundivós ou Ninhodáguia.",
    start:"VDO",goal:"BAR",
    stops:[{label:"Olaria",places:{TLE:"Gundivós",ARN:"Ninhodáguia"}}],
    discovery:"Pedra, barro e mar",
    fact:"Valdeorras concentra pedreiras de lousa. Para conhecer o trabalho do barro podias ir a Gundivós, em Sober, ou a Ninhodáguia, em Junqueira de Espadaneda. Na Barbança, a conserva guarda a memória do trabalho ligado à ria de Arouça.",
    source:["A lousa · Enciclopedia Galega Universal","https://egu.xunta.gal/gl/termo/146024/lousa"],more:[["A olaria · Turismo de Galicia","https://www.turismo.gal/docs/mdaw/mtiw/~edisp/turga120003.pdf?langId=es_ES#page=24"],["A conserva · Barbanza Arousa","https://barbanzarousa.gal/noticias/O-MUSEO-DA-CONSERVA-DE-BOIRO%3A-HISTORIA%2C-PATRIMONIO-INDUSTRIAL-E-IDENTIDADE-DE-BARBANZA-AROUSA/"]],
  },
  {
    id:"castanhas",short:"Dous soutos para o magusto",
    title:"De Compostela ao Berzo, recolhe castanhas em duas comarcas.",
    note:"Um souto da zona protegida na província da Corunha e outro na de Lugo.",
    start:"COM",goal:"BEZ",
    stops:[
      {label:"Souto corunhês",places:{ARC:"Boimorto",TME:"Sobrado"}},
      {label:"Souto luguês",places:{TCH:"Vilalba",LUG:"Lugo",ULH:"Palas de Rei",CHA:"Chantada",BUR:"Fonsagrada",ANC:"Cervantes",SAR:"Samos",COU:"Folgoso do Courel",TLE:"Sober"}},
    ],
    discovery:"A geografia da castanha",
    fact:"Na província da Corunha, a indicaçom geográfica protegida inclui toda a Terra de Melide e só dous concelhos da comarca de Arçua, Arçua e Boimorto. Na de Lugo abrange todos os concelhos agás os da Marinha.",
    source:["Castanha de Galicia · Agacal","https://experienciasdecalidade.gal/gl/produtos-de-tempada/ixp-castana-de-galicia"],
  },
  {
    id:"jantar",short:"Um jantar em quatro paragens",
    title:"Da Corunha a Vigo, reúne um jantar de quatro comarcas.",
    note:"Leva queijo de Vilalba ou Arçua, pam de Ceia, vinho de Ribad’Ávia ou Chantada e mexilhons de Noia ou Cambados.",
    start:"COR",goal:"VIG",
    stops:[
      {label:"Queijo",places:{TCH:"Vilalba",ARC:"Arçua"}},
      {label:"Pam",places:{CAR:"Sam Cristovo de Ceia"}},
      {label:"Vinho",places:{RIB:"Ribad’Ávia",CHA:"Chantada"}},
      {label:"Mexilhons",places:{MUR:"Noia",SAL:"Cambados"}},
    ],
    discovery:"Do forno à bateia",
    fact:"O pam de Ceia coze-se em fornos de granito aquecidos com lenha. Os mexilhons medram em cordas penduradas das bateias. Podias ir buscá-los à ria de Muros e Noia ou à de Arouça.",
    source:pao,more:[mexilhom,sanSimon,["Arçua-Ulhoa · Agacal","https://experienciasdecalidade.gal/gl/de-onde-ves-sendo/dop-arzua-ulloa"],ribeiro,sacra],
  },
];
