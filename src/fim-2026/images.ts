import meridianMap from "../assets/comarcas-recorte.webp";

type QuestionImage = {
  src: string;
  alt: string;
  position?: string;
  contain?: boolean;
  caption?: string;
  credit?: {
    author: string;
    page: string;
    license: string;
    licenseUrl: string;
  };
};

// Mesma ordem que em questions.ts. As legendas identificam as imagens
// de contexto quando o lugar fotografado nom é o da pergunta.
export const images: QuestionImage[] = [
  {
    src: "/images/comarcas/arc/arcua2.jpg",
    alt: "Ponte de pedra sobre o Ulha, com a vila ao fundo.",
    position: "50% 77%",
  },
  {
    src: "/images/comarcas/arn/arnoia3.jpg",
    alt: "Dous Felos de Maceda com os seus trajes de Entrudo.",
    position: "50% 100%",
  },
  {
    src: "/images/comarcas/bal/baixalimia3.jpg",
    alt: "Umha vaca cachena no prado.",
    position: "50% 4%",
  },
  {
    src: "/images/comarcas/bam/baixominho2.jpg",
    alt: "O Minho no seu encontro com o Atlântico.",
  },
  {
    src: "/images/comarcas/cnd/condado2.jpg",
    alt: "A Pena do Equilíbrio, apoiada num ponto diminuto sobre outra rocha.",
    position: "50% 23%",
  },
  {
    src: "/fim-2026/6.jpg",
    alt: "A praia de Carnota.",
    credit: {
      author: "amaianos",
      page: "https://commons.wikimedia.org/wiki/File:Praia_de_Carnota_(6225730636).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    },
  },
  {
    src: "/images/comarcas/anc/ancares2.jpg",
    alt: "O cume do Mustalhar acima dos vales.",
  },
  {
    src: "/images/comarcas/bur/burom2.jpg",
    alt: "O rio Eu entre prados e montes.",
  },
  {
    src: "/images/comarcas/mon/monterei4.jpg",
    alt: "O castelo de Monte Rei no alto dum outeiro.",
  },
  {
    src: "/images/comarcas/mas/marinhas3.jpg",
    alt: "Relógios de pedra no Parque do Passatempo.",
    position: "50% 18%",
  },
  {
    src: "/images/comarcas/dec/deca6.jpg",
    alt: "Xosé Neira Vilas diante dum microfone.",
    position: "50% 4%",
  },
  {
    src: "/images/comarcas/mur/muros-noia2.jpg",
    alt: "Monte Louro iluminado polo sol acima da névoa.",
  },
  {
    src: "/images/comarcas/tav/taveiros6.jpg",
    alt: "Retrato de Manuel Garcia Barros com chapeu escuro.",
    position: "50% 26%",
  },
  {
    src: "/images/comarcas/com/compostela2.jpg",
    alt: "Um pico de perfil triangular entre as nuvens.",
    position: "50% 62%",
  },
  {
    src: "/images/comarcas/sal/salnes6.jpg",
    alt: "Fotografia antiga de Nieves Fariza Alonso.",
    position: "50% 0%",
  },
  {
    src: "/images/comarcas/sar/sarria3.jpg",
    alt: "Traços de arte rupestre na parede da Caverna Eirós.",
  },
  {
    src: "/images/comarcas/cos/costadamorte2.jpg",
    alt: "O farol do cabo Tourinham à luz do solpor.",
  },
  {
    src: "/images/comarcas/mor/morraco4.jpg",
    alt: "Pessoas a caminhar sobre o muro das Salinas do Ulhó.",
  },
  {
    src: "/images/comarcas/cou/courel2.jpg",
    alt: "Um rio encaixado entre as ladeiras arborizadas do Courel.",
  },
  {
    src: "/images/comarcas/tch/terracha2.jpg",
    alt: "A água que brota entre as pedras do Pedregal de Irímia.",
  },
  {
    src: "/images/comarcas/tme/terrademelide3.jpg",
    alt: "Pequenas roscas cobertas de açúcar.",
  },
  {
    src: "/images/comarcas/eum/eume2.jpg",
    alt: "Vista aérea do rio entre as fragas.",
  },
  {
    src: "/images/comarcas/ord/ordes3.jpg",
    alt: "Flor amarela da Centaurea ultreiae.",
  },
  {
    src: "/images/comarcas/tra/trasancos4.jpg",
    alt: "As ameias dum castelo de Trasancos vistas do pátio.",
    position: "50% 38%",
  },
  {
    src: "/images/comarcas/vdo/valdeorras2.jpg",
    alt: "A paisagem de alta montanha de Pena Trevinca.",
  },
  {
    src: "/images/comarcas/rib/ribeiro2.jpg",
    alt: "Casas e árvores na beira do rio.",
  },
  {
    src: "/fim-2026/27.jpg",
    alt: "Igreja de Sam Martinho e Sam Cámpio de Figueiró.",
    contain: true,
    credit: {
      author: "HombreDHojalata",
      page: "https://commons.wikimedia.org/wiki/File:S._Marti%C3%B1o_e_S._Campio_de_Figueir%C3%B3,_igrexa_parroquial.jpg",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
  },
  {
    src: "/fim-2026/carta-1845.jpg",
    alt: "Carta Geométrica de Galicia, de Domingo Fontam, publicada em 1845.",
    position: "50% 0%",
    credit: {
      author: "Domingo Fontán · 1845",
      page: "https://commons.wikimedia.org/wiki/File:Carta_Xeom%C3%A9trica_de_Galicia_-Domingo-Fontan.jpg",
      license: "Domínio público",
      licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    },
  },
  {
    src: meridianMap,
    alt: "Mapa do eixo de Caldas a Ponte Vedra.",
  },
  {
    src: "/images/comarcas/cel/celanova2.jpg",
    alt: "Vista aérea das construçons circulares de Castromao.",
  },
  {
    src: "/images/comarcas/sea/mapa_seabra.png",
    alt: "Silhueta compacta, com um pequeno saliente ao oeste e dous lóbulos a sul.",
    contain: true,
  },
  {
    src: "/images/comarcas/mar/marinha7.jpg",
    alt: "Brasom vermelho com umha chave dourada sobre um cálice entre cruzes brancas.",
    contain: true,
  },
  {
    src: "/fim-2026/33.jpg",
    alt: "O Carvalho Grande de Cartelos.",
    contain: true,
    credit: {
      author: "Ogalego.gal",
      page: "https://commons.wikimedia.org/wiki/File:Carballocartelos.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
  {
    src: "/fim-2026/34.jpg",
    alt: "As duas faces de umha moeda de bronze de Lucus Augusti.",
    contain: true,
    credit: {
      author: "Numismática Pliego",
      page: "https://commons.wikimedia.org/wiki/File:Luco_Augusti_Lugo_as_19559.jpg",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
  },
  {
    src: "/images/comarcas/cou/courel3.jpg",
    alt: "Um vale do Courel, com flores cor de púrpura em primeiro plano.",
  },
  {
    src: "/images/comarcas/vdo/valdeorras6.jpg",
    alt: "Fotografia histórica dum grupo de guerrilheiros.",
    caption: "A guerrilha antifranquista",
    position: "50% 0%",
  },
  {
    src: "/images/comarcas/car/carvalhinho4.jpg",
    alt: "Fachada do mosteiro de Oseira.",
  },
  {
    src: "/images/comarcas/bez/berzo2.jpg",
    alt: "Montes de terra avermelhada entre castinheiros.",
    caption: "As Médulas · Berzo",
  },
  {
    src: "/images/comarcas/tca/terradecaldelas4.jpg",
    alt: "Fortaleza medieval por cima dos telhados da vila.",
    caption: "Castelo de Castro Caldelas",
  },
  {
    src: "/images/comarcas/ort/ortegal5.jpg",
    alt: "Santo André de Teixido entre a ladeira e o mar, com os cantís ao fundo.",
    caption: "Santo André de Teixido, na mesma serra",
  },
];
