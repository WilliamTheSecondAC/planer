/* Materialien und Katalog. Maße immer in cm. */
const {RAUM, VORLAGEN, WAND} = window.GEHEIM;
const ANSCHLUSS = {wc: ['WC-Abfluss', '#8a5a2b'], abfluss: ['Bodenablauf', '#5f6b70'], wasser: ['Wasser', '#2b7bbd'], strom: ['Strom', '#d99a00'], heizung: ['Heizung', '#c4432b']};

/* ---------- Oberflächen für Möbel ---------- */
const MAT = farbliste({
  eiche: {n: 'Eiche hell', c: '#d9bc93', holz: 1}, natur: {n: 'Eiche natur', c: '#bf9763', holz: 1},
  asteiche: {n: 'Eiche mit Ästen', c: '#c9a06c', holz: 1, ast: 1},
  esche: {n: 'Esche weiß', c: '#e8dcc8', holz: 1}, nuss: {n: 'Nussbaum', c: '#7d5638', holz: 1},
  weiss: {n: 'Weiß matt', c: '#f5f4f0'}, greige: {n: 'Greige', c: '#cdc4b6'}, sand: {n: 'Sand', c: '#e2d5c0'},
  salbei: {n: 'Salbei', c: '#a3b09a'}, nebel: {n: 'Nebelblau', c: '#a9bac4'}, terra: {n: 'Terrakotta', c: '#c08468'},
  grau: {n: 'Hellgrau', c: '#c3c5c4'}, olive: {n: 'Olive', c: '#8d917b'}, petrol: {n: 'Petrol', c: '#4f7175'}, teak: {n: 'Teak', c: '#956b4d', holz: 1},
  raeucher: {n: 'Räuchereiche', c: '#5b4333', holz: 1}, kirsche: {n: 'Kirsche', c: '#a86a43', holz: 1}, creme: {n: 'Creme', c: '#efe6d4'}, rose: {n: 'Altrosa', c: '#cfa79a'}, tanne: {n: 'Tannengrün', c: '#3f5a4c'}, nacht: {n: 'Nachtblau', c: '#34465a'},
  anthrazit: {n: 'Anthrazit', c: '#3c4042'}, schwarz: {n: 'Schwarz', c: '#1d1e1f'}, messingm: {n: 'Messing', c: '#dfc08b', metall: 1}, nickelm: {n: 'Nickel', c: '#a89c8c', metall: 1}, stein: {n: 'Stein hell', c: '#eceae5'}, travertin: {n: 'Travertin', c: '#d2b88e'},
  birke: {n: 'Birke', c: '#e3cfab', holz: 1}, buche: {n: 'Buche', c: '#d3a67c', holz: 1}, laerche: {n: 'Lärche', c: '#c58f5c', holz: 1}, ulme: {n: 'Ulme', c: '#9a7350', holz: 1}, treibholz: {n: 'Treibholz', c: '#a89a88', holz: 1}, eichegekalkt: {n: 'Eiche gekalkt', c: '#dccdb6', holz: 1}, schwarzesche: {n: 'Esche schwarz', c: '#34302c', holz: 1},
  travstein: {n: 'Travertin', c: '#d9c6a6', stein: 'trav', c2: '#cbb08a'}, kalkst: {n: 'Kalkstein', c: '#dcd3c2', stein: 'jura', c2: '#cbbfa9'}, sandst: {n: 'Sandstein', c: '#d5bd97', stein: 'sandst', c2: '#c4a277'}, carrara: {n: 'Marmor Weiß', c: '#eeece8', stein: 'marm', ader: '#8d9093'}, marfil: {n: 'Marmor Creme', c: '#e4d6bd', stein: 'marm', ader: '#a88a63'}, verde: {n: 'Marmor Grün', c: '#5c6f60', stein: 'marm', ader: '#cfd8c8'}, emperador: {n: 'Marmor Braun', c: '#6d5443', stein: 'marm', ader: '#d3bda0'}, speck: {n: 'Speckstein', c: '#8d918a', stein: 'marm', ader: '#c9cbc2'}, schieferst: {n: 'Schiefer', c: '#55585a', stein: 'schief'}, granitst: {n: 'Granit', c: '#b9b2a6', stein: 'granit', ader: '#5c564e', c2: '#8e8577'}, terrast: {n: 'Mikrozement', c: '#c4b9a8', stein: 'putz'},
}, ['', 'h', 's', 'm'], a => ({h: {holz: 1}, s: {stein: 'jura'}, m: {metall: 1}})[a]);
const METALL = farbliste({
  chrom: {n: 'Chrom', c: '#dfe3e6', r: .12}, stahl: {n: 'Edelstahl', c: '#b9bab8', r: .35},
  schwarzm: {n: 'Schwarz matt', c: '#1f2021', r: .5, m: .3}, messing: {n: 'Messing', c: '#dfc08b', r: .3}, kupfer: {n: 'Kupfer', c: '#c98d68', r: .3}, bronze: {n: 'Bronze', c: '#6d5743', r: .4}, graphitm: {n: 'Graphit', c: '#5c5f62', r: .32}, weissm: {n: 'Weiß', c: '#f3f3f1', r: .4, m: 0}, holzgriff: {n: 'Eiche', c: '#b98a55', r: .6, m: 0},
  nickel: {n: 'Nickel gebürstet', c: '#a89c8c', r: .36}, champagner: {n: 'Champagner', c: '#cdb592', r: .34}, altmessing: {n: 'Messing gealtert', c: '#a07f4c', r: .42}, titan: {n: 'Titan', c: '#7f7a74', r: .36}, sandm: {n: 'Sand matt', c: '#cfc0a8', r: .6, m: 0}, salbeim: {n: 'Salbei matt', c: '#9aa68f', r: .6, m: 0},
}, ['', 'm'], a => a ? {r: .34} : {r: .55, m: 0});
const STOFF = farbliste({
  leinen: {n: 'Leinen', c: '#ddd3c2'}, wolke: {n: 'Weiß', c: '#f4f2ee'}, moos: {n: 'Moos', c: '#7f8c74'}, rauch: {n: 'Rauchblau', c: '#7f95a3'},
  senf: {n: 'Senf', c: '#cfa349'}, rost: {n: 'Rost', c: '#b5694a'}, graphit: {n: 'Graphit', c: '#55595b'}, taupe: {n: 'Taupe', c: '#9a9186'}, jute: {n: 'Jute', c: '#c0a57c'},
  natur: {n: 'Leinen natur', c: '#c9b99d'}, hafer: {n: 'Hafer', c: '#d6c8b0'}, kamel: {n: 'Kamel', c: '#b98f63'}, tons: {n: 'Ton', c: '#b98468'}, olives: {n: 'Olive', c: '#8b8a68'}, eukas: {n: 'Eukalyptus', c: '#9fad9b'}, brauns: {n: 'Nussbraun', c: '#7a5d47'},
}, [''], () => ({}));
const PALETTEN = {MAT, METALL, STOFF};

/* ---------- Fliesen und Böden: e = Preis pro m² (geschätzt) ---------- */
const FLIESEN = eigeneFliese({
  weiss60: {n: 'Großformat Weiß', g: '60 × 60', e: 30, art: 'platte', tw: 60, th: 60, c: '#f1efea', r: .45},
  sand60: {n: 'Großformat Sand', g: '60 × 60', e: 35, art: 'stein', tw: 60, th: 60, c: '#d9cdbb', r: .6},
  beton60: {n: 'Betonoptik', g: '60 × 60', e: 32, art: 'stein', tw: 60, th: 60, c: '#bfbfbb', r: .7},
  steinsand: {n: 'Naturstein Sand', g: '60 × 120', e: 45, art: 'stein', tw: 120, th: 60, c: '#d6c8b4', r: .5},
  kalkstein: {n: 'Kalkstein hell', g: '40 × 80', e: 42, art: 'kalk', tw: 80, th: 40, v: .5, c: '#e4dac7', r: .55},
  terrabunt: {n: 'Terrazzo bunt', g: '60 × 60', e: 52, art: 'terrazzo', tw: 60, th: 60, c: '#ebe3d4', r: .35, korn: 2.3, farben: ['#c08a3e', '#7f8f7c', '#8a4f34', '#d9b98a', '#5d5a52', '#b7ab98']},
  marmor: {n: 'Marmoroptik', g: '60 × 120', e: 45, art: 'marmor', tw: 120, th: 60, c: '#f3f2ef', r: .22},
  marmorgrau: {n: 'Marmoroptik Grau', g: '60 × 120', e: 45, art: 'marmor', tw: 120, th: 60, c: '#c9c9c7', r: .22},
  travertin: {n: 'Travertin', g: '60 × 60', e: 50, art: 'kalk', tw: 60, th: 60, c: '#dcc7a6', r: .5},
  beige60: {n: 'Großformat Greige', g: '60 × 120', e: 38, art: 'stein', tw: 120, th: 60, c: '#c8bdae', r: .6},
  dunkel60: {n: 'Betonoptik dunkel', g: '60 × 60', e: 32, art: 'stein', tw: 60, th: 60, c: '#77787a', r: .7},
  terrazzo: {n: 'Terrazzo hell', g: '60 × 60', e: 45, art: 'terrazzo', tw: 60, th: 60, c: '#ece8e0', r: .45},
  metro: {n: 'Metro Weiß', g: '10 × 20', e: 28, art: 'platte', tw: 20, th: 10, v: .5, c: '#f6f5f1', r: .12, var: 4},
  zellige: {n: 'Handmade Weiß', g: '10 × 10', e: 48, art: 'platte', tw: 10, th: 10, c: '#efebe2', r: .14, var: 12},
  riemsalbei: {n: 'Riemchen Salbei', g: '7,5 × 30', e: 48, art: 'platte', tw: 7.5, th: 30, c: '#a3b3a0', r: .1, var: 16, glanz: 1},
  riemquer: {n: 'Riemchen Salbei quer', g: '30 × 7,5', e: 48, art: 'platte', tw: 30, th: 7.5, c: '#a3b3a0', r: .1, var: 12, glanz: 1},
  riemweiss: {n: 'Riemchen Weiß', g: '7,5 × 30', e: 42, art: 'platte', tw: 7.5, th: 30, c: '#f1eee7', r: .1, var: 9, glanz: 1},
  stabsalbei: {n: 'Stäbchen Salbei', g: '2,5 × 15', e: 65, art: 'platte', tw: 2.5, th: 15, c: '#a9b5a2', r: .14, var: 16, glanz: 1},
  fischpetrol: {n: 'Fischgrät Petrol', g: '7,5 × 30', e: 55, art: 'fischf', tw: 30, th: 7.5, c: '#55787c', r: .12, var: 20, glanz: 1},
  fischsalbei: {n: 'Fischgrät Salbei', g: '7,5 × 30', e: 55, art: 'fischf', tw: 30, th: 7.5, c: '#a3b3a0', r: .12, var: 16, glanz: 1},
  salbei10: {n: 'Handmade Salbei', g: '10 × 10', e: 50, art: 'platte', tw: 10, th: 10, c: '#a2b098', r: .16, var: 14},
  terra10: {n: 'Handmade Terrakotta', g: '10 × 10', e: 50, art: 'platte', tw: 10, th: 10, c: '#bd7f62', r: .2, var: 16},
  tanne10: {n: 'Handmade Tannengrün', g: '10 × 10', e: 50, art: 'platte', tw: 10, th: 10, c: '#4b6a59', r: .14, var: 16},
  riemblau: {n: 'Riemchen Nebelblau', g: '7,5 × 30', e: 48, art: 'platte', tw: 7.5, th: 30, c: '#a5b7c1', r: .1, var: 14, glanz: 1},
  riemsand: {n: 'Riemchen Sand', g: '7,5 × 30', e: 48, art: 'platte', tw: 7.5, th: 30, c: '#dccbb2', r: .1, var: 12, glanz: 1},
  riemtanne: {n: 'Riemchen Tannengrün', g: '7,5 × 30', e: 52, art: 'platte', tw: 7.5, th: 30, c: '#466453', r: .1, var: 18, glanz: 1},
  fischweiss: {n: 'Fischgrät Weiß', g: '7,5 × 30', e: 50, art: 'fischf', tw: 30, th: 7.5, c: '#f1eee7', r: .12, var: 8, glanz: 1},
  blau10: {n: 'Handmade Nebelblau', g: '10 × 10', e: 50, art: 'platte', tw: 10, th: 10, c: '#9db1bd', r: .16, var: 14},
  stab: {n: 'Stäbchen Sand', g: '2,5 × 15', e: 60, art: 'platte', tw: 2.5, th: 15, c: '#ddd0bb', r: .3, var: 10},
  hexa: {n: 'Sechseck Hellgrau', g: '15 × 17', e: 42, art: 'hexa', tw: 15, th: 17.32, c: '#d5d6d3', r: .5, var: 8},
  hexaweiss: {n: 'Sechseck Weiß', g: '15 × 17', e: 42, art: 'hexa', tw: 15, th: 17.32, c: '#f0eee9', r: .4, var: 5},
  hexasalbei: {n: 'Sechseck Salbei', g: '15 × 17', e: 45, art: 'hexa', tw: 15, th: 17.32, c: '#a9b5a2', r: .4, var: 8},
  schachsalbei: {n: 'Schachbrett Salbei', g: '20 × 20', e: 40, art: 'schach', tw: 20, th: 20, c: '#efece5', c2: '#9dac97', r: .4},
  schachsw: {n: 'Schachbrett Schwarz', g: '20 × 20', e: 38, art: 'schach', tw: 20, th: 20, c: '#f1efea', c2: '#34373a', r: .4},
  schach: {n: 'Schachbrett', g: '20 × 20', e: 38, art: 'schach', tw: 20, th: 20, c: '#efece5', c2: '#a9aca9', r: .4},
  schiefer: {n: 'Schiefer dunkel', g: '30 × 60', e: 34, art: 'stein', tw: 60, th: 30, v: .5, c: '#55595b', r: .7},
  eiche: {n: 'Holzoptik Eiche', g: '20 × 120', e: 36, art: 'diele', tw: 120, th: 20, v: .37, c: '#cfae82', r: .6},
  dielehell: {n: 'Holzoptik hell', g: '20 × 120', e: 36, art: 'diele', tw: 120, th: 20, v: .37, c: '#dccab0', r: .6},
  dielenuss: {n: 'Holzoptik Nussbaum', g: '20 × 120', e: 38, art: 'diele', tw: 120, th: 20, v: .37, c: '#8a6446', r: .6},
  fisch: {n: 'Fischgrät Eiche', g: '10 × 50', e: 48, art: 'fisch', tw: 50, th: 10, c: '#cba87b', r: .6},
  creme20: {n: 'Cremeweiß (heute)', g: '20 × 25', e: 20, art: 'platte', tw: 20, th: 25, c: '#eee8dd', r: .28, var: 3},
  blau30: {n: 'Blau (heute)', g: '30 × 30', e: 25, art: 'stein', tw: 30, th: 30, c: '#4d6580', r: .5},
  mosaik: {n: 'Mosaik Blüte', g: '15 × 15', e: 60, art: 'mosaik', tw: 15, th: 15, c: '#c3cad2', r: .4},
  beige15: {n: 'Beige (älter)', g: '15 × 15', e: 20, art: 'platte', tw: 15, th: 15, c: '#e0cfae', r: .2, var: 6},
  braun10: {n: 'Braun (älter)', g: '10 × 10', e: 20, art: 'platte', tw: 10, th: 10, c: '#8f6d50', r: .35, var: 16},
});
const FUGEN = farbliste({hell: {n: 'Hell', c: '#e4e1da'}, grau: {n: 'Grau', c: '#a5a5a1'}, dunkel: {n: 'Dunkel', c: '#4a4a48'}, sand: {n: 'Sand', c: '#cdbfa8'}, greige: {n: 'Greige', c: '#b3a898'}, braun: {n: 'Braun', c: '#7b6a58'}, weiss: {n: 'Weiß', c: '#f6f4ef'}}, [''], () => ({}));
/* Naturstein, Putz und Holz. gr = Gruppe in der Auswahl, ader und c2 = weitere Farben im Stein, leg = Verlegemuster */
const NAT = (n, g, tw, th, art, c, r, e, o) => ({n, g, e, art, tw, th, c, r, gr: 'stein', var: 5, ...o});
Object.assign(FLIESEN, {
  travbeige: NAT('Travertin Beige', '60 × 60', 60, 60, 'trav', '#dccaab', .55, 58, {c2: '#cdb28b'}), travhell: NAT('Travertin hell', '60 × 120', 120, 60, 'trav', '#e8dcc6', .5, 64, {c2: '#dac7a6'}), travroem: NAT('Travertin im römischen Verband', '4 Formate', 60, 60, 'trav', '#d8c4a2', .62, 60, {c2: '#c8aa80', leg: 'roemisch', var: 9}),
  travnuss: NAT('Travertin Nuss', '60 × 60', 60, 60, 'trav', '#b0906c', .55, 60, {c2: '#94714e'}), travsilber: NAT('Travertin Silber', '60 × 60', 60, 60, 'trav', '#c0bab0', .5, 62, {c2: '#a39b8f'}), travriem: NAT('Travertin Riemchen', '7,5 × 30', 30, 7.5, 'trav', '#dbc8a8', .6, 66, {c2: '#cbb089', v: .5, var: 9}),
  jurabeige: NAT('Kalkstein Beige', '40 × 80', 80, 40, 'jura', '#dccfb8', .6, 52, {c2: '#ccba9c', v: .5}), jurahell: NAT('Kalkstein Creme', '60 × 60', 60, 60, 'jura', '#e9e1d1', .6, 52, {c2: '#dccfb8'}), juragrau: NAT('Kalkstein Greige', '60 × 60', 60, 60, 'jura', '#bfb5a6', .62, 54, {c2: '#aa9f8f'}), jurablau: NAT('Blaustein', '60 × 60', 60, 60, 'jura', '#7f8586', .6, 58, {c2: '#6c7273', ader: '#c9cdcb'}),
  sandgelb: NAT('Sandstein', '40 × 60', 60, 40, 'sandst', '#d8c19b', .85, 48, {c2: '#c8a678', v: .5}), sandrosa: NAT('Sandstein Rosé', '40 × 60', 60, 40, 'sandst', '#d0aa92', .85, 50, {c2: '#bb8d74', v: .5}), sandgrau: NAT('Sandstein Grau', '40 × 60', 60, 40, 'sandst', '#b9b3a7', .85, 48, {c2: '#a19a8d', v: .5}),
  schiefergrau: NAT('Schiefer Naturspalt', '30 × 60', 60, 30, 'schief', '#5b5e60', .7, 46, {v: .5, var: 7}), schieferrost: NAT('Schiefer Rost', '30 × 60', 60, 30, 'schief', '#6b655c', .72, 48, {c2: '#a06f45', v: .5, var: 8}), schiefergruen: NAT('Schiefer Grün', '30 × 60', 60, 30, 'schief', '#6f7a6c', .7, 48, {c2: '#8a8d74', v: .5, var: 7}), schiefersilber: NAT('Quarzschiefer Silber', '30 × 60', 60, 30, 'schief', '#a5a49c', .55, 48, {c2: '#bba98a', v: .5, var: 7}),
  carrara: NAT('Marmor Carrara', '60 × 60', 60, 60, 'marm', '#ecebe8', .25, 75, {ader: '#8f9396', var: 2}), calacatta: NAT('Marmor Calacatta Gold', '60 × 120', 120, 60, 'marm', '#f1eee8', .2, 95, {ader: '#a98a5a', c2: '#e6e1d8', var: 2}), marfil: NAT('Marmor Crema', '60 × 60', 60, 60, 'marm', '#e5d8c1', .25, 70, {ader: '#ab8c63', var: 3}), marmosand: NAT('Marmor Sand, matt', '60 × 120', 120, 60, 'marm', '#d5c5ab', .55, 72, {ader: '#8f7552', c2: '#c5b192', var: 3}),
  verde: NAT('Marmor Grün', '60 × 60', 60, 60, 'marm', '#5b6e5f', .22, 90, {ader: '#c8d2c2', c2: '#465a4c', var: 4}), emperador: NAT('Marmor Braun', '60 × 60', 60, 60, 'marm', '#6f5645', .25, 80, {ader: '#d0b797', c2: '#58422f', var: 4}), nero: NAT('Marmor Schwarz', '60 × 60', 60, 60, 'marm', '#2b2a2a', .2, 85, {ader: '#d8d3c8', var: 3}),
  marmfisch: NAT('Marmor Fischgrät', '7,5 × 30', 30, 7.5, 'marm', '#e9e6e0', .3, 98, {ader: '#918f8c', leg: 'graet', var: 6}), marmhexa: NAT('Travertin Sechseck', '15 × 17', 15, 17.32, 'trav', '#dac7a6', .55, 82, {c2: '#c8ab82', leg: 'hexa', var: 10}),
  quarzsand: NAT('Quarzit Sand', '60 × 120', 120, 60, 'quarz', '#ddceb4', .3, 88, {c2: '#c0a27a', ader: '#f3ecdf', var: 3}), quarzsalbei: NAT('Quarzit Salbei', '60 × 120', 120, 60, 'quarz', '#aeb6a2', .3, 92, {c2: '#8d977f', ader: '#e4e2d2', var: 3}), quarzgrau: NAT('Quarzit Greige', '60 × 120', 120, 60, 'quarz', '#c3b9ab', .35, 86, {c2: '#a29684', ader: '#ece6da', var: 3}),
  granithell: NAT('Granit hell', '60 × 60', 60, 60, 'granit', '#c9c4ba', .4, 50, {ader: '#5a554e', c2: '#9a9183', var: 2}), granitsand: NAT('Granit Sand', '60 × 60', 60, 60, 'granit', '#cdb795', .4, 52, {ader: '#6b563e', c2: '#a98c66', var: 2}), granitdunkel: NAT('Granit dunkel', '60 × 60', 60, 60, 'granit', '#5a5a59', .35, 52, {ader: '#22211f', c2: '#8b8a86', var: 2}), basalt: NAT('Basalt', '30 × 60', 60, 30, 'granit', '#4b4d4e', .7, 56, {ader: '#37393a', c2: '#606263', v: .5, var: 3}),
  polysand: NAT('Polygonplatten Sand', 'bis 35 cm', 30, 30, 'sandst', '#d2bc98', .8, 62, {c2: '#bd9b70', leg: 'polygon', var: 14, fg: 9}), polygrau: NAT('Polygonplatten Grau', 'bis 35 cm', 30, 30, 'jura', '#b3ada1', .75, 62, {c2: '#988f80', leg: 'polygon', var: 14, fg: 9}),
  kieselsand: NAT('Kiesel Sand', '3 bis 6 cm', 5, 5, 'jura', '#d3c1a3', .6, 68, {c2: '#b99f7a', leg: 'kiesel', var: 26, fg: 4}), kieselgrau: NAT('Kiesel Grau', '3 bis 6 cm', 5, 5, 'jura', '#a7a49c', .6, 68, {c2: '#85817a', leg: 'kiesel', var: 26, fg: 4}), kieselweiss: NAT('Kiesel Weiß', '3 bis 6 cm', 5, 5, 'jura', '#ebe6db', .6, 72, {c2: '#dcd2c0', leg: 'kiesel', var: 14, fg: 4}),
  riegelsand: NAT('Natursteinriegel Sand', '4 × 25', 25, 4, 'sandst', '#cdb48d', .9, 74, {c2: '#ae8a5f', leg: 'riegel', var: 24, fg: 1}), riegelgrau: NAT('Natursteinriegel Schiefer', '4 × 25', 25, 4, 'schief', '#77766f', .85, 74, {c2: '#9a7c58', leg: 'riegel', var: 22, fg: 1}), riegelkalk: NAT('Natursteinriegel Kalk', '5 × 28', 28, 5, 'jura', '#ddd2bd', .85, 78, {c2: '#c6b492', leg: 'riegel', var: 16, fg: 1}),
  travmosaik: NAT('Travertin Mosaik', '5 × 5', 5, 5, 'trav', '#d8c4a2', .6, 72, {c2: '#c2a378', var: 16}), schiefermosaik: NAT('Schiefer Mosaik', '5 × 5', 5, 5, 'schief', '#66686a', .65, 68, {var: 14}),
  lehm: NAT('Lehmputz', 'ohne Fugen', 60, 60, 'putz', '#d3bd9e', .95, 38, {leg: 'fugenlos', gr: 'putz'}), kalkputz: NAT('Kalkputz Creme', 'ohne Fugen', 60, 60, 'putz', '#e9e0cf', .95, 36, {leg: 'fugenlos', gr: 'putz'}), tadelakt: NAT('Tadelakt Sand', 'ohne Fugen', 60, 60, 'putz', '#cdb696', .35, 95, {leg: 'fugenlos', gr: 'putz'}), tadelsalbei: NAT('Tadelakt Salbei', 'ohne Fugen', 60, 60, 'putz', '#a9b09a', .35, 95, {leg: 'fugenlos', gr: 'putz'}), tadelton: NAT('Tadelakt Ton', 'ohne Fugen', 60, 60, 'putz', '#bd8d70', .35, 95, {leg: 'fugenlos', gr: 'putz'}),
  zementhell: NAT('Mikrozement hell', 'ohne Fugen', 60, 60, 'putz', '#d3ccc0', .6, 90, {leg: 'fugenlos', gr: 'putz'}), zementgreige: NAT('Mikrozement Greige', 'ohne Fugen', 60, 60, 'putz', '#b8ab99', .6, 90, {leg: 'fugenlos', gr: 'putz'}), zementgrau: NAT('Mikrozement Grau', 'ohne Fugen', 60, 60, 'putz', '#9b9a95', .6, 90, {leg: 'fugenlos', gr: 'putz'}),
  cotto: NAT('Terrakottaplatten', '30 × 30', 30, 30, 'putz', '#c08a66', .85, 46, {var: 14, m: 1.3, gr: 'ton'}), cottohexa: NAT('Terrakotta Sechseck', '15 × 17', 15, 17.32, 'putz', '#c4906d', .85, 52, {var: 14, m: 1.3, leg: 'hexa', gr: 'ton'}), cottoriem: NAT('Tonriemchen', '6 × 24', 24, 6, 'putz', '#c69877', .85, 54, {var: 16, m: 1.4, v: .5, gr: 'ton'}),
  greige60: {n: 'Matt Greige', g: '60 × 60', e: 38, art: 'stein', gr: 'gross', tw: 60, th: 60, c: '#b5a99a', r: .6}, kiesel60: {n: 'Matt Kiesel', g: '60 × 60', e: 38, art: 'stein', gr: 'gross', tw: 60, th: 60, c: '#a49c90', r: .6},
  mattweiss: {n: 'Matt Warmweiß', g: '20 × 20', e: 34, art: 'platte', tw: 20, th: 20, v: .5, c: '#f1eee7', r: .62, var: 3}, mattsand: {n: 'Matt Sand', g: '20 × 20', e: 36, art: 'platte', tw: 20, th: 20, v: .5, c: '#dccfba', r: .62, var: 4}, mattsalbei: {n: 'Matt Salbei', g: '20 × 20', e: 38, art: 'platte', tw: 20, th: 20, v: .5, c: '#b3bba8', r: .62, var: 5}, mattton: {n: 'Matt Ton', g: '20 × 20', e: 38, art: 'platte', tw: 20, th: 20, v: .5, c: '#c39e86', r: .62, var: 6},
  zelligesand: {n: 'Handmade Sand', g: '10 × 10', e: 50, art: 'platte', tw: 10, th: 10, c: '#dbcab0', r: .16, var: 14}, zelligeolive: {n: 'Handmade Olive', g: '10 × 10', e: 50, art: 'platte', tw: 10, th: 10, c: '#8c8e70', r: .16, var: 16}, stabton: {n: 'Stäbchen Ton', g: '2,5 × 15', e: 65, art: 'platte', tw: 2.5, th: 15, c: '#c39b83', r: .3, var: 14}, stabweiss: {n: 'Stäbchen Weiß', g: '2,5 × 15', e: 60, art: 'platte', tw: 2.5, th: 15, c: '#f0ece3', r: .3, var: 6},
  bretteiche: {n: 'Holzbretter Eiche', g: '14 × 240', e: 48, art: 'diele', tw: 240, th: 14, v: .37, c: '#d9bb91', r: .7, fg: 4, ast: 1}, brettfichte: {n: 'Holzbretter Fichte', g: '14 × 240', e: 32, art: 'diele', tw: 240, th: 14, v: .37, c: '#e6cfa6', r: .7, fg: 4, ast: 1}, brettweiss: {n: 'Holzbretter weiß lasiert', g: '14 × 240', e: 38, art: 'diele', tw: 240, th: 14, v: .37, c: '#ece5d9', r: .7, fg: 4, ast: 1}, brettnuss: {n: 'Holzbretter Nussbaum', g: '14 × 240', e: 62, art: 'diele', tw: 240, th: 14, v: .37, c: '#86624a', r: .65, fg: 4}, brettgrau: {n: 'Holzbretter Treibholz', g: '14 × 240', e: 46, art: 'diele', tw: 240, th: 14, v: .37, c: '#ada08f', r: .75, fg: 4, ast: 1},
});
const FLIESENGRUPPEN = [['stein', 'Naturstein'], ['putz', 'Putz und Zement'], ['ton', 'Ton'], ['holz', 'Holz'], ['hand', 'Handmade und Riemchen'], ['gross', 'Schlicht'], ['muster', 'Muster']];
const fliesenGruppe = f => f.gr || (['kalk', 'marmor', 'stein'].includes(f.art) ? 'stein' : ['diele', 'fisch'].includes(f.art) ? 'holz' : ['hexa', 'schach', 'mosaik', 'terrazzo'].includes(f.art) ? 'muster' : f.glanz || f.var > 7 ? 'hand' : 'gross');

/* ---------- Farben, sortiert. Naturfarben zuerst ---------- */
const FARBGRUPPEN = {
  Natur: {'#efe8dc': 'Kalkweiß', '#e4d9c8': 'Hafer', '#d9cbb5': 'Leinen natur', '#cdbca2': 'Sand warm', '#c2ad90': 'Dünengras', '#b59d7f': 'Kamel', '#a48a6c': 'Lehm', '#c9bfb1': 'Kiesel', '#b6aa9a': 'Stein', '#a19585': 'Treibholz', '#8a7d6d': 'Erde hell', '#6e6052': 'Rinde'},
  Weiß: {'#ffffff': 'Reinweiß', '#faf8f3': 'Schneeweiß', '#f4efe6': 'Wollweiß', '#f3ead8': 'Creme', '#eee4d2': 'Elfenbein', '#ece9e2': 'Porzellan', '#e6e3dc': 'Muschel', '#e9e2d6': 'Leinen'},
  Grün: {'#dfe3d6': 'Hauch Salbei', '#c6cfc0': 'Salbei hell', '#b3bda8': 'Salbei weich', '#a3b09a': 'Salbeigrün', '#93a289': 'Salbei', '#7f8c74': 'Moos', '#8d917b': 'Olive', '#a6a27e': 'Olivenblatt', '#6f7a5f': 'Thymian', '#5c6b57': 'Farn', '#4b6355': 'Tannengrün', '#38483f': 'Waldnacht'},
  Ton: {'#f0dfd2': 'Puder', '#e3c4b2': 'Rosé', '#d9b49c': 'Aprikose matt', '#cfa79a': 'Altrosa', '#cf9f80': 'Ton hell', '#c58c70': 'Terrakotta', '#b57457': 'Ziegel', '#a0614a': 'Rost', '#8a4f3c': 'Kastanie', '#e0c08a': 'Ocker hell', '#c99f5a': 'Ocker', '#a97c3f': 'Honig'},
  Blau: {'#dfe6e8': 'Hauch Blau', '#cdd8dd': 'Nebelblau', '#b3c3ca': 'Morgenblau', '#93a9b2': 'Regenblau', '#7f9aa0': 'Lagune', '#6f8794': 'Fjordblau', '#557079': 'Meer', '#4f7175': 'Petrol', '#3e5a63': 'Tiefsee', '#34465a': 'Nachtblau'},
  Grau: {'#e2e0db': 'Lichtgrau', '#d1cec7': 'Kieselgrau', '#bdb9b1': 'Zement', '#a8a49c': 'Beton', '#8b8d8b': 'Steingrau', '#716f6a': 'Basalt', '#565451': 'Schiefer', '#3f4648': 'Anthrazit', '#2c2b2a': 'Kohle', '#1d1e1f': 'Schwarz'},
};
const WANDFARBEN = {'#f7f5f0': 'Warmweiß', '#ffffff': 'Reinweiß', '#e9e2d6': 'Leinen', '#d8cdbd': 'Greige', '#c6cfc0': 'Salbei hell', '#93a289': 'Salbei', '#8d917b': 'Olive', '#cdd8dd': 'Nebelblau', '#6f8794': 'Fjordblau', '#e3c4b2': 'Rosé', '#c58c70': 'Terrakotta', '#f3ead8': 'Creme', '#b9c2ae': 'Eukalyptus', '#4b6355': 'Tannengrün', '#cfa79a': 'Altrosa', '#c9b99f': 'Sand', '#34465a': 'Nachtblau', '#8b8d8b': 'Steingrau', '#3f4648': 'Anthrazit'};

/* ---------- Licht: tag, lampen, led in Prozent, farbe der Lampen in Kelvin ---------- */
const LICHT = {tag: 85, lampen: 30, farbe: 3000, led: 70};
const TAGESZEIT = [[95, 'Tag'], [35, 'Dämmerung'], [0, 'Nacht']];
const LAMPNAME = {nische: 'LED in der Wandnische', spiegel: 'Licht am Spiegel', spiegelrund: 'Licht am runden Spiegel', spiegelschrank: 'Licht am Spiegelschrank', koben: 'LED unter dem Oberschrank', ledleiste: 'LED-Leiste', kamin: 'Feuer im Kamin'};
const LICHTFARBEN = [[2200, 'Kerze'], [2700, 'Warm'], [3000, 'Warmweiß'], [4000, 'Neutral'], [5500, 'Tageslicht']];
const STIMMUNG = {tag: ['Heller Tag', {tag: 100, lampen: 0, farbe: 4000, led: 0}], warm: ['Warm und weich', {tag: 40, lampen: 60, farbe: 2700, led: 100}], abend: ['Abend', {tag: 0, lampen: 80, farbe: 2700, led: 100}], bad: ['Badewanne', {tag: 0, lampen: 15, farbe: 2200, led: 80}], klar: ['Hell und klar', {tag: 60, lampen: 90, farbe: 4000, led: 60}]};

/* ---------- Katalog ----------
   w/d/h = Breite/Tiefe/Höhe, y = Höhe über Boden, e = geschätzter Preis,
   ort: wand (hängt an der Wand) | decke | auf (Deko, stellt sich auf Möbel) | sonst Boden
   rueck: Rückseite rastet an der Wand ein. c = Farben je Teil, o = Ausführungen. */
const farbe = (teil, palette, wert) => ({teil, palette, wert});
const KAT = ['Waschplatz', 'WC', 'Dusche', 'Wanne', 'Schränke', 'Wand', 'Licht', 'Deko', 'Bauen'];
const A = farbe('Armatur', 'METALL', 'chrom');
const KATALOG = {
  waschtisch: {n: 'Waschtisch mit Schubladen', k: 0, w: 80, d: 46, h: 52, y: 34, e: 420, rueck: 1, platz: 60, c: [farbe('Front', 'MAT', 'eiche'), farbe('Platte', 'MAT', 'stein'), farbe('Aufsatzbecken', 'MAT', 'weiss'), A], o: {Becken: ['Eins', 'Zwei', 'Aufsatz eckig', 'Aufsatz rund', 'Aufsatz oval'], Wasserhahn: ['Auf dem Tisch', 'Aus der Wand'], Fronten: ['Schubladen', 'Türen', 'Geriffelt', 'Geriffelt mit Ablage'], Füße: ['Ohne', 'Holz']}},
  rillenwasch: {n: 'Unterschrank mit Rillen', k: 0, w: 65, d: 45, h: 84, y: 0, e: 230, rueck: 1, platz: 60, c: [farbe('Front', 'MAT', 'asteiche'), farbe('Rillen', 'MAT', 'schwarz'), farbe('Griffe', 'METALL', 'schwarzm'), farbe('Waschbecken', 'MAT', 'weiss'), A], o: {Becken: ['Direkt aufliegend', 'Bündig eingelassen', 'Aufsatz rund', 'Aufsatz eckig', 'Aufsatz oval', 'Ohne, mit Ausschnitt'], Beckengröße: ['Mittel', 'Klein', 'Groß'], Wasserhahn: ['Auf dem Becken', 'Aus der Wand'], Füße: ['Schwarz', 'Ohne, hängend']}},
  waschplatte: {n: 'Holzplatte mit Schale', k: 0, w: 100, d: 48, h: 16, y: 70, e: 380, rueck: 1, platz: 60, c: [farbe('Platte', 'MAT', 'eiche'), farbe('Schale', 'MAT', 'weiss'), A], o: {Darunter: ['Frei', 'Schublade', 'Ablage']}},
  handwasch: {n: 'Kleines Handwaschbecken', k: 0, w: 40, d: 25, h: 14, y: 72, e: 110, rueck: 1, c: [A]},
  saeule: {n: 'Waschbecken mit Säule', k: 0, w: 60, d: 48, h: 85, e: 160, rueck: 1, platz: 60, c: [A]},
  wandbecken: {n: 'Waschbecken, breit an der Wand', k: 0, w: 80, d: 46, h: 13, y: 74, e: 260, rueck: 1, platz: 60, c: [A], o: {Wasserhahn: ['Auf dem Becken', 'Aus der Wand'], Darunter: ['Frei', 'Handtuchstange']}},
  konsole: {n: 'Waschbecken auf Metallgestell', k: 0, w: 80, d: 47, h: 86, e: 420, rueck: 1, platz: 60, c: [farbe('Gestell', 'METALL', 'schwarzm'), farbe('Ablage', 'MAT', 'eiche'), A]},
  standbecken: {n: 'Freistehende Waschsäule', k: 0, w: 42, d: 42, h: 88, e: 650, rueck: 1, platz: 60, c: [farbe('Säule', 'MAT', 'weiss'), A]},
  waschkommode: {n: 'Alte Kommode als Waschtisch', k: 0, w: 95, d: 48, h: 94, e: 450, rueck: 1, platz: 60, c: [farbe('Holz', 'MAT', 'natur'), farbe('Schale', 'MAT', 'weiss'), farbe('Griffe', 'METALL', 'messing'), A]},
  wc: {n: 'Hänge-WC', k: 1, w: 37, d: 54, h: 45, e: 280, rueck: 1, platz: 60, abfluss: 1, c: [farbe('Deckel', 'MAT', 'weiss'), farbe('Drückerplatte', 'METALL', 'weissm')], o: {Form: ['Oval', 'Eckig', 'Kompakt'], Platte: ['Zwei Tasten', 'Runde Tasten']}},
  wckomfort: {n: 'Hänge-WC, höherer Sitz', k: 1, w: 37, d: 58, h: 51, e: 340, rueck: 1, platz: 60, abfluss: 1, c: [farbe('Deckel', 'MAT', 'weiss'), farbe('Drückerplatte', 'METALL', 'weissm')], o: {Form: ['Oval', 'Eckig'], Platte: ['Zwei Tasten', 'Runde Tasten']}},
  duschwc: {n: 'Dusch-WC', k: 1, w: 39, d: 59, h: 47, e: 1400, rueck: 1, platz: 60, abfluss: 1, c: [farbe('Deckel', 'MAT', 'weiss'), farbe('Drückerplatte', 'METALL', 'weissm')]},
  wcv: {n: 'Hänge-WC mit Vorwand', k: 1, w: 100, d: 74, h: 115, e: 520, rueck: 1, platz: 60, abfluss: 1, c: [farbe('Vorwand', 'MAT', 'weiss'), farbe('Ablage', 'MAT', 'eiche'), farbe('Deckel', 'MAT', 'weiss'), farbe('Drückerplatte', 'METALL', 'weissm')], o: {Form: ['Oval', 'Eckig', 'Kompakt'], Platte: ['Zwei Tasten', 'Runde Tasten']}},
  wcmodul: {n: 'WC mit schmalem Spülkasten aus Glas', k: 1, w: 50, d: 64, h: 101, e: 780, rueck: 1, platz: 60, abfluss: 1, c: [farbe('Glas', 'MAT', 'weiss'), farbe('Deckel', 'MAT', 'weiss'), farbe('Rahmen', 'METALL', 'stahl')], o: {Art: ['Hängend', 'Stehend']}},
  wcwand: {n: 'Stand-WC, Spülkasten in der Wand', k: 1, w: 37, d: 56, h: 42, e: 240, rueck: 1, platz: 60, abfluss: 1, c: [farbe('Deckel', 'MAT', 'weiss'), farbe('Drückerplatte', 'METALL', 'weissm')], o: {Platte: ['Zwei Tasten', 'Runde Tasten']}},
  stehwc: {n: 'Stand-WC mit Spülkasten', k: 1, w: 38, d: 66, h: 80, e: 190, rueck: 1, platz: 60, abfluss: 1, c: [farbe('Deckel', 'MAT', 'weiss')], o: {Form: ['Rund', 'Eckig']}},
  wcretro: {n: 'Retro-WC mit hohem Spülkasten', k: 1, w: 42, d: 66, h: 205, e: 520, rueck: 1, platz: 60, abfluss: 1, c: [farbe('Deckel', 'MAT', 'nuss'), farbe('Rohr', 'METALL', 'messing')]},
  bidet: {n: 'Bidet', k: 1, w: 37, d: 54, h: 42, e: 220, rueck: 1, c: [A]},
  papier: {n: 'Papierhalter', k: 1, w: 15, d: 10, h: 12, y: 70, e: 25, ort: 'wand', c: [farbe('Metall', 'METALL', 'chrom')]},
  papierst: {n: 'Papierständer', k: 1, w: 20, d: 20, h: 62, e: 35, c: [farbe('Metall', 'METALL', 'schwarzm')]},
  buerste: {n: 'WC-Bürste', k: 1, w: 10, d: 10, h: 38, e: 20, c: [farbe('Behälter', 'MAT', 'weiss'), farbe('Stiel', 'METALL', 'stahl')]},
  eimer: {n: 'Mülleimer mit Pedal', k: 1, w: 20, d: 24, h: 28, e: 30, c: [farbe('Farbe', 'MAT', 'weiss')]},
  eimergross: {n: 'Mülleimer groß, mit Pedal', k: 1, w: 29, d: 33, h: 48, e: 50, c: [farbe('Farbe', 'MAT', 'weiss')]},
  eimereckig: {n: 'Mülleimer schmal, eckig', k: 1, w: 16, d: 32, h: 40, e: 45, c: [farbe('Farbe', 'MAT', 'weiss'), farbe('Deckel', 'MAT', 'weiss')], o: {Deckel: ['Mit Pedal', 'Schwingdeckel', 'Offen']}},
  eimerschwing: {n: 'Mülleimer mit Schwingdeckel', k: 1, w: 22, d: 22, h: 36, e: 25, c: [farbe('Farbe', 'MAT', 'weiss'), farbe('Deckel', 'MAT', 'weiss')]},
  eimerwand: {n: 'Mülleimer zum Aufhängen', k: 1, ort: 'wand', w: 22, d: 16, h: 28, y: 40, e: 40, c: [farbe('Farbe', 'MAT', 'weiss'), farbe('Deckel', 'MAT', 'weiss')]},
  eimeroffen: {n: 'Papierkorb, offen', k: 1, w: 24, d: 24, h: 27, e: 20, c: [farbe('Farbe', 'MAT', 'weiss')]},
  duschefront: {n: 'Dusche von Wand zu Wand', k: 2, w: 130, d: 90, h: 200, e: 950, rueck: 1, c: [A, farbe('Boden', 'MAT', 'weiss')], o: {Einstieg: ['Offen', 'Schwingtür außen', 'Schwingtür innen', 'Falttür', 'Schiebetür', 'Vorhang'], Brause: ['Rechts', 'Links', 'Hinten'], Brausestil: ['Mit Stange', 'Unterputz'], Glas: ['Fast rahmenlos', 'Mit Rahmen'], Stufe: ['5 cm', 'Bodengleich'], Ablauf: ['Punkt', 'Rinne']}},
  dusche: {n: 'Offene Dusche (Walk-in)', k: 2, w: 100, d: 120, h: 200, e: 750, rueck: 1, c: [A, farbe('Boden', 'MAT', 'weiss')], o: {Glas: ['Rechts', 'Links', 'Vorne', 'Ohne', 'Vorhang'], Boden: ['Flach', 'Duschwanne']}},
  duschkabine: {n: 'Duschkabine mit Tür', k: 2, w: 90, d: 90, h: 200, e: 690, rueck: 1, c: [A, farbe('Boden', 'MAT', 'weiss')], o: {Wand: ['Links', 'Rechts', 'Beide Seiten offen']}},
  duschrund: {n: 'Eckdusche, viertelrund', k: 2, w: 90, d: 90, h: 200, e: 620, rueck: 1, c: [A, farbe('Boden', 'MAT', 'weiss')], o: {Ecke: ['Links', 'Rechts']}},
  glaswand: {n: 'Glaswand einzeln', k: 2, w: 100, d: 3, h: 200, e: 260, c: [farbe('Profil', 'METALL', 'schwarzm')]},
  rinne: {n: 'Duschrinne', k: 2, w: 80, d: 7, h: 1, e: 180, flach: 1, c: [farbe('Metall', 'METALL', 'stahl')]},
  klappsitz: {n: 'Klappsitz', k: 2, w: 40, d: 36, h: 9, y: 40, e: 130, ort: 'wand', lose: 1, c: [farbe('Sitz', 'MAT', 'weiss'), farbe('Halter', 'METALL', 'stahl')]},
  duschhocker: {n: 'Duschhocker', k: 2, w: 38, d: 30, h: 45, e: 70, flaeche: 1, lose: 1, c: [farbe('Holz', 'MAT', 'teak')]},
  duschablage: {n: 'Duschablage', k: 2, w: 30, d: 11, h: 5, y: 120, e: 35, ort: 'wand', lose: 1, c: [farbe('Metall', 'METALL', 'schwarzm'), farbe('Flaschen', 'MAT', 'salbei')]},
  wanne: {n: 'Einbauwanne', k: 3, w: 169, d: 75, h: 45, e: 480, rueck: 1, c: [farbe('Schürze', 'MAT', 'weiss'), A], o: {Wasserhahn: ['Hinten', 'Links', 'Rechts'], Verkleidung: ['Glatt', 'Gefliest'], Duschwand: ['Ohne', 'Links', 'Rechts']}},
  freiwanne: {n: 'Freistehende Wanne', k: 3, w: 160, d: 75, h: 58, e: 990, c: [farbe('Außen', 'MAT', 'weiss'), A], o: {Form: ['Oval', 'Eckig', 'Mit hohen Enden', 'Retro mit Füßen'], Armatur: ['Standarmatur', 'Ohne']}},
  vorwanne: {n: 'Freistehende Wanne an der Wand', k: 3, w: 170, d: 78, h: 58, e: 1100, rueck: 1, c: [farbe('Außen', 'MAT', 'weiss'), A]},
  wannenbrett: {n: 'Wannenbrett', k: 3, w: 78, d: 18, h: 3, y: 46, e: 35, lose: 1, flach: 1, c: [farbe('Holz', 'MAT', 'eiche')], o: {Darauf: ['Kerze und Buch', 'Leer']}},
  rillenhoch: {n: 'Hochschrank mit Rillen', k: 4, w: 60, d: 33, h: 200, y: 0, e: 220, rueck: 1, c: [farbe('Front', 'MAT', 'asteiche'), farbe('Rillen', 'MAT', 'schwarz'), farbe('Griffe', 'METALL', 'schwarzm')], o: {Mitte: ['Offenes Fach', 'Fach mit Licht', 'Ganz zu'], Türen: ['Je zwei', 'Je eine'], Füße: ['Schwarz', 'Ohne, hängend']}},
  hochschrank: {n: 'Hochschrank', k: 4, w: 40, d: 33, h: 160, y: 30, e: 260, rueck: 1, c: [farbe('Front', 'MAT', 'eiche'), farbe('Griffe', 'METALL', 'schwarzm')], o: {Türen: ['Zwei', 'Eine', 'Mit offenem Fach', 'Nebeneinander'], Füße: ['Ohne', 'Holz']}},
  haengeschrank: {n: 'Hängeschrank', k: 4, w: 60, d: 22, h: 65, y: 130, e: 150, ort: 'wand', c: [farbe('Front', 'MAT', 'eiche'), farbe('Griffe', 'METALL', 'schwarzm')], o: {Türen: ['Zwei', 'Eine', 'Offen']}},
  sideboard: {n: 'Hängendes Sideboard', k: 4, w: 100, d: 38, h: 35, y: 35, e: 280, rueck: 1, flaeche: 1, c: [farbe('Front', 'MAT', 'eiche'), farbe('Platte', 'MAT', 'stein')], o: {Schubladen: ['Zwei', 'Eine', 'Drei']}},
  rollwagen: {n: 'Rollwagen', k: 4, w: 42, d: 32, h: 78, e: 45, flaeche: 1, c: [farbe('Metall', 'MAT', 'salbei')]},
  vitrine: {n: 'Vitrine mit Glastür', k: 4, w: 50, d: 34, h: 170, e: 320, rueck: 1, c: [farbe('Rahmen', 'MAT', 'schwarz'), farbe('Handtücher', 'STOFF', 'leinen')]},
  kommode: {n: 'Kommode', k: 4, w: 80, d: 38, h: 78, e: 220, rueck: 1, flaeche: 1, c: [farbe('Front', 'MAT', 'weiss'), farbe('Platte', 'MAT', 'eiche'), farbe('Griffe', 'METALL', 'schwarzm')], o: {Schubladen: ['Drei', 'Zwei', 'Vier']}},
  regal: {n: 'Offenes Regal', k: 4, w: 45, d: 30, h: 160, e: 90, rueck: 1, c: [farbe('Holz', 'MAT', 'eiche'), farbe('Handtücher', 'STOFF', 'leinen')], o: {Inhalt: ['Gefüllt', 'Leer']}},
  leiter: {n: 'Handtuchleiter', k: 4, w: 50, d: 30, h: 175, e: 60, rueck: 1, c: [farbe('Holz', 'MAT', 'eiche'), farbe('Handtuch', 'STOFF', 'leinen')]},
  hocker: {n: 'Hocker', k: 4, w: 36, d: 36, h: 45, e: 45, flaeche: 1, c: [farbe('Holz', 'MAT', 'eiche')]},
  tischchen: {n: 'Beistelltisch', k: 4, w: 36, d: 36, h: 50, e: 60, flaeche: 1, c: [farbe('Platte', 'MAT', 'stein'), farbe('Gestell', 'METALL', 'messing')]},
  bank: {n: 'Sitzbank', k: 4, w: 90, d: 32, h: 45, e: 110, flaeche: 1, c: [farbe('Holz', 'MAT', 'eiche')]},
  korb: {n: 'Wäschekorb', k: 4, w: 40, d: 40, h: 55, e: 50, c: [farbe('Geflecht', 'STOFF', 'leinen')], o: {Art: ['Geflecht', 'Draht mit Handtüchern']}},
  truhe: {n: 'Wäschetruhe', k: 4, w: 60, d: 40, h: 52, e: 90, rueck: 1, flaeche: 1, c: [farbe('Holz', 'MAT', 'natur')]},
  spiegelrund: {n: 'Spiegel rund', k: 5, w: 80, d: 3, h: 80, y: 115, e: 110, ort: 'wand', c: [farbe('Rahmen', 'METALL', 'schwarzm')], o: {Rahmen: ['Schmal', 'Ohne'], Licht: ['Ohne', 'Leuchtrand']}},
  spiegel: {n: 'Spiegel eckig', k: 5, w: 80, d: 3, h: 80, y: 115, e: 90, ort: 'wand', c: [farbe('Rahmen', 'MAT', 'eiche')], o: {Rahmen: ['Schmal', 'Ohne'], Ecken: ['Eckig', 'Rund', 'Bogen', 'Oval'], Licht: ['Ohne', 'Leuchtrand']}},
  spiegelschrank: {n: 'Spiegelschrank', k: 5, w: 80, d: 15, h: 70, y: 120, e: 240, ort: 'wand', c: [farbe('Korpus', 'MAT', 'weiss')], o: {Türen: ['Zwei', 'Eine', 'Drei'], Rahmen: ['Schmal', 'Ohne']}},
  wandregal: {n: 'Wandregal', k: 5, w: 60, d: 15, h: 3, y: 140, e: 30, ort: 'wand', flaeche: 1, c: [farbe('Holz', 'MAT', 'eiche')]},
  handtuchheizung: {n: 'Handtuchheizkörper', k: 5, w: 50, d: 9, h: 150, y: 25, e: 210, ort: 'wand', c: [farbe('Metall', 'METALL', 'weissm'), farbe('Handtuch', 'STOFF', 'leinen')], o: {Handtuch: ['Mit', 'Ohne']}},
  heizkoerper: {n: 'Heizkörper (älter)', k: 5, w: 60, d: 12, h: 60, y: 14, e: 150, ort: 'wand', c: []},
  heizflach: {n: 'Design-Heizkörper', k: 5, w: 50, d: 8, h: 160, y: 20, e: 380, ort: 'wand', c: [farbe('Farbe', 'MAT', 'weiss')], o: {Front: ['Glatt', 'Senkrechte Rillen']}},
  haltegriff: {n: 'Haltegriff', k: 5, w: 60, d: 8, h: 4, y: 85, e: 45, ort: 'wand', c: [farbe('Metall', 'METALL', 'stahl')]},
  klappgriff: {n: 'Stützklappgriff', k: 5, w: 10, d: 70, h: 22, y: 68, e: 120, ort: 'wand', c: [farbe('Metall', 'METALL', 'stahl')]},
  handtuchring: {n: 'Handtuchring', k: 5, w: 24, d: 8, h: 45, y: 85, e: 25, ort: 'wand', c: [farbe('Metall', 'METALL', 'schwarzm'), farbe('Handtuch', 'STOFF', 'leinen')]},
  paneel: {n: 'Wandpaneel mit Holzlamellen', k: 5, w: 90, d: 3, h: 120, y: 0, e: 140, ort: 'wand', c: [farbe('Holz', 'MAT', 'eiche')]},
  uhr: {n: 'Wanduhr', k: 5, w: 28, d: 4, h: 28, y: 170, e: 30, ort: 'wand', c: [farbe('Rahmen', 'METALL', 'schwarzm')]},
  kosmetik: {n: 'Kosmetikspiegel', k: 5, w: 20, d: 22, h: 24, y: 140, e: 45, ort: 'wand', c: [farbe('Metall', 'METALL', 'chrom')]},
  stange: {n: 'Handtuchstange', k: 5, w: 60, d: 8, h: 60, y: 60, e: 40, ort: 'wand', c: [farbe('Metall', 'METALL', 'schwarzm'), farbe('Handtuch', 'STOFF', 'leinen')]},
  haken: {n: 'Hakenleiste', k: 5, w: 50, d: 6, h: 8, y: 165, e: 25, ort: 'wand', c: [farbe('Holz', 'MAT', 'eiche'), farbe('Haken', 'METALL', 'schwarzm')]},
  bild: {n: 'Bild', k: 5, w: 40, d: 2, h: 55, y: 130, e: 40, ort: 'wand', c: [farbe('Rahmen', 'MAT', 'eiche')], o: {Motiv: ['Hügel', 'Bogen', 'Zweig', 'Insel', 'Aquarell']}},
  dekorstreifen: {n: 'Dekorstreifen', k: 5, w: 15, d: 1, h: 90, y: 126, e: 40, ort: 'wand', c: [], o: {Muster: ['Mosaik', 'Nebelblau', 'Salbei', 'Terrazzo']}},
  pendel: {n: 'Pendelleuchte', k: 6, w: 28, d: 28, h: 80, e: 80, ort: 'decke', licht: .12, c: [farbe('Schirm', 'MAT', 'weiss')], o: {Form: ['Kugel', 'Glocke', 'Zylinder', 'Geflecht']}},
  deckenlampe: {n: 'Deckenleuchte', k: 6, w: 40, d: 40, h: 9, e: 70, ort: 'decke', licht: .1, c: [farbe('Rand', 'MAT', 'eiche')], o: {Form: ['Rund', 'Eckig']}},
  spots: {n: 'Deckenspots (4 Stück)', k: 6, w: 120, d: 120, h: 2, e: 120, ort: 'decke', licht: .1, c: [farbe('Rand', 'METALL', 'weissm')]},
  spotleiste: {n: 'Spotleiste', k: 6, w: 80, d: 10, h: 18, e: 60, ort: 'decke', licht: .1, c: [farbe('Metall', 'METALL', 'stahl')]},
  ledleiste: {n: 'LED-Leiste', k: 6, w: 100, d: 3, h: 2, y: 128, e: 45, ort: 'wand', c: [farbe('Profil', 'METALL', 'weissm')], o: {Richtung: ['Nach oben', 'Nach unten', 'Beide']}},
  wandlampe: {n: 'Wandleuchte', k: 6, w: 12, d: 15, h: 22, y: 165, e: 60, ort: 'wand', licht: .5, c: [farbe('Metall', 'METALL', 'schwarzm')], o: {Form: ['Kugel', 'Stab', 'Doppelt']}},
  spiegellampe: {n: 'Leuchte über dem Spiegel', k: 6, w: 60, d: 12, h: 5, y: 205, e: 70, ort: 'wand', licht: .4, c: [farbe('Metall', 'METALL', 'schwarzm')]},
  updown: {n: 'Wandleuchte, Licht hoch und runter', k: 6, w: 9, d: 10, h: 14, y: 165, e: 55, ort: 'wand', licht: .4, c: [farbe('Metall', 'METALL', 'schwarzm')]},
  laterne: {n: 'Laterne', k: 6, w: 18, d: 18, h: 32, e: 35, ort: 'auf', licht: .1, c: [farbe('Rahmen', 'METALL', 'schwarzm')]},
  pflanze: {n: 'Große Pflanze', k: 7, w: 50, d: 50, h: 100, e: 45, c: [farbe('Topf', 'MAT', 'greige')]},
  olivenbaum: {n: 'Olivenbaum', k: 7, w: 65, d: 65, h: 165, e: 90, c: [farbe('Topf', 'MAT', 'terra')]},
  pflanzeklein: {n: 'Kleine Pflanze', k: 7, w: 18, d: 18, h: 26, e: 15, ort: 'auf', c: [farbe('Topf', 'MAT', 'weiss')]},
  ampel: {n: 'Hängepflanze', k: 7, w: 34, d: 34, h: 95, e: 30, ort: 'decke', c: [farbe('Topf', 'MAT', 'sand')]},
  kerzen: {n: 'Kerzen', k: 7, w: 20, d: 14, h: 15, e: 15, ort: 'auf', c: [farbe('Kerzen', 'MAT', 'weiss')]},
  becher: {n: 'Zahnputzbecher', k: 7, w: 9, d: 9, h: 20, e: 12, ort: 'auf', c: [farbe('Becher', 'MAT', 'stein')]},
  waage: {n: 'Personenwaage', k: 7, w: 30, d: 30, h: 2.5, e: 30, flach: 1, c: [farbe('Farbe', 'MAT', 'schwarz')]},
  vase: {n: 'Vase mit Zweigen', k: 7, w: 16, d: 16, h: 45, e: 25, ort: 'auf', c: [farbe('Vase', 'MAT', 'sand')], o: {Zweige: ['Trocken', 'Eukalyptus']}},
  seife: {n: 'Seifenspender', k: 7, w: 16, d: 8, h: 18, e: 20, ort: 'auf', c: [farbe('Flasche', 'MAT', 'nuss')]},
  flaschen: {n: 'Flaschen', k: 7, w: 28, d: 7, h: 19, e: 15, ort: 'auf', c: [farbe('Flaschen', 'MAT', 'nebel')]},
  koerbchen: {n: 'Körbchen mit Kleinkram', k: 7, w: 22, d: 13, h: 16, e: 15, ort: 'auf', c: [farbe('Korb', 'MAT', 'natur')]},
  handtuecher: {n: 'Handtuchstapel', k: 7, w: 32, d: 24, h: 18, e: 35, ort: 'auf', c: [farbe('Stoff', 'STOFF', 'leinen')]},
  teppich: {n: 'Badteppich', k: 7, w: 90, d: 60, h: 1.5, e: 30, flach: 1, c: [farbe('Stoff', 'STOFF', 'leinen')], o: {Muster: ['Uni', 'Streifen', 'Waffel'], Form: ['Eckig', 'Rund']}},
  trennwand: {n: 'Trennwand', k: 8, w: 90, d: 12, h: 120, e: 250, flaeche: 1, c: [farbe('Farbe', 'MAT', 'weiss')]},
  ablage: {n: 'Vorwand mit Ablage', k: 8, w: 120, d: 20, h: 115, e: 280, rueck: 1, flaeche: 1, c: [farbe('Wand', 'MAT', 'weiss'), farbe('Ablage', 'MAT', 'eiche')]},
  nische: {n: 'Wandnische', k: 8, w: 60, d: 3, h: 30, y: 110, e: 120, ort: 'wand', c: [farbe('Innen', 'MAT', 'eiche')], o: {Licht: ['Ohne', 'LED']}},
  block: {n: 'Eigener Block (freie Maße)', k: 8, w: 60, d: 60, h: 60, e: 0, flaeche: 1, c: [farbe('Farbe', 'MAT', 'grau')]},
};

/* ---------- Andere Wörter für die Suche: Umgangssprache, Dialekt, Marken-Gattungsnamen. Einzahl, Mehrzahl und Tippfehler findet die Suche selbst. ---------- */
const WORTE = {
  waschtisch: 'waschbecken lavabo waschplatz unterschrank waschbeckenunterschrank waschtischunterschrank badmöbel lavoir spülbecken doppelwaschbecken aufsatzbecken', rillenwasch: 'waschbeckenunterschrank waschtischunterschrank waschtisch waschbecken unterschrank badschrank lamellen gerillt geriffelt rillen landhaus eiche schwarz lavabo', waschplatte: 'waschbecken aufsatzbecken waschschüssel holztisch konsole lavabo waschtisch', handwasch: 'waschbecken gäste wc mini klein lavabo', saeule: 'standwaschbecken säulenwaschbecken lavabo', wandbecken: 'hängewaschbecken lavabo keramikbecken waschtisch', konsole: 'industrie waschtisch metallfüße lavabo', standbecken: 'standwaschbecken säule lavabo waschbecken', waschkommode: 'waschbecken vintage antik landhaus schrank lavabo',
  wc: 'klo toilette toilettenschüssel wand wc hängeklo hängetoilette abort lokus kloschüssel spülrandlos', wckomfort: 'klo toilette seniorengerecht altersgerecht erhöht hoch hängeklo barrierefrei toilettenschüssel', duschwc: 'klo toilette washlet bidet japanisch intim dusche popodusche', wcv: 'klo toilette vorwandelement spülkasten vormauerung hängeklo toilettenschüssel', wcmodul: 'klo toilette spülkasten glasmodul toilettenschüssel', wcwand: 'klo toilette standklo toilettenschüssel spülkasten', stehwc: 'klo toilette standklo kloschüssel toilettenschüssel', wcretro: 'klo toilette nostalgie altmodisch kette vintage toilettenschüssel', bidet: 'sitzwaschbecken intim po waschen', papier: 'klopapier toilettenpapier klorollenhalter rollenhalter klopapierhalter toilettenpapierhalter', papierst: 'klopapier toilettenpapier klorollen ersatzrollen rollenhalter vorrat', buerste: 'klobürste toilettenbürste klobesen klobürstenhalter bürstengarnitur',
  eimer: 'treteimer abfalleimer papierkorb mistkübel müll abfall kosmetikeimer kübel tonne', eimergross: 'treteimer abfalleimer papierkorb mistkübel müll abfall kübel tonne', eimereckig: 'treteimer abfalleimer papierkorb mistkübel müll abfall kübel tonne nische', eimerschwing: 'schwingdeckeleimer treteimer abfalleimer papierkorb mistkübel müll abfall kübel tonne', eimerwand: 'wandeimer hängend wandmülleimer abfalleimer papierkorb mistkübel müll abfall kübel', eimeroffen: 'mülleimer abfalleimer müll abfall mistkübel kübel tonne eimer ohne deckel',
  duschefront: 'brause duschkabine duschwand duschtür duschbad nischendusche glastür regendusche', dusche: 'brause begehbar bodengleich ebenerdig barrierefrei duschwand glasdusche regendusche', duschkabine: 'brause duschtür glastür duschbad eckdusche', duschrund: 'brause runddusche duschkabine duscheck glastür', glaswand: 'duschwand glasscheibe duschtrennwand spritzschutz trennscheibe', rinne: 'ablaufrinne duschablauf bodenablauf abfluss gully siphon', klappsitz: 'duschsitz duschklappsitz sitz sitzgelegenheit altersgerecht stuhl hocker', duschhocker: 'duschstuhl sitz schemel altersgerecht badhocker', duschablage: 'duschregal shampoo ablage duschkorb seifenablage regal',
  wanne: 'badewanne wannenbad vollbad einbaubadewanne', freiwanne: 'badewanne wanne freistehend nostalgiewanne', vorwanne: 'badewanne wanne halbfreistehend', wannenbrett: 'badewannenablage badewannenbrett badewannentablett buchhalter ablage',
  rillenhoch: 'schrank badschrank seitenschrank kasten spind stauraum hochschrank lamellen gerillt geriffelt rillen offenes fach eiche schwarz', hochschrank: 'schrank badschrank seitenschrank kasten spind stauraum', haengeschrank: 'schrank oberschrank wandschrank badschrank medizinschrank apothekerschrank kasten', sideboard: 'schrank unterschrank lowboard hängeschrank kasten stauraum', rollwagen: 'servierwagen trolley rollregal wagen rollcontainer', vitrine: 'glasschrank schrank kasten', kommode: 'schrank schubladen schubladenschrank anrichte kasten schubkästen', regal: 'standregal bücherregal ablage gestell stellage', leiter: 'handtuchhalter leiterregal handtuchständer', hocker: 'stuhl schemel sitz stockerl badhocker sitzgelegenheit', tischchen: 'tisch nachttisch ablage kaffeetisch', bank: 'bankerl sitz holzbank sitzgelegenheit badbank', korb: 'wäschesammler wäschetonne wäschepuff schmutzwäsche korb wäschebox', truhe: 'wäschekorb wäschesammler wäschebox schmutzwäsche kiste',
  spiegelrund: 'rahmenlos randlos wandspiegel badspiegel lichtspiegel led spiegel kreis', spiegel: 'rahmenlos randlos wandspiegel badspiegel lichtspiegel led spiegel', spiegelschrank: 'rahmenlos randlos alibert badschrank medizinschrank apothekerschrank allibert schrank', wandregal: 'wandboard bord ablage regalbrett brett regal', handtuchheizung: 'heizung badheizkörper radiator handtuchwärmer handtuchtrockner', heizkoerper: 'heizung radiator plattenheizkörper', heizflach: 'heizung radiator badheizkörper infrarotheizung', haltegriff: 'griff sicherheit stützgriff wannengriff altersgerecht geländer', klappgriff: 'stützgriff wc griff altersgerecht barrierefrei haltegriff sicherheit', handtuchring: 'handtuchhalter', paneel: 'wandverkleidung holzwand akustikpaneel lamellenwand holzlatten', uhr: 'badezimmeruhr zeit', kosmetik: 'schminkspiegel rasierspiegel vergrößerungsspiegel', stange: 'handtuchhalter badetuchhalter handtuchreck', haken: 'garderobe kleiderhaken handtuchhaken bademantel handtuchhalter aufhänger', bild: 'gemälde poster foto wandbild bilderrahmen rahmen kunst', dekorstreifen: 'bordüre fliesenbordüre mosaik zierleiste zierstreifen',
  pendel: 'hängelampe hängeleuchte lampe licht pendellampe deckenlampe', deckenlampe: 'lampe licht leuchte plafoniere deckenlicht', spots: 'einbaustrahler strahler spotlights halogen lampe licht deckenlampe downlights einbauleuchten', spotleiste: 'strahler lichtleiste schienensystem lampe licht deckenlampe', ledleiste: 'lichtband led streifen led band stripe strip indirektes licht lampe lichtleiste', wandlampe: 'lampe licht wandlicht applique spiegellampe', spiegellampe: 'spiegelleuchte lampe licht badlampe', updown: 'lampe licht strahler wandlampe', laterne: 'windlicht kerze lampe licht',
  pflanze: 'zimmerpflanze blume grünpflanze palme monstera blumentopf grünzeug', olivenbaum: 'baum pflanze zimmerpflanze bäumchen grünzeug', pflanzeklein: 'blume blumentopf sukkulente kaktus topfpflanze zimmerpflanze grünzeug', ampel: 'blumenampel pflanze hängeampel efeu grünzeug', kerzen: 'teelichter kerze windlicht duftkerze', becher: 'zahnbürste zahnbürstenhalter zahnpasta zahnbecher mundglas', waage: 'gewicht wiegen badezimmerwaage körperwaage', vase: 'blumenvase blumen trockenblumen zweige strauß', seife: 'flüssigseife handseife seifenschale spülmittel', flaschen: 'shampoo duschgel duschzeug kosmetik creme pflegeprodukte', koerbchen: 'korb kiste aufbewahrung kosmetik box kästchen', handtuecher: 'handtuch badetuch badetücher tücher stapel gästehandtuch', teppich: 'badematte badvorleger vorleger duschvorleger matte läufer fußmatte duschmatte',
  trennwand: 'raumteiler mauer wand sichtschutz halbhohe wand', ablage: 'vormauerung vorwand mauer gemauerte ablage sims', nische: 'duschnische ablage fach shampoo wandfach einbaunische', block: 'kasten quader platzhalter sockel podest würfel kiste schacht',
};
/* Was nicht unter „Einbauen“ steckt: [Wörter, Bereich, Hinweis] */
const WOANDERS = [
  ['fliese fliesen kacheln platten boden bodenbelag vinyl laminat parkett wandfarbe streichen anstrich farbe fuge fugen mosaik tapete putz', 'flaechen', 'Fliesen, Boden und Wandfarbe'],
  ['fenster fensterbrett fensterbank fenstersims tür türe zimmertür steckdose strom wasseranschluss abfluss anschluss dachschräge schräge raumhöhe wände', 'raum', 'Fenster, Tür und Anschlüsse'],
  ['helligkeit lichtfarbe tageslicht dimmer dimmen stimmung', 'licht', 'Helligkeit und Lichtfarbe'],
];

const w4 = (fl, h, farbe = '#f7f5f0', fuge = 'hell') => Object.fromEntries([...'ABCDEF'].map(k => [k, {fl, h, farbe, fuge}]));
