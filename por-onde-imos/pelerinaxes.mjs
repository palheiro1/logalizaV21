// Cada resposta junta as paragens consecutivas da mesma comarca. Os oito
// dias do livro conservam-se por separado no diário que se abre na meta.
const special = "https://consellodacultura.gal/especiais/nos/";
const days = [
  [7283, "Ourense → Viana", "Às seis da manhá, os três saem da Alameda do Cruzeiro. Em Bucinhos, Vicente Risco desenha um cruzeiro pintado. A primeira noite é em Viana, no concelho de Chantada."],
  [7286, "Viana → Monterroso", "Em Campos deixam o itinerário do mapa e acabam por se perder. Vários rapazes guiam-nos por turnos até Monterroso."],
  [7300, "Monterroso → Palas de Rei", "Visitam a igreja románica de Esporiz e avistam o castro de Marçá. Em Palas recebe-os o boticário Avelino García Armesto."],
  [7303, "Palas de Rei → Lugo → Rábade", "A chuva desfai o plano de ir por Friol. Apanham o Castromil até Lugo e de tarde voltam a caminhar, por Outeiro de Rei até Rábade."],
  [7305, "Rábade → Vilalba", "Otero repara nas filas de bidos à beira da estrada. No Trobo, Risco desenha um cruzeiro. O poeta Noriega Varela espera por eles em Vilalba."],
  [7306, "Vilalba → As Pontes", "Em Candamil comem na taberna de um zoqueiro. Depois de Cabreiros, ao passar de Lugo à Corunha, Otero dá pola falta dos bidos na estrada."],
  [7307, "As Pontes → Ortigueira", "Com umha bolha no pé, Otero mal pode caminhar. Seguem de automóvel e param a contemplar os vales da serra Faladoira antes de chegar à ria."],
  [7308, "Ortigueira → Mera → Santo André de Teixido", "Umha lancha leva-os até Mera. Três amigos de Carinho guiam a subida à Capelada. Otero, ainda com o pé ferido, vai a cavalo até ao santuário, no concelho de Cedeira."],
];

// Coordenadas WGS84 (longitude, latitude). A linha a pontos liga lugares
// documentados por Afonso Mato, sem atribuir estradas atuais à viagem de 1927.
// Nomes Xeográficos da Xunta, monte Caxado e santuário. Ver docs/rotas.md.
const passages = [
  { code:"OUR", place:"Alameda do Cruzeiro", sites:[[-7.8631,42.3395]] },
  { code:"CHA", place:"A Barrela e Viana", date:"4 de julho de 1927",
    clue:"Otero, Risco e Ben-Cho-Shey passam pola Barrela e dormem em Viana, ao pé da serra do Faro.",
    mistakes:{VIA:"Há várias Vianas! A desta viagem fica na província de Lugo, perto da Barrela."},
    sites:[[-7.8609,42.3685],[-7.8713,42.4115],[-7.8756,42.4875],[-7.8136,42.5389],[-7.8535,42.5397],[-7.8475,42.5838]] },
  { code:"ULH", place:"Monterroso e Palas de Rei", date:"5 e 6 de julho",
    clue:"Uns rapazes ajudam-nos a chegar a Monterroso. No dia seguinte dormem em Palas de Rei. A comarca é a mesma.",
    sites:[[-7.8496,42.6255],[-7.8515,42.6317],[-7.8463,42.6829],[-7.8382,42.6891],[-7.8357,42.7919],[-7.8682,42.8741]] },
  { code:"LUG", place:"Da muralha a Rábade", date:"7 de julho",
    clue:"Chove. Apanham a carreira até à cidade da muralha romana e seguem a pé até Rábade.",
    sites:[[-7.5567,43.0077],[-7.6143,43.102],[-7.6247,43.1213]] },
  { code:"TCH", place:"O Trobo e Vilalba", date:"8 de julho",
    clue:"Entre filas de bidos caminham até Vilalba. À chegada espera por eles o poeta Noriega Varela.",
    sites:[[-7.6276,43.1397],[-7.6401,43.179],[-7.6821,43.2969]] },
  { code:"EUM", place:"As Pontes de Garcia Rodríguez", date:"9 de julho",
    clue:"Depois de comer em Candamil, deixam a província de Lugo e descem às Pontes de Garcia Rodríguez.",
    sites:[[-7.7799,43.3552],[-7.8442,43.4445]] },
  { code:"ORT", place:"Ortigueira, Mera e Santo André de Teixido",
    sites:[[-7.8221,43.5122],[-7.8949,43.6221],[-7.8526,43.6833],[-7.9076,43.6691],[-7.9842,43.7086]] },
];

export const pelerinaxes = {
  id:"pelerinaxes", short:"Pelerinaxes · 1927", symbol:"walk",
  title:"De Ourense a Santo André de Teixido com a geraçom Nós.",
  shareTitle:"Pelerinaxes · De Ourense a Santo André de Teixido com Otero, Risco e Ben-Cho-Shey.",
  route:passages.map(stop=>stop.code),
  passages,
  diary:days.map(([id,title,story],i)=>({
    date:(i+4)+" de julho", title, story, url:special+"detalle_pelerinaxes.php?c="+id,
  })),
  discovery:"Um mapa de mais de dous metros",
  fact:"A ideia foi de Ben-Cho-Shey, que já fora a Teixido duas vezes desde Carinho. Ramón Otero Pedrayo traçou a rota num rolo de mais de dous metros, com a ajuda do mapa de Fontán. Oito dias de viagem dérom um livro, Pelerinaxes, com texto de Otero e desenhos de Risco.",
  source:["Pelerinaxes · Consello da Cultura Galega",special+"pelerinaxes.php"],
};
