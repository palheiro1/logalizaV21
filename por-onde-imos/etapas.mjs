// Cada entrada segue umha posiçom no percurso, nom um código. Assim,
// umha segunda passagem pode ensinar outro lugar da mesma comarca.
const rail=["Vigo-Guixar","Salzeda de Caselas","Tui","Salvaterra","Crescente","Cenlhe","Pungim","Coles","Monforte de Lemos"];
export const stages = {
  ap9: ["Ferrol e Fene","Ponted’Eume","Paderne","Avegondo","Ordes","Padrom","Portas","Barro","Méis · 120 metros","Ponte Vedra","Vila Boa","Rande e o Porrinho","Tui"],
  n541:["De Pungim a Boborás","Forcarei e Cerdedo","Cotobade","Ponte Vedra"],
  caminho:["Ponferrada","O Zebreiro","Triacastela e Sárria","Porto Marim","Palas de Rei","Melide","Arçua e o Pinho","Praça do Obradoiro"],
  ingles:["De Ferrol a Neda","Cabanas e Ponted’Eume","Minho","Regresso a Ponted’Eume","Minho e Betanços","Avegondo e Carral","Ordes e Oroso","Praça do Obradoiro"],
  primitivo:["Fonsagrada e Valeira","Castro Verde e Lugo","Palas de Rei","Toques e Melide","Arçua e o Pinho","Praça do Obradoiro"],
  portugues:["Da Guarda a Oia","Baiona, Vigo e Redondela","Ponte Sampaio","Vila Boa","Ponte Vedra e Barro","Caldas de Reis e Valga","De Padrom a Santiago"],
  arrieiros:["Cortegada e Ribad’Ávia","Boborás e Veariz","Forcarei e a Estrada","Teio e Santiago"],
  monforte:rail,
  comboio:[...rail,"Sárria","Lugo","Guitiriz","Cúrtis e Betanços","Corunha"],
  cantabrico:["Ferrol","Primeiro passo por Cerdido","Moeche","Cerdido e Ortigueira","Viveiro, Foz e Ribad’Eu","Návia"],
  "via-velha":["Sam Cibrao das Vinhas","Banhos de Molga","Vilar de Bairro","Laça","Regresso a Vilar de Bairro","Laça e Castrelo do Val","A Godinha e a Mesquita","Luviám e Póvoa de Seabra"],
  folha:["O Barco e a Rua","Quiroga","Sober e Pantom","Dos Peares a Ourense","Cenlhe e Ribad’Ávia","Crescente e Arvo","As Neves e Salvaterra","Da beira de Tui à Guarda"],
  minho:["Da Guarda a Tui","Salvaterra e as Neves","Arvo e Crescente","Ribad’Ávia","Ourense e a Peroja","Carvalhedo e Chantada","Porto Marim e Lugo","Pedregal de Irímia, em Meira"],
  ulha:["Antas de Ulha","Vila de Cruzes","A Estrada","Ponte Cesures"],
  arouca:["Ribeira e Rianjo","Dodro e Padrom","Ponte Cesures e Catoira","O Grove"],
  litoral:["Fisterra","Laje e Malpica","Corunha e Sada","Minho","Ponted’Eume","Ferrol"],
  seseio:["Laje","Fisterra","Muros e Noia","Ribeira"],
  rande:["Cangas","Ponte Sampaio","Redondela","A Guarda"],
  "rande-1990":["Cangas","Pola ponte de Rande","A Guarda"],
};

export function stageAt(game,index) {
  return game.passages?.[index]?.place || stages[game.id]?.[index] || "";
}
