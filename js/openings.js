// Openings: each one has lines (SAN, English letters) with notes after some moves, typical traps as exercises,
// and is used to (1) learn the line move by move, (2) drill it playing your side, (3) solve its traps and
// (4) play a full game against a bot starting from the end of the line.
// notes: { ply: 'text' } where ply 1 is the first move of the line.

export const OPENINGS = [
  {
    id: 'italiana', name: 'Italiana', side: 'w', level: 'Principiante', eco: 'C50',
    desc: 'Una de las aperturas más antiguas. Las blancas desarrollan rápido, apuntan el alfil a f7 y enrocan pronto.',
    ideas: ['El alfil de c4 apunta a f7, el punto débil de las negras.', 'Con c3 y d4 (o d3) las blancas preparan el centro.', 'Enroque corto pronto y torre a e1.'],
    lines: [
      { name: 'Giuoco Pianissimo', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7 h3',
        notes: { 1: 'e4 ocupa el centro y abre paso a la dama y al alfil.', 3: 'Cf3 desarrolla y ataca el peón de e5.', 5: 'Ac4: el alfil apunta a f7.', 7: 'c3 prepara d4 y da una casilla de retirada al alfil.', 9: 'd3: un centro sólido, sin prisas.', 11: 'Enroque: el rey a salvo y la torre lista para jugar.', 13: 'Te1 refuerza el peón de e4.', 15: 'Ab3 evita que el alfil sea atacado con ...d5 o ...Ca5.', 17: 'h3 impide ...Ag4, que clavaría el caballo.' } },
      { name: 'Giuoco Piano con c3 y d4', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5 exd5 Nxd5 Qb3',
        notes: { 9: 'd4: ahora sí, las blancas atacan el centro de inmediato.', 11: 'Con cxd4 las blancas tienen dos peones centrales.', 13: 'Ad2 tapa el jaque y ofrece cambiar alfiles.', 16: '...d5 rompe el centro blanco: la jugada liberadora.', 19: 'Db3 presiona d5 y b7 a la vez.' } },
      { name: 'Dos Caballos: Cg5', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Be2 h6 Nf3 e4 Ne5',
        notes: { 6: '...Cf6: la defensa de los dos caballos, más agresiva.', 7: 'Cg5 ataca f7 con dos piezas.', 8: '...d5 es la defensa correcta: tapa la diagonal del alfil.', 10: '...Ca5 ataca al alfil. ¡Nunca ...Cxd5?! por el ataque Fegatello.', 12: 'Las negras dan un peón a cambio de desarrollo rápido.' } }
    ],
    traps: [
      { title: 'El punto f7', q: 'Las negras han recapturado con el caballo, un error típico. Ataca f7 otra vez.', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5', accept: ['Qf3', 'Qh5', 'd4', 'Nxf7'], explain: 'Df3 o Dh5 atacan f7 por tercera vez. El sacrificio Cxf7 (el «hígado frito») es arriesgado pero muy peligroso en la práctica.' },
      { title: 'La trampa Blackburne', q: 'Las blancas se han comido el peón de e5. Castígalas.', moves: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5', sol: 'Qg5', explain: '...Dg5 ataca el caballo y g2 a la vez. Si Cxf7, ...Dxg2 y el mate llega pronto.' },
      { title: 'Mate de Legal', q: 'Las negras han capturado tu dama. Termina la partida en dos jugadas.', moves: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1', sol: 'Bxf7+ Ke7 Nd5#', goal: 'mate', explain: 'Axf7+ y Cd5#: el mate de Legal. Tres piezas menores contra el rey.' },
      { title: 'Defiende f7', q: 'El caballo y el alfil atacan f7. Defiéndete con la jugada correcta.', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5', accept: ['d5'], explain: '...d5 corta la diagonal del alfil. Es la respuesta principal.' }
    ]
  },
  {
    id: 'espanola', name: 'Española (Ruy López)', side: 'w', level: 'Intermedio', eco: 'C60',
    desc: 'La reina de las aperturas abiertas. El alfil presiona al caballo que defiende e5 y las blancas buscan una ventaja duradera.',
    ideas: ['Ab5 presiona al caballo de c6, el defensor de e5.', 'Las blancas enrocan, juegan Te1, c3 y d4.', 'El alfil suele retirarse a b3 y apuntar a f7.'],
    lines: [
      { name: 'Variante cerrada', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3',
        notes: { 5: 'Ab5: la Española. Presión indirecta sobre e5.', 6: '...a6 pregunta al alfil qué quiere hacer.', 7: 'Aa4 mantiene la clavada potencial sobre c6.', 9: 'Enroque: e4 parece colgado, pero ...Cxe4 permite Te1 con ventaja.', 11: 'Te1 defiende e4.', 13: 'Ab3: el alfil sigue apuntando a f7.', 15: 'c3 prepara d4 y una casilla para el alfil en c2.', 17: 'h3 evita ...Ag4 y prepara d4.' } },
      { name: 'Variante del cambio', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4 exd4 Nxd4',
        notes: { 7: 'Axc6: las blancas cambian para dañar la estructura negra.', 8: 'Las negras tienen peones doblados pero la pareja de alfiles.', 11: 'd4 abre el centro: en el final, la mayoría de peones blanca vale mucho.' } },
      { name: 'Defensa Berlinesa', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8',
        notes: { 6: '...Cf6: la Berlinesa, el «muro de Berlín».', 8: '...Cxe4: las negras toman el peón; lo devolverán.', 15: 'Cambio de damas: un final que ha decidido campeonatos del mundo.' } }
    ],
    traps: [
      { title: 'El arca de Noé', q: 'Las blancas han capturado con la dama. Atrapa al alfil de b3 (empieza tú).', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 d4 b5 Bb3 Nxd4 Nxd4 exd4 Qxd4', sol: 'c5 Qd5 Be6 Qc6+ Bd7 Qd5 c4', explain: '...c5 y ...c4: los peones negros encierran al alfil de b3. ¡Las blancas pierden una pieza!' },
      { title: 'No te comas e4 tan rápido', q: 'Las negras se comieron e4 demasiado pronto. ¿Cómo atacas al caballo?', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4', accept: ['d4', 'Re1'], explain: 'Te1 o d4: abrir la columna e contra el rey negro, que aún no ha enrocado.' }
    ]
  },
  {
    id: 'escocesa', name: 'Escocesa', side: 'w', level: 'Principiante', eco: 'C45',
    desc: 'Las blancas abren el centro desde la tercera jugada con d4. Juego abierto y directo, ideal para aprender.',
    ideas: ['d4 abre el centro enseguida.', 'El caballo blanco se coloca en d4, muy activo.', 'Desarrollo rápido de todas las piezas.'],
    lines: [
      { name: 'Variante clásica', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4',
        notes: { 5: 'd4: la Escocesa. El centro se abre ya.', 7: 'Cxd4 recupera el peón con un caballo centralizado.', 8: '...Ac5 ataca al caballo de d4.', 9: 'Ae3 defiende el caballo.', 10: '...Df6 vuelve a atacar d4.', 11: 'c3 sostiene el caballo con un peón.' } },
      { name: 'Variante Mieses', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4',
        notes: { 9: 'Cxc6 dobla los peones negros.', 11: 'e5 echa al caballo de f6.', 15: 'c4 expulsa al caballo de su casilla central.' } }
    ],
    traps: [
      { title: 'Caballo sin defensa', q: 'Las negras atacan tu caballo de d4 con la dama. Defiéndelo.', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6', accept: ['c3', 'Nxc6', 'Nb5', 'Qd2'], explain: 'c3 es lo más sólido: el caballo queda protegido por un peón.' }
    ]
  },
  {
    id: 'londres', name: 'Sistema Londres', side: 'w', level: 'Principiante', eco: 'D02',
    desc: 'Un sistema fácil de aprender: las blancas montan siempre la misma estructura (d4, Af4, e3, c3, Cf3, Ad3, Cbd2) casi juegue lo que juegue el rival.',
    ideas: ['Saca el alfil a f4 antes de jugar e3.', 'Pirámide de peones c3-d4-e3: muy sólida.', 'Ataque típico con Ce5 y f4 o Dh5.'],
    lines: [
      { name: 'Contra ...d5 y ...e6', moves: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3',
        notes: { 3: 'Af4: el alfil sale antes de cerrar su diagonal con e3.', 5: 'e3 abre paso al otro alfil.', 9: 'c3: la pirámide c3-d4-e3.', 11: 'Cbd2 (no Cc3) para no tapar el peón de c.', 13: 'Ag3: si las negras cambian alfiles, la columna h se abre para las blancas.', 15: 'Ad3 apunta al enroque negro.' } },
      { name: 'Contra ...c5 y ...Db6', moves: 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 c4 Qc2',
        notes: { 4: '...c5 ataca el centro enseguida.', 8: '...Db6 ataca b2, que ya no defiende el alfil.', 9: 'Db3: ofrecer cambiar damas es la defensa más simple.', 11: 'Dc2: la dama vuelve y vigila e4.' } },
      { name: 'Contra la India de Rey', moves: 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 Nbd7 O-O',
        notes: { 4: '...g6: las negras fianquetan el alfil.', 9: 'Ae2: aquí el alfil está mejor en e2, a salvo.', 11: 'h3 da una casilla de retirada al alfil de f4.' } }
    ],
    traps: [
      { title: 'El peón de b2', q: 'La dama negra ataca b2. Defiéndelo sin perder tiempo.', moves: 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6', accept: ['Qb3', 'Qc1', 'Qc2', 'Nf3'], explain: 'Db3 o Dc1 protegen b2. (Con Cf3 las blancas ofrecen el peón como gambito.)' }
    ]
  },
  {
    id: 'gambito-dama', name: 'Gambito de Dama', side: 'w', level: 'Intermedio', eco: 'D06',
    desc: 'Las blancas ofrecen el peón de c4 para quitarle a las negras el control del centro. Uno de los pilares del ajedrez clásico.',
    ideas: ['c4 ataca el peón de d5.', 'Si las negras toman en c4, las blancas lo recuperan con desarrollo.', 'Clavada con Ag5 sobre el caballo de f6.'],
    lines: [
      { name: 'Gambito de Dama Rehusado', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3',
        notes: { 3: 'c4: el gambito. ¡No es un regalo de verdad!', 4: '...e6 mantiene el peón de d5 sólidamente.', 7: 'Ag5 clava el caballo contra la dama.', 13: 'Tc1: la torre va a la columna c, que se abrirá.' } },
      { name: 'Gambito de Dama Aceptado', moves: 'd4 d5 c4 dxc4 e3 Nf6 Bxc4 e6 Nf3 c5 O-O a6',
        notes: { 4: '...dxc4: las negras aceptan el peón.', 5: 'e3 abre la diagonal del alfil para recuperarlo.', 7: 'Axc4: peón recuperado y alfil activo.' } },
      { name: 'Defensa Eslava', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4',
        notes: { 4: '...c6: la Eslava. Defiende d5 sin encerrar el alfil de c8.', 9: 'a4 evita ...b5, que defendería el peón de más.', 10: '...Af5: el alfil sale antes de jugar ...e6.' } }
    ],
    traps: [
      { title: 'La trampa del elefante', q: 'Las blancas se han comido el peón de d5. ¡Es un error! Juega tú.', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5', sol: 'Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8', explain: '...Cxd5! Si Axd8, ...Ab4+ y las negras recuperan la dama: ganan una pieza.' },
      { title: 'Aferrarse al peón no funciona', q: 'Las negras defienden el peón de c4 con ...b5. Gana material.', moves: 'd4 d5 c4 dxc4 e3 b5 a4 c6 axb5 cxb5', sol: 'Qf3', explain: 'Df3 ataca la torre de a8 por la gran diagonal: las negras pierden material.' },
      { title: 'La trampa Lasker', q: 'El rey blanco ha ido a e2. Remata con una coronación muy especial.', moves: 'd4 d5 c4 e5 dxe5 d4 e3 Bb4+ Bd2 dxe3 Bxb4 exf2+ Ke2', sol: 'fxg1=N+', explain: '...fxg1=C+! Coronar en caballo da jaque y después ...Ag4+ gana la dama.' }
    ]
  },
  {
    id: 'inglesa', name: 'Inglesa', side: 'w', level: 'Avanzado', eco: 'A20',
    desc: 'Las blancas empiezan con c4 y controlan d5 desde un lado. Juego posicional y flexible.',
    ideas: ['c4 controla d5 desde el flanco.', 'Fianchetto del alfil en g2.', 'Es como una Siciliana con un tiempo más.'],
    lines: [
      { name: 'Siciliana invertida', moves: 'c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6 O-O Be7',
        notes: { 1: 'c4: la Inglesa.', 2: '...e5: una Siciliana con colores cambiados.', 5: 'g3 prepara el fianchetto.', 9: 'Ag2: el alfil domina la gran diagonal.' } },
      { name: 'Simétrica', moves: 'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O',
        notes: { 2: '...c5: las negras copian las jugadas.', 12: 'Posición simétrica: gana quien entienda mejor los planes.' } }
    ],
    traps: []
  },
  {
    id: 'siciliana', name: 'Siciliana', side: 'b', level: 'Intermedio', eco: 'B20',
    desc: 'La respuesta más popular a 1.e4. Las negras luchan por el centro desde el flanco y buscan ganar, no solo empatar.',
    ideas: ['...c5 controla d4 sin simetría.', 'Tras ...cxd4 las negras tienen la columna c semiabierta.', 'Juego desequilibrado: enroques opuestos y ataques.'],
    lines: [
      { name: 'Najdorf', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7',
        notes: { 2: '...c5: la Siciliana.', 4: '...d6 prepara ...Cf6 y controla e5.', 6: '...cxd4: las negras cambian un peón lateral por uno central.', 10: '...a6: la Najdorf. Controla b5 y prepara ...e5.', 12: '...e5 echa al caballo del centro.' } },
      { name: 'Dragón', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6',
        notes: { 10: '...g6: el Dragón. El alfil de g7 será un cañón en la gran diagonal.', 14: 'Las negras enrocan y preparan el contraataque en el flanco de dama.' } },
      { name: 'Contra la Alapin (2.c3)', moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6',
        notes: { 3: 'c3: la Alapin. Las blancas quieren d4 con apoyo.', 4: '...Cf6 ataca e4 enseguida.', 12: '...d6 ataca el peón de e5 que sostiene la posición blanca.' } }
    ],
    traps: [
      { title: 'La trampa siberiana', q: 'Las blancas acaban de jugar h3. ¡Gana la dama!', moves: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Qc7 O-O Nf6 Qe2 Ng4 h3', sol: 'Nd4', explain: '...Cd4! ataca la dama y amenaza ...Dh2 mate. Las blancas tienen que entregar la dama.' }
    ]
  },
  {
    id: 'francesa', name: 'Francesa', side: 'b', level: 'Intermedio', eco: 'C00',
    desc: 'Una defensa sólida: las negras preparan ...d5 con ...e6 y después atacan la cadena de peones blanca.',
    ideas: ['...e6 y ...d5 retan el centro.', 'Si las blancas avanzan e5, ataca la base de la cadena con ...c5.', 'El alfil de c8 es el problema: busca cambiarlo o activarlo.'],
    lines: [
      { name: 'Variante del avance', moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4',
        notes: { 2: '...e6: la Francesa.', 5: 'e5: las blancas cierran el centro y ganan espacio.', 6: '...c5 ataca la base de la cadena, d4.', 8: '...Cc6 suma presión sobre d4.', 10: '...Db6 ataca d4 y b2 a la vez.', 12: '...c4 gana espacio en el flanco de dama.' } },
      { name: 'Winawer', moves: 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7',
        notes: { 6: '...Ab4 clava el caballo que defiende e4.', 10: 'Las negras dan la pareja de alfiles pero dañan los peones blancos.' } },
      { name: 'Variante del cambio', moves: 'e4 e6 d4 d5 exd5 exd5 Bd3 Nc6 c3 Bd6 Nf3 Nge7',
        notes: { 5: 'exd5: estructura simétrica, juego tranquilo.', 6: 'Ahora el alfil de c8 ya no está encerrado.' } }
    ],
    traps: [
      { title: 'El peón de d4', q: 'Las blancas han sacado el alfil a d3 demasiado pronto. Gana un peón.', moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3', sol: 'cxd4 cxd4 Nxd4 Nxd4 Qxd4', explain: 'El peón de d4 ya no tiene defensores suficientes: ...cxd4 y ...Cxd4.' }
    ]
  },
  {
    id: 'caro-kann', name: 'Caro-Kann', side: 'b', level: 'Principiante', eco: 'B10',
    desc: 'Muy sólida y fácil de entender: ...c6 y ...d5, con el alfil de casillas claras desarrollado fuera de la cadena de peones.',
    ideas: ['...c6 prepara ...d5 sin encerrar el alfil de c8.', 'El alfil sale a f5 o g4 antes de jugar ...e6.', 'Estructura de peones muy segura.'],
    lines: [
      { name: 'Variante clásica', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6',
        notes: { 2: '...c6: la Caro-Kann.', 4: '...d5 reta al peón de e4.', 8: '...Af5: el alfil sale antes de ...e6.', 10: '...Ag6 se retira a una casilla segura.', 12: '...h6 da otra casilla al alfil si las blancas juegan h5.', 18: 'Cambio de alfiles: el «alfil malo» de las negras ya no existe.' } },
      { name: 'Variante del avance', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3',
        notes: { 5: 'e5: las blancas ganan espacio.', 6: '...Af5: el alfil fuera de la cadena.', 10: '...c5: el golpe típico contra d4.' } }
    ],
    traps: [
      { title: 'Mate de la coz en la apertura', q: 'Las negras acaban de jugar ...Cgf6. ¡Da mate en una!', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6', sol: 'Nd6#', goal: 'mate', explain: 'Cd6#: el rey negro está rodeado por sus propias piezas y el peón de e7 está clavado.' },
      { title: 'No caigas en la coz', q: 'Las blancas han jugado De2. Desarrolla sin caer en la trampa.', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2', accept: ['e6', 'Ndf6'], explain: '...e6 o ...Cdf6. Cuidado: ...Cgf6?? permite Cd6 mate.' }
    ]
  },
  {
    id: 'escandinava', name: 'Escandinava', side: 'b', level: 'Principiante', eco: 'B01',
    desc: 'Las negras atacan e4 en la primera jugada. Simple, directa y con planes claros.',
    ideas: ['...d5 reta al peón de e4 desde el principio.', 'La dama sale pronto, pero a una casilla segura (a5 o d6).', 'Desarrollo con ...Cf6, ...Af5, ...e6 y ...c6.'],
    lines: [
      { name: 'Línea principal ...Da5', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5 Bc4 e6 Bd2 c6',
        notes: { 2: '...d5: la Escandinava.', 4: '...Dxd5 recupera el peón.', 6: '...Da5: la dama se aparta y clava el caballo de c3.', 10: '...Af5: el alfil sale antes de ...e6.', 14: '...c6 da una casilla de retirada a la dama.' } },
      { name: 'Variante moderna ...Cf6', moves: 'e4 d5 exd5 Nf6 d4 Nxd5 Nf3 g6 Be2 Bg7 O-O O-O',
        notes: { 4: '...Cf6: las negras recuperan el peón con el caballo.', 8: '...g6: fianchetto para presionar d4.' } }
    ],
    traps: [
      { title: 'Dama en peligro', q: 'La dama de d5 está atacada por el caballo. Ponla a salvo en una buena casilla.', moves: 'e4 d5 exd5 Qxd5 Nc3', accept: ['Qa5', 'Qd6', 'Qd8'], explain: '...Da5, ...Dd6 o ...Dd8. Evita ...De5+?, donde la dama seguiría siendo atacada.' }
    ]
  },
  {
    id: 'india-rey', name: 'India de Rey', side: 'b', level: 'Avanzado', eco: 'E60',
    desc: 'Las negras dejan que las blancas ocupen el centro para atacarlo después con ...e5 o ...c5 y lanzar un ataque en el flanco de rey.',
    ideas: ['Fianchetto del alfil en g7.', 'Enroque rápido y ruptura ...e5.', 'Si el centro se cierra, ataque con ...f5.'],
    lines: [
      { name: 'Clásica', moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7',
        notes: { 4: '...g6: preparando el fianchetto.', 6: '...Ag7: el alfil vigila la gran diagonal.', 10: 'Enroque antes de luchar por el centro.', 12: '...e5: la ruptura típica.', 16: '...Ce7: el caballo irá a apoyar ...f5.' } },
      { name: 'Contra el fianchetto', moves: 'd4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5',
        notes: { 7: 'g3: las blancas también fianquetan.', 14: '...e5: incluso aquí la ruptura es la misma.' } }
    ],
    traps: []
  },
  {
    id: 'italiana-negras', name: 'Italiana con negras', side: 'b', level: 'Principiante', eco: 'C50',
    desc: 'Cómo responder a la Italiana con negras: desarrollo simétrico y cuidado con el punto f7.',
    ideas: ['...e5 y ...Cc6: desarrollo natural.', '...Ac5 o ...Cf6: elige tu estilo.', 'Enroca pronto y vigila f7.'],
    lines: [
      { name: 'Giuoco Piano', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
        notes: { 2: '...e5 reta el centro.', 4: '...Cc6 defiende e5.', 6: '...Ac5: el alfil también apunta a f2.', 8: '...Cf6 ataca e4.', 12: 'Enroque: posición equilibrada.' } },
      { name: 'Dos Caballos', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6',
        notes: { 6: '...Cf6 contraataca e4 en vez de copiar ...Ac5.', 8: '...Ae7: sólido.' } }
    ],
    traps: [
      { title: 'El mate del pastor', q: 'La dama y el alfil blancos apuntan a f7. Defiéndete.', moves: 'e4 e5 Bc4 Nc6 Qh5', accept: ['g6', 'Qe7', 'Qf6'], explain: '...g6 ataca a la dama; ...De7 también defiende f7. ¡Nunca ...Cf6?? por Dxf7#!' }
    ]
  }
];

// short names for positions not covered by the lines above (shown in the game panel)
export const EXTRA_NAMES = [
  ['e4', 'Apertura del peón de rey'], ['d4', 'Apertura del peón de dama'], ['c4', 'Apertura Inglesa'], ['Nf3', 'Apertura Réti'],
  ['e4 e5', 'Partida abierta'], ['e4 e5 Nf3', 'Apertura del caballo de rey'], ['e4 e5 Nf3 Nc6', 'Apertura del caballo de rey'],
  ['e4 e5 Nf3 d6', 'Defensa Philidor'], ['e4 e5 Nf3 Nf6', 'Defensa Petrov'], ['e4 e5 f4', 'Gambito de rey'], ['e4 e5 Nc3', 'Apertura Vienesa'],
  ['e4 e5 Bc4', 'Apertura del alfil'], ['e4 e5 Qh5', 'Ataque Parham'], ['e4 e5 Nf3 f6', 'Defensa Damiano'],
  ['e4 c5', 'Defensa Siciliana'], ['e4 e6', 'Defensa Francesa'], ['e4 c6', 'Defensa Caro-Kann'], ['e4 d5', 'Defensa Escandinava'],
  ['e4 d6', 'Defensa Pirc'], ['e4 g6', 'Defensa Moderna'], ['e4 Nf6', 'Defensa Alekhine'], ['e4 Nc6', 'Defensa Nimzowitsch'],
  ['d4 d5', 'Partida cerrada'], ['d4 d5 c4', 'Gambito de dama'], ['d4 d5 Bf4', 'Sistema Londres'], ['d4 Nf6', 'Defensa india'],
  ['d4 Nf6 c4 e6', 'Defensa india'], ['d4 Nf6 c4 e6 Nc3 Bb4', 'Defensa Nimzoindia'], ['d4 Nf6 c4 g6', 'Defensa India de Rey'],
  ['d4 Nf6 c4 g6 Nc3 d5', 'Defensa Grünfeld'], ['d4 f5', 'Defensa Holandesa'], ['d4 e5', 'Gambito Englund'], ['d4 Nf6 Bf4', 'Sistema Londres'],
  ['f4', 'Apertura Bird'], ['b3', 'Apertura Larsen'], ['g3', 'Apertura del fianchetto de rey'], ['Nc3', 'Apertura Van Geet'],
  ['g4', 'Apertura Grob'], ['b4', 'Apertura Polaca'], ['a3', 'Apertura Anderssen']
];
