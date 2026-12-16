export type Question = {
  context: string;
  prompt: string;
  explanation: string;
  options: [string, string, string, string];
  correct: number; // Índice da resposta, de 0 (A) a 3 (D).
};

// A ordem das perguntas e das opçons faz parte dos desafios partilhados.
export const questions: Question[] = [
  {
    context:
      "O Ulha nasce sob as raízes de umha árvore em Olveda, em Antas de Ulha, e desemboca na ria de Arousa, em Catoira. É o segundo rio mais longo do país.",
    prompt: "Quantos quilómetros percorre, aproximadamente?",
    options: ["132 km", "91 km", "206 km", "185 km"],
    correct: 0,
    explanation:
      "O Ulha percorre uns 132 km. Boa parte do seu curso serve de limite entre as províncias da Corunha e Ponte Vedra.",
  },
  {
    context:
      "O Entrudo galego é famoso polas suas máscaras, cada umha com um traje, um comportamento e um significado próprios.",
    prompt: "Que é típico dos Felos de Maceda?",
    options: [
      "Umha bexiga com a que fam ruído.",
      "Um sorriso socarrom e a figura de um animal",
      "O rosto descoberto e um pucho",
      "Um traje feito com partes do milho",
    ],
    correct: 1,
    explanation:
      "Repara no alto da máscara. Sobre o sorriso do Felo há um animal da serra de Sam Mamede, muitas vezes umha ave de rapina.",
  },
  {
    context:
      "A vaca cachena é originária do sudoeste ourensam, dos montes do Xurés, do Leboreiro e do Quinxo.",
    prompt: "Que nos revela o nome «cachena» sobre o aspeto desta vaca?",
    options: [
      "É pequena",
      "Tem os glúteos grandes",
      "Tem os cornos grossos",
      "Tem umha cabeça enorme",
    ],
    correct: 0,
    explanation:
      "Um cacheno é um pedaço pequeno. Daí vem o nome desta vaca de pouca altura, por grandes que sejam os cornos.",
  },
  {
    context:
      "O Minho é o rio mais longo da Galiza. Passa por dez comarcas galegas antes de chegar ao Atlântico.",
    prompt: "Que forma o Minho na sua desembocadura?",
    options: ["Umha ria", "Umha baía", "Um delta", "Um esteiro"],
    correct: 3,
    explanation:
      "Num esteiro, a maré faz entrar água salgada polo rio acima. Na Guarda, a água das praias fluviais fica mais salgada ao subir a maré.",
  },
  {
    context:
      "A Pena do Equilíbrio é um enorme bloco de granito quase esférico. Descansa sobre umha superfície de apenas uns centímetros!",
    prompt: "Em que comarca se encontra esta pena?",
    options: ["Carvalhinho", "Paradanta", "Ulhoa", "Condado"],
    correct: 3,
    explanation:
      "A pena fica em Ponte Areias, no Condado. O que a mantém de pé é a posiçom do seu centro de gravidade sobre a estreita base de apoio.",
  },
  {
    context:
      "Com mais de sete quilómetros de comprimento, a praia de Carnota é considerada a mais longa da Galiza.",
    prompt:
      "Que largura aproximada cita a Guía Repsol para este areal na maré baixa?",
    options: ["50 metros", "200 metros", "500 metros", "800 metros"],
    correct: 2,
    explanation:
      "Em certos treitos, o mar deixa à vista meio quilómetro de areia, ou ainda mais. A largura depende da maré e do ponto da praia onde a midas.",
  },
  {
    context:
      "Com os seus 1.935 metros, o Mustalhar é um dos picos mais altos da Galiza. Coroa a serra que dá nome à sua comarca.",
    prompt: "De que comarca falamos?",
    options: ["Xurés", "Seabra", "Ancares", "Ortegal"],
    correct: 2,
    explanation:
      "Do Piornedo, no concelho de Cervantes, parte umha das rotas que sobem ao Mustalhar, o cume mais alto dos Ancares lucenses.",
  },
  {
    context: "O rio Eu mede 99 km e desemboca no mar Cantábrico.",
    prompt: "Por quantas comarcas passa?",
    options: ["2", "3", "4", "6"],
    correct: 2,
    explanation:
      "O Eu passa polo Burom, pola Terra Chá, pola Marinha e pola Terra de Návia-Eu.",
  },
  {
    context:
      "Em 1494 saiu do prelo, na comarca de Monte Rei, um dos primeiros livros impressos na Galiza.",
    prompt: "Qual era o seu título?",
    options: [
      "Missas e liturgias",
      "Boletim auriense",
      "Missale Auriense",
      "Rosae lisérgico",
    ],
    correct: 2,
    explanation:
      "Era o missal da diocese de Ourense. Escrito em latim, incluía as missas das festas de santos galegos.",
  },
  {
    context:
      "Em 1893 começou a tomar forma o Parque do Passatempo, ligado aos irmans indianos García Naveira. Com relevos, mapas e cenas históricas, o parque era umha escola ao ar livre.",
    prompt: "Em que cabeça de comarca está situado?",
    options: ["Ordes", "Carvalho", "Estrada", "Betanços"],
    correct: 3,
    explanation:
      "No Parque do Passatempo de Betanços, até as conchas do Estanque do Retiro contam histórias de viagens. Faziam parte da coleçom de Juan García Naveira.",
  },
  {
    context:
      "«Memorias dun neno labrego», de Xosé Neira Vilas, é o romance mais lido e reeditado da literatura galega. Saiu do prelo em Buenos Aires a 5 de janeiro de 1961.",
    prompt: "Quem ilustrou a segunda ediçom, publicada na Galiza em 1968?",
    options: [
      "Isaac Díaz Pardo",
      "Jaime Quessada",
      "Maruja Malho",
      "Urbano Lugrís",
    ],
    correct: 0,
    explanation:
      "Os desenhos de Isaac Díaz Pardo dérom rosto a Balbino na ediçom que Ediciós do Castro publicou em 1968.",
  },
  {
    context:
      "O Monte Louro é umha elevaçom granítica de uns 241 metros em Muros, à entrada da ria de Muros e Noia.",
    prompt: "Que tem de particular este lugar?",
    options: [
      "Aqui começa a comarca do Barbança",
      "Aqui topamos o Castro de Baronha",
      "Aqui rematam as Rias Baixas",
      "É onde mais chove da Galiza",
    ],
    correct: 2,
    explanation:
      "A ria de Muros e Noia é a mais setentrional das Rias Baixas. O Monte Louro guarda a entrada polo norte.",
  },
  {
    context:
      "Manuel García Barros (1876–1972), da Estrada, foi mestre de escola, jornalista e escritor. Dedicou a vida à defesa da língua, da cultura e do povo rural galego.",
    prompt: "Com que pseudónimo era conhecido?",
    options: ["O Xocas", "Seichoubem", "Tio Marcos da Portela", "Ken Keirades"],
    correct: 3,
    explanation:
      "Lê «Ken Keirades» em voz alta. Com esse jogo de palavras, García Barros assinava na imprensa as suas «Rexoubas».",
  },
  {
    context:
      "Esta formaçom de quartzo guarda na pedra a história de um choque de continentes. Estima-se que aqui se unírom Gondwana, a sul, e Laurússia, a norte.",
    prompt: "De que monte falamos?",
    options: ["Monte Pio", "Pico da Nevosa", "Pico Sacro", "Monte da Condesa"],
    correct: 2,
    explanation:
      "O perfil do Pico Sacro, em Boqueixom, deve-se a um grande filom de quartzo que encheu umha falha na rocha.",
  },
  {
    context:
      "Nieves Fariza Alonso (Cambados, 1911 – Vigo, 1975) foi umha mestra, sindicalista e ativista galega, pioneira na defesa dos direitos das mulheres.",
    prompt: "Qual destes era um dos seus muitos alcumes?",
    options: ["A Desenterramortos", "A Chefa", "A Roxa", "A Farizeira"],
    correct: 0,
    explanation:
      "O alcume lembra a sua luita polas pensons das viúvas dos trabalhadores do caminho de ferro que morriam de silicose.",
  },
  {
    context:
      "Na Cova Eirós, na ladeira norte do monte Penedo, na serra do Oríbio, em Triacastela, apareceu a primeira mostra de arte rupestre paleolítica galega. As pinturas e gravuras poderiam ter até 30.000 anos.",
    prompt: "Em que ano se tornou público o achado?",
    options: ["1966", "1978", "2001", "2012"],
    correct: 3,
    explanation:
      "Em 2012, quando se anunciou o achado, já se tinham identificado na gruta umas setenta pinturas e gravuras paleolíticas.",
  },
  {
    context:
      "Em cabo Tourinham, no concelho de Mugia, em plena Costa da Morte, podemos ver os últimos raios de sol da Europa continental.",
    prompt: "Em que altura do ano acontece isto?",
    options: [
      "A 23 de junho",
      "De 21 de março a 25 de abril e de 13 de agosto a 22 de setembro",
      "De segundas a quintas",
      "De 1 de janeiro a 1 de abril",
    ],
    correct: 1,
    explanation:
      "A hora do solpor depende também da latitude. Ao longo do ano muda o lugar da Europa continental onde o sol se põe por último. Tourinham ganha a vez perto dos equinócios.",
  },
  {
    context:
      "As Salinas do Ulhó, no concelho de Vila Boa, comarca do Morraço, som o maior complexo salineiro que se conserva na Galiza.",
    prompt: "A que época remontam as suas origens?",
    options: [
      "Aos séculos XVI e XVII",
      "Aos princípios do século XX",
      "Ao século V",
      "À Idade do Bronze",
    ],
    correct: 0,
    explanation:
      "As primeiras iniciativas remontam ao século XVI. Em 1694, as salinas passárom às maos dos jesuítas de Ponte Vedra.",
  },
  {
    context:
      "Nasce em Pedrafita do Cebreiro, percorre de norte a sul a serra do Courel ao longo de 54 km e deságua no Sil, em Águas Mestas (Quiroga). Se isto nom foi pista abondo, direi-che que Uxío Novoneyra lhe dedicou vários poemas.",
    prompt: "De que rio falamos?",
    options: ["O Eu", "O Minho", "O Asma", "O Lor"],
    correct: 3,
    explanation:
      "O Lor atravessa a terra natal de Novoneyra. Em «Os eidos», o poeta levou aos versos a paisagem e a fala do Courel.",
  },
  {
    context:
      "O Pedregal de Irímia, vestígio de um antigo glaciar, baixa pola serra de Meira. Ali nasce o Minho, que percorre 340 km antes de chegar ao Atlântico.",
    prompt: "Em que comarca galega está o Pedregal?",
    options: ["Marinha", "Lugo", "Ancares", "Terra Chá"],
    correct: 3,
    explanation:
      "Por baixo dos blocos do Pedregal já corre a água do Minho. No mapa comarcal da Galiza, o concelho de Meira pertence à Terra Chá.",
  },
  {
    context:
      "Conta-se que este doce típico da Terra de Melide já se fazia nos mosteiros galegos na Idade Média. Dava energia e era doado de conservar para quem peregrinava a Compostela.",
    prompt: "De que lambetada estamos a falar?",
    options: ["Filhoa", "Bica", "Marrucho", "Melindre"],
    correct: 3,
    explanation:
      "O banho de açúcar dá ao melindre essa cobertura branca e brilhante que se vê nas rosquinhas de Melide.",
  },
  {
    context:
      "Este parque natural acolhe um dos bosques atlânticos de ribeira melhor conservados da Europa.",
    prompt: "De que fermoso lugar estamos a falar?",
    options: [
      "Ilhas Cíes",
      "Dunas de Corrubedo",
      "Cotorredondo",
      "Fragas do Eume",
    ],
    correct: 3,
    explanation:
      "Entre as árvores das Fragas do Eume ergue-se o mosteiro de Caaveiro, num alto entre os rios Eume e Sesim.",
  },
  {
    context:
      "Entre as rochas de Coristanco, Santa Comba, Carvalho e Tordoia, a 380–540 metros de altitude, floresce a Centaurea ultreiae. Esta flor única no mundo está em perigo de extinçom e ameaçada polos parques eólicos.",
    prompt: "Em que comarcas da Galiza podemos topá-la?",
    options: [
      "Eume, Corunha e Betanços",
      "Ordes, Costa da Morte e Bergantinhos",
      "Salnês, Ponte Vedra e Caldas",
      "Trasancos, Eume e Ortegal",
    ],
    correct: 1,
    explanation:
      "Tordoia fica em Ordes, Santa Comba na Costa da Morte e Coristanco e Carvalho em Bergantinhos. Comunmente esta flor conhece-se como Silva Pando, nome do botánico galego que a descreveu.",
  },
  {
    context:
      "O que mais chama a atençom deste castelo trasanqueiro é a sua situaçom. Outras fortalezas erguem-se no alto dos montes, mas esta fica agochada entre vales e montanhas.",
    prompt: "De que castelo falamos?",
    options: [
      "Castelo de Soutomaior",
      "Castelo de Sam Filipe",
      "Castelo de Moeche",
      "Castelo de Castro Caldelas",
    ],
    correct: 2,
    explanation:
      "Cada ano, o Festival Irmandinho de Moeche recorda a revolta com um assalto simbólico ao castelo.",
  },
  {
    context:
      "Com 2.127 metros, Pena Trevinca é o ponto mais alto da Galiza e umha referência da alta montanha no noroeste peninsular.",
    prompt: "De que serra é o cume mais alto?",
    options: [
      "Serra do Candam",
      "Serra do Galinheiro",
      "Serra do Suído",
      "Serra do Eixo",
    ],
    correct: 3,
    explanation:
      "A serra do Eixo ergue-se entre Valdeorras e Seabra. É nela que a Galiza atinge os 2.127 metros de Pena Trevinca.",
  },
  {
    context:
      "Este rio nasce na serra do Suído, no concelho de Aviom. E se pensavas que o concelho se chama assim por ser esse o transporte habitual da vizinhança, estavas num erro!",
    prompt: "De que rio estamos a falar?",
    options: ["Rio Asma", "Rio Arnoia", "Rio Ávia", "Rio Límia"],
    correct: 2,
    explanation:
      "O nome de Ribadávia dá umha pista. É ali, no Ribeiro, que o Ávia entrega as suas águas ao Minho.",
  },
  {
    context:
      "Diz a lenda que quem suspeita ter mal de olho deve acudir à romaria de Sam Cámpio de Longe. Para expulsar o meigalho, há que dar nove voltas aos dous cruzeiros do adro da igreja.",
    prompt: "A que concelho do Baixo Minho peregrinam milheiros de pessoas?",
    options: ["Tominho", "Goiam", "Tui", "Oia"],
    correct: 0,
    explanation:
      "O santuário fica na paróquia de Figueiró, que pertence ao concelho de Tominho.",
  },
  {
    context:
      "O mapa da Galiza do que somos herdeiras, foi feito no século XIX por Domingo Fontam, geógrafo e matemático galego que dedicou mais de 17 anos a percorrer o território, a pé e a cavalo, para elaborar o primeiro mapa topográfico feito com métodos científicos modernos na península.",
    prompt: "Saberias dizer qual foi o quilómetro zero?",
    options: [
      "O nascimento do rio Minho",
      "A torre da Berenguela",
      "O castelo de Pambre",
      "A catedral de Mondonhedo",
    ],
    correct: 1,
    explanation:
      "Fontam partiu da torre do relógio da catedral de Compostela. Desde a Berenguela começou a traçar a rede de triângulos com que mediu o país.",
  },
  {
    context:
      "A Depressom Meridiana atravessa o país de norte a sul, seguindo o meridiano 8° 40′ O.",
    prompt: "Qual destas construçons acompanha boa parte da depressom?",
    options: ["A muralha de Lugo", "O rio Minho", "A AP-9", "A ponte de Rande"],
    correct: 2,
    explanation:
      "Esta sucessom de terras baixas estende-se de norte a sul até Tui. A autoestrada do Atlântico aproveita parte desse corredor natural.",
  },
  {
    context:
      "Castromao deu acobilho à tribo celta dos coelerni. É um dos melhores exemplos da cultura castreja do noroeste da Península Ibérica.",
    prompt: "Em que comarca podemos topá-lo?",
    options: ["Baixo Minho", "Terra de Celanova", "Baixa Límia", "Chantada"],
    correct: 1,
    explanation:
      "Em Castromao, em Celanova, apareceu umha placa de bronze do ano 132. Guarda em latim um pacto de hospitalidade dos coelernos.",
  },
  {
    context: "",
    prompt: "De que comarca é esta silhueta?",
    options: ["Seabra", "Cabreira", "Ulhoa", "Ortegal"],
    correct: 0,
    explanation:
      "É Seabra. Umha boa pista para a encontrares no mapa é o seu lago de origem glaciar, a sudeste de Pena Trevinca.",
  },
  {
    context: "",
    prompt: "De que comarca é este brasom?",
    options: ["Marinhas", "Marinha", "Lugo", "Compostela"],
    correct: 1,
    explanation:
      "É a Marinha, no litoral cantábrico, onde ficam Viveiro e Ribadeu. «As Marinhas», no plural, é a comarca de Betanços.",
  },
  {
    context:
      "O Carvalho Grande de Cartelos vive em Carvalhedo, na comarca de Chantada. Tem fama de ser o carvalho mais longevo do país.",
    prompt: "Que idade lhe atribuiu um estudo de 1967?",
    options: ["200 anos", "700 anos", "1.500 anos", "2.000 anos"],
    correct: 3,
    explanation:
      "Os 2.000 anos som umha estimativa feita em 1967. Há outras estimativas para este carvalho e a sua idade exata continua por saber.",
  },
  {
    context:
      "Por volta de 25 a. C., o imperador romano Augusto mandou cunhar moedas de bronze para financiar as guerras. Entre as primeiras moedas da Galiza estám estas, atribuídas a Lucus Augusti.",
    prompt: "Por que nome se conhecem estas moedas?",
    options: ["Escudos", "Ecus", "Casaios", "Caetras"],
    correct: 3,
    explanation:
      "O nome vem da caetra, o escudo redondo representado no reverso. Na outra face aparece o retrato de Augusto.",
  },
  {
    context: "",
    prompt: "Que concelho nom forma parte da comarca do Courel?",
    options: ["Quiroga", "Folgoso do Courel", "Rua", "Ribas de Sil"],
    correct: 2,
    explanation:
      "A Rua fica em Valdeorras. No mapa comarcal, o Courel reúne Folgoso do Courel, Quiroga e Ribas de Sil.",
  },
  {
    context:
      "José Luís Castro Veiga (1915–1965), natural do Corgo, é considerado o último guerrilheiro antifranquista galego morto em confronto armado.",
    prompt: "Como era conhecido popularmente?",
    options: ["O Aviador", "O Português", "O Pequeno", "O Piloto"],
    correct: 3,
    explanation:
      "Antes de se tornar guerrilheiro, Castro Veiga serviu na aviaçom republicana. Daí o alcume de «O Piloto».",
  },
  {
    context:
      "Longe de sermos um povo manso, mil vezes nos revolvemos contra os poderosos. Vaia a nossa lembrança às mulheres e aos homens de Oseira que enfrentárom a Igreja e a Guarda Civil para impedir o espólio do baldaquino barroco do mosteiro.",
    prompt: "Em que ano aconteceu o massacre de Oseira?",
    options: ["1909", "1936", "1950", "1963"],
    correct: 0,
    explanation:
      "A 22 de abril de 1909, a Guarda Civil abriu fogo contra a vizinhança em Oseira. Sete pessoas morrêrom ali e outras duas nos dias seguintes.",
  },
  {
    context:
      "Galiza irredenta ou Galiza estremeira é o nome dos territórios de língua e cultura galegas situados fora dos limites autonómicos.",
    prompt: "Quantas comarcas a componhem no mapa da Galiza?",
    options: ["3", "5", "6", "7"],
    correct: 1,
    explanation:
      "Som cinco. De norte a sul, a Terra de Návia-Eu, o Vale do Íbias, o Berzo, a Cabreira e Seabra.",
  },
  {
    context:
      "A Grande Revolta Irmandinha (1467–1469) foi umha das maiores revoltas sociais da Europa do século XV. Os castelos e fortalezas, focos de banditismo, extorsom e violência feudal, estavam na mira destas revoltas.",
    prompt: "Quantos castelos e fortalezas achas que lográrom derrubar?",
    options: ["Ao redor de 25", "Uns 50", "87", "Perto de 130"],
    correct: 3,
    explanation:
      "A conta inclui torres e outras fortificaçons senhoriais. Daí que se fale de cerca de 130 fortalezas derrubadas na revolta.",
  },
  {
    context:
      "Com uns 610 metros, os cantís de Vixía Herbeira contam-se entre os mais altos da Europa continental. Mas o realmente único está sob os nossos pés. Aqui vemos rochas que costumam estar a dúzias de quilómetros de profundidade.",
    prompt: "Que serra aflorou das entranhas da Terra no norte da Galiza?",
    options: [
      "Serra de Queixa",
      "Serra do Candam",
      "Serra do Suído",
      "Serra da Capelada",
    ],
    correct: 3,
    explanation:
      "Na serra da Capelada, as peridotitas que pisamos em Vixía Herbeira formárom-se no manto terrestre, por baixo da crosta.",
  },
];
