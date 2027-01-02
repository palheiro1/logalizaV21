# Saber mais

Cada ficheiro de `fichas/` guarda as cinco pistas visuais de umha comarca. O
código e o número da imagem identificam a ficha. Por exemplo, a entrada `6`
de `tch.json` corresponde a Viladonga e abre em `/saber-mais/tch6.html`.

O botom do resultado leva à ficha só depois de jogar. Nos dias de áudio
continua a abrir o registo da gravaçom. A coleçom completa e as comparaçons
de fotografias ficam fora da interface pública.

## Editar umha ficha

- Descreve em `alt` o que se vê. Situa o tema em `place`. O mapa e o nome da
  comarca vêm do jogo. Se há duas margens, ou se a foto se tomou desde
  outra comarca, explica a relaçom no texto.
- Escreve um título, umha entrada curta em `heading` e dous parágrafos em
  `text` e `detail`. A única marca admitida nos parágrafos é `<em>`.
- Em `reading` indica o assunto da leitura, quem a publica e o endereço
  direto. Confirma o destino depois de qualquer redirecionamento. O texto
  deve poder ler-se inteiro mesmo se a página externa desaparecer.
- Distingue a legenda (`caption`) e a autoria da imagem (`credit`) da
  referência de leitura. As fotos novas levam a ligaçom ao ficheiro de
  origem e a licença ou indicaçom de domínio público. Em parte do arquivo
  antigo ainda falta identificar a autoria.
- Para substituir umha foto da série original, conserva o ficheiro antigo,
  acrescenta o sufixo `b` antes de `.jpg` na nova cópia e regista a chave
  em `src/domain/photoClues.ts`. O especial de 2026 e as imagens de recurso
  do áudio continuam a usar os originais.

## Conferir

Com `npm run dev`, abre a rota da ficha no navegador. `npm test` confere
a correspondência entre as pistas, as páginas e o mapa. `npm run build`
gera os HTML estáticos em `dist/saber-mais/`. Os textos nom entram no
JavaScript que se descarrega ao começar a partida.

## Revisom das vinte substituiçons

Estas incluem tanto erros identificados como casos em que se escolheu
umha vista com melhor documentaçom. A origem de cada imagem nova consta
na própria ficha.

| Pista | Motivo |
| --- | --- |
| ARC2 | A ponte de pedra sugeria outro trecho do Ulha. A ponte velha de Remesquide tem a entrada desta margem em Touro. Do outro lado já é o Deça. |
| ARC3 | O queijo da foto acabava em ponta, como o de tetilha. Na feira de Arçua veem-se as peças baixas e redondas de Arçua-Ulhoa. |
| BUR2 | O curso do Eu atravessa várias comarcas. A fotografia nova situa o rio na Cortevelha, em Valeira. |
| CAB6 | As milicianas da Guerra Civil nom identificavam a guerrilha da Cabreira. Vemos agora os montes da comarca desde as Médulas. A legenda identifica também o ponto de vista. |
| CAR6 | A antiga concentraçom nom tinha local certo. O altar maior de Oseira é o lugar do baldaquino que a vizinhança defendeu. |
| CHA4 | A torre de Torám fica em Taboadela, na comarca de Ourense no mapa do jogo. O mosteiro de Sam Salvador de Asma fica em Chantada. |
| CND5 | Os socalcos da primeira fotografia careciam de localizaçom confirmada nas Neves. Na nova distinguem-se as Pedrinhas e o Coto de Lobos, em Ribarteme. |
| COS6 | A cena pintada por Ramon Casas em «A carga» nom representa a revolta de 1873. A igreja é a da própria paróquia de Bainhas. |
| COU6 | O busto de Novoneyra está na Praça Maior de Lugo. A lareira fica na casa onde nasceu o poeta, em Parada do Courel. |
| LUG5 | A vista de satélite tinha um marcador sobre os campos. Em Gontim, o claustro de Ferreira de Palhares dá umha pista que se pode reconhecer. |
| OUR6 | Nom ficou estabelecida a data nem a rua da manifestaçom. A Praça Maior permite reconhecer a cidade. A legenda data a foto em 1900 e o texto situa o protesto em 1931. |
| PON6 | A imagem das mariscadoras nom permitia identificar o areal. Na vista desde Poio vê-se a fábrica que ocupou a beira-mar de Louriçám. |
| RIB6 | A legenda do jornal situa a imagem num Dia da Pátria Galega. A nova foto mostra o encoro de Castrelo de Minho, no próprio Ribeiro. |
| SEA2 | A ligaçom antiga falava do Bibei. A nova foto permite identificar o trecho do Tera e do açude da Póvoa de Seabra. |
| TLE6 | A fotografia estava identificada em Praza Pública como um protesto nas Encrobas, em Ordes. O cruzeiro de Escairóm situa a revolta do centeio no Savinhao. |
| TME6 | A imagem do jardim nom permitia reconhecer o lugar. A Praça do Convento identifica Melide. A ficha deixa em aberto o edifício onde se reuniu a junta. |
| TNA4 | A ligaçom anterior levava a um museu sobre vários paços. O novo exterior corresponde ao paço de Campos, em Outeiro. |
| VDO6 | A foto do grupo guerrilheiro nom trazia local certo. A vista de Somoça, em Casaio, ajuda a perceber a relaçom entre os montes e as casas das aldeias. |
| VIA6 | A estrada da fotografia de época carecia de localizaçom confirmada. A nova vista é da Godinha, lugar ligado ao trabalho sindical de Anunciación Casado. |
| VIG6 | A antiga concentraçom agrária nom situava a açom em Teis. A escultura homenageia o sindicato de agricultores da própria paróquia. |
