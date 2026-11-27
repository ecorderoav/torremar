// The course: units → lessons → exercises (Spanish). Exercise types:
//   learn  explanation card with a board (arrows, marks, a short animated demo)
//   quiz   multiple choice (optionally about a position)
//   tap    tap one square (or any of several), or select all the right squares (multi)
//   move   play the right move: accept list, goal 'mate' | 'check' | 'legal', or a forcing line with replies
//   stars  collect every star with one piece
//   match  pair the tiles of two columns
//   play   finish a position against the engine (mate, promote)
// Items with gen are built when the lesson starts, so every replay is a little different.
import { pieceTargets, fenToMap, mapToFen, sqName, sqFR, ALL_SQUARES, isLight } from './board.js';

export const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const UNITS = [
  {
    id: 'u1', level: 'Principiante', title: 'El tablero', color: '#58cc02', edge: '#46a302', icon: 'board',
    desc: 'Casillas, filas, columnas y la posición inicial.',
    guide: [
      { h: '64 casillas', p: 'El tablero tiene 8 filas y 8 columnas. Se coloca con una casilla clara en la esquina de abajo a la derecha: «blanca a la derecha».', fen: EMPTY, marks: { h1: 'hint' } },
      { h: 'Coordenadas', p: 'Las columnas van de la a a la h y las filas del 1 al 8. Cada casilla se nombra con su columna y su fila, por ejemplo e4.', fen: EMPTY, marks: { e4: 'pick' } },
      { h: 'La posición inicial', p: 'Torres en las esquinas, luego caballos y alfiles. La dama va en la casilla de su color y el rey a su lado. Siempre empiezan las blancas.', fen: START }
    ],
    lessons: [
      { id: 'u1l1', title: 'Conoce el tablero', items: [
        { t: 'learn', title: 'Bienvenido a Torremar', text: 'Vas a aprender ajedrez paso a paso, con ejercicios cortos sobre el tablero. Empecemos por lo básico: el tablero.', fen: START },
        { t: 'learn', title: '64 casillas', text: 'El tablero tiene 8 filas y 8 columnas: 64 casillas que alternan entre claras y oscuras.', fen: EMPTY },
        { t: 'learn', title: 'Blanca a la derecha', text: 'Colócalo siempre con una casilla clara en la esquina de abajo a la derecha. Si está al revés, ¡el rey y la dama se cruzan!', fen: EMPTY, marks: { h1: 'hint' } },
        { t: 'quiz', q: '¿Cuántas casillas tiene un tablero de ajedrez?', options: ['32', '64', '81', '100'], answer: 1, explain: '8 filas × 8 columnas = 64 casillas.' },
        { t: 'quiz', q: '¿De qué color es la casilla marcada, la de abajo a la derecha?', fen: EMPTY, marks: { h1: 'pick' }, options: ['Clara', 'Oscura'], answer: 0, explain: '«Blanca a la derecha»: la esquina inferior derecha siempre es clara.', why: { marks: { h1: 'hint', a1: 'pick' }, text: 'h1, abajo a la derecha, es clara. a1, en la otra esquina, es oscura.' } },
        { t: 'tap', q: 'Toca la casilla de la esquina inferior izquierda', fen: EMPTY, targets: ['a1'], explain: 'Es la casilla a1, la primera de todas.' },
        { t: 'tap', q: 'Toca la casilla de la esquina superior derecha', fen: EMPTY, targets: ['h8'], explain: 'Es h8: la última columna y la última fila.' },
        { t: 'quiz', q: '¿Quién hace la primera jugada de la partida?', options: ['Las blancas', 'Las negras', 'Se sortea'], answer: 0, explain: 'Siempre empiezan las blancas.' }
      ] },
      { id: 'u1l2', title: 'Filas y columnas', items: [
        { t: 'learn', title: 'Columnas', text: 'Las columnas son las líneas verticales. Se nombran con letras, de la a a la h. Esta es la columna e.', fen: EMPTY, marks: line('e', 'file', 'hint') },
        { t: 'learn', title: 'Filas', text: 'Las filas son las líneas horizontales y van del 1 al 8. La fila 1 es la de las blancas. Esta es la fila 4.', fen: EMPTY, marks: line(4, 'rank', 'hint') },
        { t: 'tap', q: 'Toca cualquier casilla de la columna d', fen: EMPTY, targets: line('d', 'file'), any: true, explain: 'La columna d va de d1 a d8.' },
        { t: 'tap', q: 'Toca cualquier casilla de la fila 5', fen: EMPTY, targets: line(5, 'rank'), any: true, explain: 'La fila 5 va de a5 a h5.' },
        { t: 'learn', title: 'El nombre de cada casilla', text: 'Cada casilla se llama con su columna y su fila. La casilla marcada es la e4: columna e, fila 4.', fen: EMPTY, marks: { e4: 'pick' } },
        { gen: 'coord' }, { gen: 'coord' }, { gen: 'name' }, { gen: 'coord' }, { gen: 'name' }
      ] },
      { id: 'u1l3', title: 'La posición inicial', items: [
        { t: 'learn', title: 'Así empieza la partida', text: 'Cada jugador tiene 16 piezas: un rey, una dama, dos torres, dos alfiles, dos caballos y ocho peones.', fen: START },
        { t: 'learn', title: 'Las esquinas', text: 'Las torres van en las esquinas. A su lado, los caballos, y después los alfiles.', fen: START, marks: { a1: 'hint', h1: 'hint', b1: 'pick', g1: 'pick', c1: 'ok', f1: 'ok' } },
        { t: 'learn', title: 'La dama en su color', text: 'La dama va en la casilla de su color: la dama blanca en d1 (clara) y la negra en d8 (oscura). El rey se queda a su lado.', fen: START, marks: { d1: 'pick', d8: 'pick', e1: 'hint', e8: 'hint' } },
        { t: 'match', q: 'Une cada pieza con su nombre', pairs: [['wK', 'Rey'], ['wQ', 'Dama'], ['wR', 'Torre'], ['wB', 'Alfil'], ['wN', 'Caballo']] },
        { t: 'tap', q: 'Toca el rey blanco', fen: START, targets: ['e1'], explain: 'El rey blanco empieza en e1.' },
        { t: 'tap', q: 'Toca la dama negra', fen: START, targets: ['d8'], explain: 'La dama negra empieza en d8, una casilla oscura: su color.' },
        { t: 'quiz', q: '¿En qué casilla empieza la dama blanca?', options: ['c1', 'd1', 'e1', 'd8'], answer: 1, explain: 'd1: la dama blanca en casilla clara.' },
        { t: 'tap', q: 'Selecciona los dos caballos blancos', fen: START, targets: ['b1', 'g1'], multi: true, explain: 'Los caballos blancos están en b1 y g1.' }
      ] },
      { id: 'u1l4', title: 'Repaso del tablero', review: true, items: [
        { gen: 'coord' }, { gen: 'name' }, { gen: 'coord' }, { gen: 'coord' }, { gen: 'name' },
        { t: 'tap', q: 'Toca el alfil negro que está en casilla clara', fen: START, targets: ['c8'], explain: 'c8 es clara; el otro alfil negro, en f8, está en casilla oscura.' },
        { gen: 'coord' }, { gen: 'name' }
      ] }
    ]
  },
  {
    id: 'u2', level: 'Principiante', title: 'Cómo se mueven las piezas', color: '#1cb0f6', edge: '#1899d6', icon: 'knight',
    desc: 'Torre, alfil, dama, rey, caballo y peón.',
    guide: [
      { h: 'Torre', p: 'Línea recta, tantas casillas como quiera. No salta.', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', show: 'd4' },
      { h: 'Alfil', p: 'Diagonal, tantas casillas como quiera. Nunca cambia de color de casilla.', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', show: 'd4' },
      { h: 'Dama', p: 'Combina torre y alfil: la pieza más poderosa.', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', show: 'd4' },
      { h: 'Rey', p: 'Una casilla en cualquier dirección y nunca a una casilla atacada.', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', show: 'd4' },
      { h: 'Caballo', p: 'En forma de L y salta por encima de las piezas.', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', show: 'd4' },
      { h: 'Peón', p: 'Avanza recto (dos casillas en su primer movimiento) y captura en diagonal.', fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', show: 'e2' }
    ],
    lessons: [
      { id: 'u2l1', title: 'La torre', piece: 'R', items: [
        { t: 'learn', title: 'La torre', text: 'Se mueve en línea recta: arriba, abajo, a la izquierda o a la derecha, tantas casillas como quiera.', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', show: 'd4', arrows: [['d4', 'd8'], ['d4', 'd1'], ['d4', 'a4'], ['d4', 'h4']] },
        { t: 'learn', title: 'No puede saltar', text: 'Si una pieza tuya le corta el paso, se detiene antes. Si es una pieza rival, puede capturarla ocupando su casilla.', fen: '8/8/3P4/8/3R2n1/8/8/8 w - - 0 1', show: 'd4' },
        { gen: 'reach', piece: 'R' },
        { t: 'move', q: 'Captura el alfil negro con la torre', fen: '8/8/8/1b6/8/8/8/1R6 w - - 0 1', accept: ['b1b5'], explain: 'La torre sube por la columna b hasta capturar el alfil.' },
        { gen: 'stars', piece: 'R', n: 2 }, { gen: 'stars', piece: 'R', n: 3 },
        { t: 'quiz', q: '¿Puede la torre moverse en diagonal?', options: ['Sí', 'No'], answer: 1, explain: 'La torre solo se mueve en línea recta. En diagonal se mueve el alfil.' },
        { gen: 'stars', piece: 'R', n: 4 }
      ] },
      { id: 'u2l2', title: 'El alfil', piece: 'B', items: [
        { t: 'learn', title: 'El alfil', text: 'Se mueve en diagonal, tantas casillas como quiera, mientras no encuentre piezas en el camino.', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', show: 'd4', arrows: [['d4', 'h8'], ['d4', 'a7'], ['d4', 'a1'], ['d4', 'g1']] },
        { t: 'learn', title: 'Siempre del mismo color', text: 'Un alfil nunca cambia de color de casilla. Por eso cada jugador tiene un alfil de casillas claras y otro de casillas oscuras.', fen: '8/8/8/8/8/8/8/2B2B2 w - - 0 1', marks: { c1: 'pick', f1: 'hint' } },
        { gen: 'reach', piece: 'B' },
        { t: 'move', q: 'Captura la torre negra con el alfil', fen: '8/8/8/5r2/8/8/2B5/8 w - - 0 1', accept: ['c2f5'], explain: 'El alfil recorre la diagonal c2-d3-e4-f5.' },
        { gen: 'stars', piece: 'B', n: 2 }, { gen: 'stars', piece: 'B', n: 3 },
        { t: 'quiz', q: 'El alfil de c1 está en una casilla oscura. ¿Podrá llegar alguna vez a una casilla clara?', fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', marks: { c1: 'pick' }, options: ['Sí', 'No'], answer: 1, explain: 'Moviéndose en diagonal, siempre se queda en casillas de su color.', why: { arrows: [['c1', 'h6'], ['c1', 'a3']], text: 'Sus diagonales solo pasan por casillas oscuras.' } },
        { gen: 'stars', piece: 'B', n: 3 }
      ] },
      { id: 'u2l3', title: 'La dama', piece: 'Q', items: [
        { t: 'learn', title: 'La dama', text: 'La pieza más poderosa: se mueve como la torre y como el alfil a la vez, en línea recta o en diagonal.', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', show: 'd4' },
        { gen: 'reach', piece: 'Q' },
        { t: 'move', q: 'Captura la pieza negra que está a tu alcance', fen: '8/8/8/7r/1n6/8/8/3Q4 w - - 0 1', accept: ['d1h5'], explain: 'Por la diagonal d1-h5 la dama alcanza la torre. El caballo de b4 no está en ninguna de sus líneas.' },
        { gen: 'stars', piece: 'Q', n: 3 }, { gen: 'stars', piece: 'Q', n: 4 },
        { t: 'quiz', q: '¿Puede la dama moverse en forma de L, como el caballo?', options: ['Sí', 'No'], answer: 1, explain: 'La dama no salta: solo línea recta y diagonal.' },
        { gen: 'stars', piece: 'Q', n: 5 }
      ] },
      { id: 'u2l4', title: 'El rey', piece: 'K', items: [
        { t: 'learn', title: 'El rey', text: 'Se mueve una sola casilla en cualquier dirección. Es la pieza más importante: si lo atrapan, pierdes la partida.', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', show: 'd4' },
        { gen: 'reach', piece: 'K' },
        { gen: 'stars', piece: 'K', n: 2 }, { gen: 'stars', piece: 'K', n: 3 },
        { t: 'learn', title: 'Nunca a una casilla atacada', text: 'El rey no puede ir a una casilla que ataque una pieza rival. Aquí la torre negra controla toda la fila 5.', fen: '7k/8/8/r7/4K3/8/8/8 w - - 0 1', marks: { d5: 'bad', e5: 'bad', f5: 'bad' }, arrows: [['a5', 'h5', 'r']] },
        { t: 'tap', q: 'Selecciona todas las casillas a las que el rey blanco puede ir de verdad', fen: '7k/8/8/r7/4K3/8/8/8 w - - 0 1', targets: ['d3', 'e3', 'f3', 'd4', 'f4'], multi: true, explain: 'Las casillas de la fila 5 están atacadas por la torre.' }
      ] },
      { id: 'u2l5', title: 'El caballo', piece: 'N', items: [
        { t: 'learn', title: 'El caballo', text: 'Se mueve en forma de L: dos casillas en una dirección y una hacia el lado.', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', show: 'd4', arrows: [['d4', 'e6'], ['d4', 'b5']] },
        { t: 'learn', title: 'El único que salta', text: 'Es la única pieza que puede saltar por encima de otras. Por eso puede salir al principio aunque los peones estén delante.', fen: '8/8/8/8/8/8/PPPP4/1N6 w - - 0 1', show: 'b1' },
        { gen: 'reach', piece: 'N' },
        { t: 'move', q: 'Captura la dama negra con el caballo', fen: '8/8/8/4q3/8/3N4/8/8 w - - 0 1', accept: ['d3e5'], explain: 'De d3 a e5: dos hacia arriba y una a la derecha.' },
        { gen: 'stars', piece: 'N', n: 1 }, { gen: 'stars', piece: 'N', n: 2 },
        { t: 'quiz', q: 'Si el caballo está en una casilla clara, ¿a qué color de casilla salta?', options: ['Clara', 'Oscura', 'Depende'], answer: 1, explain: 'El caballo cambia de color en cada salto.' },
        { gen: 'stars', piece: 'N', n: 3 }
      ] },
      { id: 'u2l6', title: 'El peón', piece: 'P', items: [
        { t: 'learn', title: 'El peón', text: 'Avanza una casilla hacia delante. En su primer movimiento puede avanzar dos.', fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', show: 'e2' },
        { t: 'learn', title: 'Captura en diagonal', text: 'El peón captura en diagonal, una casilla hacia delante. No puede capturar recto: aquí el peón negro de e5 le bloquea.', fen: '8/8/8/3npr2/4P3/8/8/8 w - - 0 1', show: 'e4' },
        { t: 'tap', q: 'Selecciona todas las casillas a las que puede ir este peón', fen: '8/8/8/8/8/3n4/4P3/8 w - - 0 1', targets: ['e3', 'e4', 'd3'], multi: true, explain: 'Puede avanzar a e3 o e4, o capturar el caballo en d3.' },
        { t: 'move', q: 'Captura la torre con el peón', fen: '8/8/8/8/2r1b3/3P4/8/8 w - - 0 1', accept: ['d3c4'], explain: 'El peón captura en diagonal hacia delante: d3 por c4.' },
        { t: 'quiz', q: '¿Puede un peón moverse hacia atrás?', options: ['Sí', 'No'], answer: 1, explain: 'Los peones solo avanzan. Por eso hay que pensar antes de moverlos.' },
        { t: 'quiz', q: 'Hay una pieza rival justo delante de tu peón. ¿Puede capturarla?', fen: '8/8/4n3/4P3/8/8/8/8 w - - 0 1', options: ['Sí', 'No'], answer: 1, explain: 'El peón solo captura en diagonal. Si tiene una pieza delante, queda bloqueado.', why: { arrows: [['e5', 'd6'], ['e5', 'f6']], marks: { e6: 'bad' }, text: 'El peón solo puede capturar en d6 o f6. Hacia delante, bloqueado.' } },
        { t: 'move', q: 'Avanza el peón dos casillas', fen: '8/8/8/8/8/8/2P5/8 w - - 0 1', accept: ['c2c4'], explain: 'Desde su casilla inicial, el peón puede avanzar dos.' }
      ] },
      { id: 'u2l7', title: 'Repaso de las piezas', review: true, items: [
        { t: 'match', q: 'Une cada pieza con cómo se mueve', pairs: [['wR', 'En línea recta'], ['wB', 'En diagonal'], ['wN', 'En forma de L'], ['wK', 'Una casilla'], ['wQ', 'Recta y diagonal']] },
        { gen: 'stars', piece: 'R', n: 4 }, { gen: 'stars', piece: 'N', n: 3 }, { gen: 'reach', piece: 'B' }, { gen: 'stars', piece: 'Q', n: 5 }, { gen: 'reach', piece: 'N' }, { gen: 'stars', piece: 'B', n: 4 }
      ] }
    ]
  },
  {
    id: 'u3', level: 'Principiante', title: 'Capturar y valor de las piezas', color: '#ff9600', edge: '#e08600', icon: 'scale',
    desc: 'Cuánto vale cada pieza y cómo ganar material.',
    guide: [
      { h: 'El valor de las piezas', p: 'Peón 1 · Caballo 3 · Alfil 3 · Torre 5 · Dama 9. El rey no tiene precio: si lo pierdes, pierdes la partida.' },
      { h: 'Piezas indefensas', p: 'Antes de capturar, mira si la pieza está defendida. Capturar una pieza indefensa es ganar material gratis.' },
      { h: 'Cambios', p: 'Si capturas y te capturan, suma lo que ganas y lo que pierdes. Dar una torre (5) por un caballo (3) es perder 2 puntos.' }
    ],
    lessons: [
      { id: 'u3l1', title: 'Cuánto vale cada pieza', items: [
        { t: 'learn', title: 'Valores', text: 'Peón 1 · Caballo 3 · Alfil 3 · Torre 5 · Dama 9. El rey no tiene precio: nunca se puede cambiar.', fen: '8/8/8/8/1PNBRQ2/8/8/8 w - - 0 1' },
        { t: 'match', q: 'Une cada pieza con su valor', pairs: [['wP', '1 punto'], ['wN', '3 puntos'], ['wR', '5 puntos'], ['wQ', '9 puntos']] },
        { t: 'quiz', q: '¿Qué vale más?', options: ['Una torre', 'Un alfil'], answer: 0, explain: 'La torre vale 5 y el alfil 3.' },
        { t: 'quiz', q: 'Cambias tu alfil por la torre del rival. ¿Qué pasa con el material?', options: ['Ganas 2 puntos', 'Pierdes 2 puntos', 'Queda igual'], answer: 0, explain: 'Das 3 y recibes 5: ganas 2. A esto se le llama ganar la calidad.' },
        { t: 'quiz', q: '¿Cuántos peones vale una dama?', options: ['5', '7', '9', '12'], answer: 2, explain: 'La dama vale 9 puntos.' },
        { t: 'quiz', q: 'Das tu caballo a cambio de un peón. ¿Cuántos puntos pierdes?', options: ['1', '2', '3'], answer: 1, explain: 'Das 3 y recibes 1: pierdes 2.' }
      ] },
      { id: 'u3l2', title: 'Elige bien qué capturar', items: [
        { t: 'learn', title: 'Captura la pieza grande', text: 'Cuando puedas capturar varias piezas, elige normalmente la de más valor.', fen: '4k3/8/8/3q1n2/4P3/8/8/4K3 w - - 0 1', arrows: [['e4', 'd5'], ['e4', 'f5', 'o']] },
        { t: 'move', q: 'Puedes capturar dos piezas. Captura la de más valor.', fen: '6k1/2r5/5b2/3N4/8/8/8/6K1 w - - 0 1', accept: ['d5c7'], explain: 'La torre vale 5 y el alfil 3.' },
        { t: 'move', q: 'Captura la pieza que vale más', fen: '4k3/8/8/3q1n2/4P3/8/8/4K3 w - - 0 1', accept: ['e4d5'], explain: '¡Un peón por una dama!' },
        { t: 'learn', title: '¿Está defendida?', text: 'Una pieza defendida se puede recapturar. Aquí el alfil de d6 está defendido por el peón de c7; el caballo de h5 no tiene defensa.', fen: '4k3/2p5/3b4/7n/8/8/8/3QK3 w - - 0 1', arrows: [['c7', 'd6', 'r']], marks: { h5: 'ok' } },
        { t: 'move', q: 'Captura la pieza que NO está defendida', fen: '4k3/2p5/3b4/7n/8/8/8/3QK3 w - - 0 1', accept: ['d1h5'], explain: 'Si la dama captura en d6, el peón de c7 la recaptura.' },
        { t: 'move', q: 'Gana material sin perder tu alfil', fen: '4k3/5p2/n7/8/2B5/8/8/4K3 w - - 0 1', accept: ['c4a6'], explain: 'Si capturas f7, el rey te captura el alfil. El caballo de a6 está solo.' }
      ] },
      { id: 'u3l3', title: 'Gana material', items: [
        { t: 'learn', title: 'Mira todas las capturas', text: 'Un buen hábito: antes de cada jugada, revisa todas las capturas posibles, tuyas y de tu rival. Así no se te escapa nada.', fen: '4k3/2p5/3b4/7n/8/8/8/3QK3 w - - 0 1' },
        { t: 'quiz', q: 'Tu torre captura un caballo que está defendido por un peón. Después del cambio, ¿cómo quedas?', options: ['Gano 2 puntos', 'Pierdo 2 puntos', 'Igual'], answer: 1, explain: 'Ganas el caballo (3) pero pierdes la torre (5).' },
        { gen: 'puzzle', theme: 'hanging', max: 1000 }, { gen: 'puzzle', theme: 'hanging', max: 1000 }, { gen: 'puzzle', theme: 'hanging', max: 1100 }, { gen: 'puzzle', theme: 'hanging', max: 1100 }
      ] }
    ]
  },
  {
    id: 'u4', level: 'Principiante', title: 'Jaque y jaque mate', color: '#ff4b4b', edge: '#ea2b2b', icon: 'crown',
    desc: 'Atacar al rey, defenderse y ganar la partida.',
    guide: [
      { h: 'Jaque', p: 'Una pieza ataca al rey. El rival tiene que salir del jaque en su siguiente jugada.' },
      { h: 'Salir del jaque', p: 'Mueve el rey, tapa el jaque con otra pieza o captura la pieza que ataca.' },
      { h: 'Jaque mate', p: 'Jaque del que no se puede salir: la partida termina.', fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', marks: { g8: 'check' } },
      { h: 'Ahogado', p: 'Si el rival no está en jaque pero no tiene ninguna jugada legal, es tablas. ¡Cuidado al ir ganando!', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' }
    ],
    lessons: [
      { id: 'u4l1', title: 'El jaque', items: [
        { t: 'learn', title: 'Jaque', text: 'Cuando una pieza ataca al rey rival, es jaque. El rival está obligado a salir del jaque en su siguiente jugada.', fen: '4k3/8/8/8/8/8/8/4R1K1 b - - 0 1', marks: { e8: 'check' }, arrows: [['e1', 'e8', 'r']] },
        { t: 'move', q: 'Da jaque al rey negro con la torre', fen: '4k3/8/8/8/8/8/8/R5K1 w - - 0 1', goal: 'check', explain: 'Ra8 o Re1 atacan al rey.' },
        { t: 'move', q: 'Da jaque con el caballo', fen: '4k3/8/8/8/4N3/8/8/6K1 w - - 0 1', goal: 'check', explain: 'Desde d6 o f6, el caballo ataca e8.' },
        { t: 'tap', q: '¿Qué pieza blanca está dando jaque? Tócala.', fen: '6k1/8/8/8/8/1BN5/8/R5K1 b - - 0 1', targets: ['b3'], explain: 'El alfil de b3 ataca al rey por la diagonal b3-g8.' },
        { t: 'move', q: 'Da jaque con la dama', fen: '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', goal: 'check', explain: 'Dd8 da jaque por la fila 8. ¿Y ves que además es mate?' }
      ] },
      { id: 'u4l2', title: 'Salir del jaque', items: [
        { t: 'learn', title: 'Tres formas de salir', text: '1) Mover el rey a una casilla segura. 2) Tapar el jaque poniendo una pieza en medio. 3) Capturar la pieza que da jaque.', fen: '4r1k1/8/8/8/8/3P4/8/4K2B w - - 0 1', marks: { e1: 'check' }, arrows: [['e8', 'e1', 'r']] },
        { t: 'move', q: 'Tu rey está en jaque. Sal moviendo el rey.', fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1', goal: 'legal', explain: 'Cualquier casilla fuera de la columna e sirve.' },
        { t: 'move', q: 'Sal del jaque tapándolo con el alfil', fen: '4r1k1/8/8/8/8/3P4/8/4K2B w - - 0 1', accept: ['h1e4'], explain: 'El alfil se interpone en e4, y además el peón de d3 lo defiende.' },
        { t: 'move', q: 'Sal del jaque capturando la torre que ataca', fen: '6k1/1R6/8/8/8/8/5PPP/1r4K1 w - - 0 1', accept: ['b7b1'], explain: 'Tu torre baja hasta b1 y captura. Era la única salida.' },
        { t: 'quiz', q: '¿Puedes enrocar para salir de un jaque?', options: ['Sí', 'No'], answer: 1, explain: 'Nunca se puede enrocar estando en jaque.' }
      ] },
      { id: 'u4l3', title: '¿Es jaque mate?', items: [
        { t: 'learn', title: 'Jaque mate', text: 'Si el rey está en jaque y no hay ninguna forma de salir, es jaque mate y la partida se acaba. Aquí el rey negro no puede escapar: sus propios peones le encierran.', fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', marks: { g8: 'check' }, arrows: [['d8', 'g8', 'r']] },
        { t: 'quiz', q: '¿Es jaque mate?', fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', options: ['Sí', 'No'], answer: 0, explain: 'El rey no puede moverse ni nadie puede capturar o tapar la torre.', why: { arrows: [['d8', 'g8', 'r']], marks: { f7: 'bad', g7: 'bad', h7: 'bad' }, text: 'La torre ataca toda la fila 8 y los propios peones tapan las salidas del rey.' } },
        { t: 'quiz', q: '¿Es jaque mate?', fen: '3R2k1/5pp1/7p/8/8/8/8/6K1 b - - 0 1', options: ['Sí', 'No'], answer: 1, explain: 'El rey puede escapar a h7.', why: { moves: ['g8h7'], text: 'Mira: el rey se escapa a h7, la casilla que dejó libre el peón.' } },
        { t: 'quiz', q: '¿Es jaque mate?', fen: '6k1/5pQp/8/8/8/8/8/6K1 b - - 0 1', options: ['Sí', 'No'], answer: 1, explain: 'La dama no tiene defensa: el rey la captura.', why: { moves: ['g8g7'], text: 'La dama está sola, así que el rey se la come.' } },
        { t: 'quiz', q: '¿Es jaque mate?', fen: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4', options: ['Sí', 'No'], answer: 0, explain: 'La dama de f7 está defendida por el alfil: el famoso mate del pastor.', why: { arrows: [['c4', 'f7', 'r'], ['f7', 'e8', 'r']], text: 'El alfil de c4 protege a la dama, así que el rey no puede capturarla ni escapar.' } }
      ] },
      { id: 'u4l4', title: 'Mate en 1', items: [
        { t: 'move', q: 'Da jaque mate en una jugada', fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1', goal: 'mate', explain: 'Mate del pasillo: la torre en la última fila.' },
        { t: 'move', q: 'Da jaque mate en una jugada', fen: '7k/8/6K1/8/8/8/8/1Q6 w - - 0 1', goal: 'mate', explain: 'La dama, apoyada por el rey, cierra todas las casillas.' },
        { t: 'move', q: 'Da jaque mate con las torres', fen: '4k3/R7/8/8/8/8/8/1R4K1 w - - 0 1', goal: 'mate', explain: 'Una torre corta la fila 7 y la otra da jaque en la 8: mate de la escalera.' },
        { t: 'move', q: 'Da jaque mate en una jugada', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', goal: 'mate', explain: 'Dxf7#: el mate del pastor.' },
        { t: 'move', q: 'Da jaque mate con el caballo', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', goal: 'mate', explain: 'Mate de la coz: el rey está ahogado por sus propias piezas.' },
        { t: 'move', q: 'Da jaque mate en una jugada', fen: '7k/8/6K1/8/8/8/8/R7 w - - 0 1', goal: 'mate', explain: 'La torre da jaque en la fila 8 y el rey blanco tapa la salida.' }
      ] },
      { id: 'u4l5', title: 'Más mates en 1', items: [
        { gen: 'puzzle', theme: 'mateIn1', max: 1000 }, { gen: 'puzzle', theme: 'mateIn1', max: 1000 }, { gen: 'puzzle', theme: 'mateIn1', max: 1000 },
        { gen: 'puzzle', theme: 'mateIn1', max: 1000 }, { gen: 'puzzle', theme: 'mateIn1', max: 1000 }, { gen: 'puzzle', theme: 'mateIn1', max: 1000 }
      ] },
      { id: 'u4l6', title: 'Cuidado con el ahogado', items: [
        { t: 'learn', title: 'Ahogado = tablas', text: 'El rey negro no está en jaque, pero no tiene ninguna jugada legal. Eso es ahogado, y la partida termina en tablas aunque vayas ganando.', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', marks: { h8: 'hint', g8: 'bad', g7: 'bad', h7: 'bad' } },
        { t: 'quiz', q: 'Le toca a las negras. ¿Es mate o ahogado?', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', options: ['Mate', 'Ahogado'], answer: 1, explain: 'No hay jaque y el rey no tiene casillas: ahogado.', why: { marks: { g8: 'bad', g7: 'bad', h7: 'bad', h8: 'hint' }, text: 'Nadie ataca al rey, pero g8, g7 y h7 están vigiladas: no puede moverse. Eso es ahogado.' } },
        { t: 'quiz', q: 'Le toca a las negras. ¿Es mate o ahogado?', fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1', options: ['Mate', 'Ahogado'], answer: 0, explain: 'La dama da jaque, defendida por el rey: mate.', why: { arrows: [['g7', 'h8', 'r'], ['g6', 'g7', 'g']], text: 'La dama da jaque y el rey blanco la protege: no hay escapatoria.' } },
        { t: 'move', q: 'Da jaque mate, ¡sin ahogar al rey!', fen: '7k/8/4Q1K1/8/8/8/8/8 w - - 0 1', goal: 'mate', explain: 'De8 y Dc8 son mate. Df7 sería ahogado.' }
      ] }
    ]
  },
  {
    id: 'u5', level: 'Principiante', title: 'Jugadas especiales', color: '#ce82ff', edge: '#a568cc', icon: 'castle',
    desc: 'Enroque, coronación, captura al paso y tablas.',
    guide: [
      { h: 'Enroque', p: 'El rey va dos casillas hacia una torre y la torre salta al otro lado. Solo si ninguno se ha movido, no hay piezas en medio y el rey no está, ni pasa, ni cae en jaque.' },
      { h: 'Coronación', p: 'Un peón que llega a la última fila se convierte en dama, torre, alfil o caballo.' },
      { h: 'Captura al paso', p: 'Si un peón rival avanza dos casillas y queda al lado del tuyo, puedes capturarlo como si hubiera avanzado una. Solo en la jugada siguiente.' },
      { h: 'Tablas', p: 'Por ahogado, triple repetición, material insuficiente, 50 jugadas sin capturas ni movimientos de peón, o por acuerdo.' }
    ],
    lessons: [
      { id: 'u5l1', title: 'El enroque', items: [
        { t: 'learn', title: 'Enroque', text: 'El rey se mueve dos casillas hacia una torre y la torre salta al otro lado del rey. Pone al rey a salvo y saca la torre.', fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', demo: ['e1g1'] },
        { t: 'learn', title: 'Cuándo se puede', text: 'Solo si el rey y esa torre no se han movido, no hay piezas en medio y el rey no está en jaque, ni pasa ni cae en una casilla atacada.', fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1' },
        { t: 'move', q: 'Enroca en corto (hacia el lado del rey)', fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', accept: ['e1g1'], explain: 'Mueve el rey dos casillas hacia la derecha: la torre salta sola.' },
        { t: 'move', q: 'Ahora enroca en largo (hacia el lado de la dama)', fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', accept: ['e1c1'], explain: 'El rey va a c1 y la torre de a1 salta a d1.' },
        { t: 'move', q: 'Enroca hacia el lado en que sea legal', fen: 'r3k2r/ppp2ppp/8/8/2b5/8/PPP2PPP/R3K2R w KQkq - 0 1', accept: ['e1c1'], explain: 'El alfil de c4 ataca f1: el rey no puede pasar por ahí. Solo queda enrocar en largo.' },
        { t: 'quiz', q: '¿Puedes enrocar si tu rey está en jaque?', options: ['Sí', 'No'], answer: 1, explain: 'Primero tienes que salir del jaque.' }
      ] },
      { id: 'u5l2', title: 'Coronar un peón', items: [
        { t: 'learn', title: 'Coronación', text: 'Cuando un peón llega a la última fila, se convierte en la pieza que elijas. Casi siempre, en dama.', fen: '8/4P3/8/8/8/8/8/k6K w - - 0 1', demo: ['e7e8q'] },
        { t: 'move', q: 'Corona el peón', fen: '8/1P6/8/8/8/k7/8/7K w - - 0 1', accept: ['b7b8*'], explain: 'Avanza a b8 y elige la dama.' },
        { t: 'move', q: 'Corona capturando la torre', fen: '2r5/1P6/8/8/8/k7/8/7K w - - 0 1', accept: ['b7c8*'], explain: 'El peón captura en diagonal y corona a la vez.' },
        { t: 'quiz', q: '¿En qué puede convertirse un peón al coronar?', options: ['Solo en dama', 'En dama, torre, alfil o caballo', 'En cualquier pieza, también en rey'], answer: 1, explain: 'Puede ser cualquier pieza menos el rey (y menos seguir siendo peón).' }
      ] },
      { id: 'u5l3', title: 'Captura al paso', items: [
        { t: 'learn', title: 'Al paso', text: 'Mira: el peón negro avanza dos casillas para esquivar a tu peón. Puedes capturarlo como si solo hubiera avanzado una.', fen: '4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', demo: ['d7d5', 'e5d6'] },
        { t: 'move', q: 'Captura al paso', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', accept: ['e5d6'], explain: 'Tu peón va a d6 y el peón negro de d5 desaparece.' },
        { t: 'quiz', q: 'Si no capturas al paso enseguida, ¿puedes hacerlo más adelante?', options: ['Sí', 'No'], answer: 1, explain: 'Solo se puede justo en la jugada siguiente.' }
      ] },
      { id: 'u5l4', title: 'Las tablas', items: [
        { t: 'learn', title: 'Tablas', text: 'Una partida acaba en tablas (empate) por ahogado, por repetir la misma posición tres veces, por no quedar material para dar mate, por 50 jugadas seguidas sin capturas ni movimientos de peón, o por acuerdo.', fen: '8/8/4k3/8/8/3K4/8/8 w - - 0 1' },
        { t: 'quiz', q: 'Solo quedan los dos reyes en el tablero. ¿Qué pasa?', fen: '8/8/4k3/8/8/3K4/8/8 w - - 0 1', options: ['Gana quien mueve', 'Tablas', 'Se sigue jugando'], answer: 1, explain: 'Nadie puede dar mate: tablas por material insuficiente.' },
        { t: 'quiz', q: '¿Puede un rey con un caballo dar mate a un rey solo?', options: ['Sí', 'No'], answer: 1, explain: 'No es posible forzar el mate: tablas.' },
        { t: 'quiz', q: 'La misma posición se repite por tercera vez. ¿Resultado?', options: ['Gana blancas', 'Tablas', 'Gana negras'], answer: 1, explain: 'Tablas por triple repetición.' }
      ] }
    ]
  },
  {
    id: 'u6', level: 'Intermedio', title: 'Tácticas', color: '#00c2a8', edge: '#00a28c', icon: 'bolt',
    desc: 'Piezas colgadas, horquillas, clavadas y mates en 2.',
    guide: [
      { h: 'Pieza colgada', p: 'Una pieza atacada y sin defensa. Busca siempre las que regala tu rival, y no dejes las tuyas.' },
      { h: 'Horquilla', p: 'Una pieza ataca dos a la vez. El rival solo puede salvar una.', fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', arrows: [['c7', 'e8', 'r'], ['c7', 'a8', 'r']] },
      { h: 'Clavada', p: 'Una pieza no puede moverse porque dejaría al descubierto otra más valiosa detrás.' },
      { h: 'Mate en 2', p: 'Una jugada que obliga al rival a responder, y luego el mate. Busca primero los jaques.' }
    ],
    lessons: [
      { id: 'u6l1', title: 'Piezas colgadas', items: [
        { t: 'learn', title: 'Pieza colgada', text: 'Una pieza colgada está atacada y sin defensa. Antes de cada jugada pregúntate: ¿qué ha dejado colgado mi rival?', fen: '4k3/2p5/3b4/7n/8/8/8/3QK3 w - - 0 1', arrows: [['d1', 'h5']] },
        { gen: 'puzzle', theme: 'hanging', max: 1200 }, { gen: 'puzzle', theme: 'hanging', max: 1200 }, { gen: 'puzzle', theme: 'hanging', max: 1300 }, { gen: 'puzzle', theme: 'hanging', max: 1300 }, { gen: 'puzzle', theme: 'hanging', max: 1400 }
      ] },
      { id: 'u6l2', title: 'La horquilla', items: [
        { t: 'learn', title: 'Ataque doble', text: 'Una horquilla es atacar dos piezas a la vez. El caballo es el rey de las horquillas: aquí da jaque y ataca la torre.', fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', demo: ['b5c7'], arrows: [['c7', 'e8', 'r'], ['c7', 'a8', 'r']] },
        { t: 'move', q: 'Encuentra la horquilla y gana la torre', fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', line: ['b5c7', 'e8d7', 'c7a8'], explain: 'Cc7+ y, tras mover el rey, Cxa8.' },
        { gen: 'puzzle', theme: 'fork', max: 1600 }, { gen: 'puzzle', theme: 'fork', max: 1600 }, { gen: 'puzzle', theme: 'fork', max: 1700 }
      ] },
      { id: 'u6l3', title: 'La clavada', items: [
        { t: 'learn', title: 'Clavada', text: 'El alfil de b5 clava el caballo de c6: si el caballo se mueve, el rey quedaría en jaque, así que no puede.', fen: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', arrows: [['b5', 'e8', 'r']], marks: { c6: 'bad' } },
        { t: 'move', q: 'El caballo negro está clavado. Atácalo con un peón y gánalo.', fen: '4k3/8/3p4/4n3/8/8/5P2/4R1K1 w - - 0 1', line: ['f2f4', 'e8d7', 'f4e5'], explain: 'f4 ataca al caballo, que no puede huir sin dejar al rey en jaque.' },
        { gen: 'puzzle', theme: 'advantage', max: 1500 }, { gen: 'puzzle', theme: 'check', max: 1500 }, { gen: 'puzzle', theme: 'advantage', max: 1600 }
      ] },
      { id: 'u6l4', title: 'Mate en 2', items: [
        { t: 'learn', title: 'Piensa en dos jugadas', text: 'En un mate en 2, tu primera jugada obliga al rival y la segunda es mate. Empieza mirando los jaques y las capturas.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1' },
        { gen: 'puzzle', theme: 'mateIn2', max: 1500 }, { gen: 'puzzle', theme: 'mateIn2', max: 1500 }, { gen: 'puzzle', theme: 'mateIn2', max: 1600 }, { gen: 'puzzle', theme: 'mateIn2', max: 1700 }
      ] },
      { id: 'u6l5', title: 'Repaso de tácticas', review: true, items: [
        { gen: 'puzzle', theme: 'any', max: 1500 }, { gen: 'puzzle', theme: 'any', max: 1500 }, { gen: 'puzzle', theme: 'any', max: 1600 }, { gen: 'puzzle', theme: 'any', max: 1600 }, { gen: 'puzzle', theme: 'any', max: 1700 }, { gen: 'puzzle', theme: 'any', max: 1800 }
      ] }
    ]
  },
  {
    id: 'u7', level: 'Principiante', title: 'Aperturas', color: '#ffc800', edge: '#e0a800', icon: 'book',
    desc: 'Cómo empezar bien una partida.',
    guide: [
      { h: 'Tres reglas', p: 'Controla el centro, desarrolla caballos y alfiles, y enroca pronto. No muevas la misma pieza dos veces sin motivo ni saques la dama demasiado pronto.', fen: START, marks: { e4: 'hint', d4: 'hint', e5: 'hint', d5: 'hint' } },
      { h: 'El punto f7', p: 'Al principio, f7 (y f2 para las blancas) solo lo defiende el rey: es el blanco del mate del pastor.' },
      { h: 'Aperturas famosas', p: 'Italiana (1.e4 e5 2.Cf3 Cc6 3.Ac4), Española (3.Ab5), Siciliana (1.e4 c5) y Gambito de dama (1.d4 d5 2.c4).' }
    ],
    lessons: [
      { id: 'u7l1', title: 'Los principios', items: [
        { t: 'learn', title: 'El centro', text: 'Las casillas centrales son las más importantes: desde ahí tus piezas controlan más tablero.', fen: START, marks: { e4: 'hint', d4: 'hint', e5: 'hint', d5: 'hint' } },
        { t: 'move', q: 'Juega una primera jugada que ocupe el centro con un peón', fen: START, accept: ['e2e4', 'd2d4'], explain: '1.e4 y 1.d4 son las jugadas más populares.' },
        { t: 'move', q: 'Desarrolla un caballo hacia el centro', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', accept: ['g1f3', 'b1c3'], explain: 'Los caballos se desarrollan hacia el centro: Cf3 o Cc3.' },
        { t: 'move', q: 'Desarrolla el alfil a una buena casilla', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', accept: ['f1c4', 'f1b5'], explain: 'Ac4 (Italiana) o Ab5 (Española).' },
        { t: 'move', q: 'Ya has desarrollado. ¡Pon a salvo al rey!', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', accept: ['e1g1'], explain: 'El enroque corto protege al rey y activa la torre.' },
        { t: 'quiz', q: '¿Es buena idea sacar la dama muy pronto?', options: ['Sí, es la pieza más fuerte', 'No, la atacarán y perderás tiempo'], answer: 1, explain: 'El rival desarrolla piezas atacando a tu dama.' }
      ] },
      { id: 'u7l2', title: 'El mate del pastor', items: [
        { t: 'learn', title: 'Una trampa clásica', text: 'Las blancas atacan f7 con la dama y el alfil. Si las negras no se dan cuenta, es mate en solo cuatro jugadas.', fen: START, demo: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'] },
        { t: 'move', q: 'Las blancas amenazan mate en f7. ¡Defiéndete!', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', side: 'b', accept: ['d8e7', 'd8f6', 'g7g6'], explain: '...De7 o ...Df6 defienden f7; ...g6 corta el camino de la dama.' },
        { t: 'quiz', q: '¿Cuál es el punto débil de las negras al principio de la partida?', fen: START, side: 'b', options: ['f7', 'e5', 'd7', 'h7'], answer: 0, explain: 'f7 solo está defendido por el rey.' },
        { t: 'move', q: 'Las negras se han descuidado. Da mate.', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', goal: 'mate', explain: 'Dxf7#.' }
      ] },
      { id: 'u7l3', title: 'Aperturas famosas', items: [
        { t: 'learn', title: 'La Italiana', text: '1.e4 e5 2.Cf3 Cc6 3.Ac4: el alfil apunta a f7. Una de las más antiguas.', fen: START, demo: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'] },
        { t: 'learn', title: 'La Española', text: '1.e4 e5 2.Cf3 Cc6 3.Ab5: el alfil presiona al caballo que defiende e5.', fen: START, demo: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'] },
        { t: 'learn', title: 'La Siciliana', text: '1.e4 c5: las negras luchan por el centro desde un lado. La defensa favorita de los agresivos.', fen: START, demo: ['e2e4', 'c7c5'] },
        { t: 'learn', title: 'El Gambito de dama', text: '1.d4 d5 2.c4: las blancas ofrecen un peón para dominar el centro.', fen: START, demo: ['d2d4', 'd7d5', 'c2c4'] },
        { t: 'quiz', q: '1.e4 c5 es la defensa…', options: ['Siciliana', 'Francesa', 'Italiana', 'Española'], answer: 0, explain: 'La Siciliana.' },
        { t: 'move', q: 'Juega la Italiana', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', accept: ['f1c4'], explain: '3.Ac4.' },
        { t: 'move', q: 'Juega el Gambito de dama', fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2', accept: ['c2c4'], explain: '2.c4.' },
        { t: 'quiz', q: 'Tras 1.e4 e5 2.Cf3 Cc6 3.Ab5, ¿qué apertura es?', options: ['Italiana', 'Española', 'Escocesa'], answer: 1, explain: 'La Española o Ruy López.' }
      ] }
    ]
  },
  {
    id: 'u8', level: 'Intermedio', title: 'Finales', color: '#2b70c9', edge: '#1f5aa6', icon: 'flag',
    desc: 'Dar mate con poco material y coronar peones.',
    guide: [
      { h: 'Mate con dama', p: 'Encierra al rey rival en una caja cada vez más pequeña, acerca tu rey y da mate en el borde. ¡Ojo con el ahogado!' },
      { h: 'Mate con torre', p: 'La torre corta al rey una fila o columna; tu rey se pone enfrente y la torre da jaque en el borde.' },
      { h: 'Regla del cuadrado', p: 'Traza un cuadrado desde el peón hasta su casilla de coronación. Si el rey rival puede entrar, lo alcanza.' }
    ],
    lessons: [
      { id: 'u8l1', title: 'Mate con dama y rey', items: [
        { t: 'learn', title: 'La caja', text: 'Usa la dama para encerrar al rey en una caja que se va haciendo pequeña. Cuando esté en el borde, acerca tu rey y da mate.', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1' },
        { t: 'learn', title: 'Cuidado al final', text: 'Si el rey rival no está en jaque y no puede moverse, es ahogado. Deja siempre una casilla libre hasta el golpe final.', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' },
        { t: 'play', q: 'Da jaque mate con dama y rey', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', max: 25, explain: 'Primero encierra, luego acerca el rey.' }
      ] },
      { id: 'u8l2', title: 'Mate con torre y rey', items: [
        { t: 'learn', title: 'La técnica', text: 'La torre corta al rey rival. Tu rey se coloca enfrente (oposición) y entonces la torre da jaque y lo empuja al borde, hasta el mate.', fen: '3k4/8/3K4/8/8/8/8/7R w - - 0 1', demo: ['h1h8'] },
        { t: 'move', q: 'Da jaque mate en una jugada', fen: '3k4/8/3K4/8/8/8/8/7R w - - 0 1', goal: 'mate', explain: 'Th8#: el rey blanco tapa las casillas de la fila 7.' },
        { t: 'play', q: 'Da jaque mate con torre y rey', fen: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1', goal: 'mate', max: 40, explain: 'Corta, acerca el rey, empuja al borde.' }
      ] },
      { id: 'u8l3', title: 'Los peones', items: [
        { t: 'learn', title: 'Regla del cuadrado', text: 'Traza un cuadrado desde el peón hasta su casilla de coronación. Si el rey rival puede entrar en él, alcanza al peón.', fen: '8/8/8/1P3k2/8/8/8/7K b - - 0 1', marks: sqBox('b5', 'e8') },
        { t: 'quiz', q: 'Le toca a las negras. ¿Alcanza el rey negro al peón?', fen: '8/8/8/1P3k2/8/8/8/7K b - - 0 1', options: ['Sí', 'No'], answer: 0, explain: 'El rey entra en el cuadrado con ...Re6.', why: { moves: ['f5e6', 'b5b6', 'e6d7', 'b6b7', 'd7c7'], text: 'El rey entra en el cuadrado y llega justo a tiempo de parar al peón.' } },
        { t: 'quiz', q: 'Le toca a las negras. ¿Alcanza ahora el rey al peón?', fen: '8/8/8/1P4k1/8/8/8/7K b - - 0 1', options: ['Sí', 'No'], answer: 1, explain: 'Está demasiado lejos: el peón corona.', why: { moves: ['g5f6', 'b5b6', 'f6e7', 'b6b7', 'e7d7', 'b7b8q'], text: 'El rey corre, pero se queda a una casilla: el peón corona.' } },
        { t: 'learn', title: 'La oposición', text: 'Los reyes están en oposición cuando quedan frente a frente con una casilla en medio. Quien NO tiene que mover suele ganar la lucha.', fen: '8/8/4k3/8/4K3/8/8/8 w - - 0 1', marks: { e5: 'bad' } },
        { t: 'play', q: 'Corona el peón (las negras se defienden)', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'promote', max: 12, explain: 'Con el rey delante del peón en la sexta fila, siempre se gana.' }
      ] }
    ]
  }  ,
  {
    id: 'u9', title: 'Patrones de mate', color: '#e05252', edge: '#b83c3c', icon: 'crown', level: 'Intermedio',
    desc: 'Pasillo, escalera, beso de la dama, coz, Anastasia, árabe y Boden.',
    guide: [
      { h: 'Mate del pasillo', p: 'El rey enrocado queda encerrado por sus propios peones y una torre o dama da mate en la última fila.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', arrows: [['d1', 'd8', 'r']] },
      { h: 'Beso de la dama', p: 'La dama da mate pegada al rey, protegida por otra pieza.' },
      { h: 'Mate de la coz', p: 'Un caballo da mate a un rey rodeado por sus propias piezas.' },
      { h: 'Anastasia, árabe y Boden', p: 'Caballo y torre, o dos alfiles cruzados: patrones que conviene reconocer a primera vista.' }
    ],
    lessons: [
      { id: 'u9l1', title: 'El mate del pasillo', items: [
        { t: 'learn', title: 'Mate del pasillo', text: 'El rey negro está encerrado detrás de sus peones. Una torre en la última fila es mate: no tiene casillas de escape.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', demo: ['d1d8'] },
        { t: 'move', q: 'Da jaque mate en una jugada', fen: '6k1/5ppp/8/8/8/8/r4PPP/4R1K1 w - - 0 1', goal: 'mate', explain: 'Te8#: la torre negra no llega a tapar.' },
        { t: 'move', q: 'Da jaque mate capturando', fen: '3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1', goal: 'mate', explain: 'Txd8#: la torre de d1 elimina al único defensor de la fila.' },
        { t: 'move', q: 'Da jaque mate con la dama', fen: '6k1/5ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 1', goal: 'mate', explain: 'Db8#: la dama también sabe dar el mate del pasillo.' },
        { t: 'quiz', q: '¿Cuál es la mejor forma de prevenir el mate del pasillo?', options: ['Abrir una casilla de escape con un peón (h3 o g3)', 'Mover el rey al centro', 'Cambiar todas las piezas'], answer: 0, keepOrder: true, explain: 'Una «luft» (h3, g3, h6…) da aire al rey.' },
        { t: 'move', q: 'Las blancas amenazan Td8#. Dale aire a tu rey.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1', accept: ['h7h6', 'g7g6', 'h7h5', 'g7g5', 'f7f6', 'f7f5', 'g8f8'], explain: 'Cualquier peón que abra una casilla (h6, g6, f6) salva al rey.' }
      ] },
      { id: 'u9l2', title: 'Escalera y beso de la dama', items: [
        { t: 'learn', title: 'Mate de la escalera', text: 'Una torre corta la séptima fila y la otra da jaque en la octava. Con dos torres (o dama y torre) se empuja al rey hasta el borde.', fen: '6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', demo: ['b1b8'] },
        { t: 'move', q: 'Da jaque mate con las torres', fen: '6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', goal: 'mate', explain: 'Tb8#: la torre de a7 corta la huida.' },
        { t: 'learn', title: 'El beso de la dama', text: 'La dama se pega al rey y da mate, protegida por otra pieza. Aquí el caballo de g5 defiende h7.', fen: 'r4rk1/5ppp/8/6N1/8/7Q/5PPP/6K1 w - - 0 1', arrows: [['h3', 'h7', 'g'], ['g5', 'h7', 'b']] },
        { t: 'move', q: 'Da jaque mate con el beso de la dama', fen: 'r4rk1/5ppp/8/6N1/8/7Q/5PPP/6K1 w - - 0 1', goal: 'mate', explain: 'Dxh7#: el caballo protege a la dama.' },
        { t: 'move', q: 'Da jaque mate en una jugada', fen: 'k7/2K5/8/8/8/8/8/1Q6 w - - 0 1', goal: 'mate', explain: 'Db7# o Da2#: el rey blanco ayuda a la dama.' },
        { t: 'play', q: 'Da jaque mate con dos torres', fen: '8/8/4k3/8/8/8/8/R3K2R w - - 0 1', goal: 'mate', max: 16, explain: 'Las torres se turnan: una corta y la otra da jaque, fila a fila.' }
      ] },
      { id: 'u9l3', title: 'Mates con caballo', items: [
        { t: 'learn', title: 'Mate de la coz', text: 'El rey está ahogado por sus propias piezas y el caballo, que salta, da el jaque final.', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', demo: ['g5f7'] },
        { t: 'move', q: 'Da jaque mate con el caballo', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', goal: 'mate', explain: 'Cf7#.' },
        { t: 'move', q: 'Mate en 2: sacrifica la dama', fen: '3r3k/6pp/7N/8/2Q5/8/6PP/6K1 w - - 0 1', line: ['c4g8', 'd8g8', 'h6f7'], goal: 'mate', explain: 'Dg8+! Txg8 y Cf7#: la coz de Philidor.' },
        { t: 'learn', title: 'Mate de Anastasia', text: 'El caballo de e7 controla g8 y g6; la torre da mate por la columna h.', fen: '5r2/4Nppk/8/8/8/3R4/8/K7 w - - 0 1', arrows: [['e7', 'g8', 'b'], ['e7', 'g6', 'b'], ['d3', 'h3', 'g']] },
        { t: 'move', q: 'Da el mate de Anastasia', fen: '5r2/4Nppk/8/8/8/3R4/8/K7 w - - 0 1', goal: 'mate', explain: 'Th3#.' },
        { t: 'move', q: 'Da el mate árabe: torre y caballo', fen: '7k/1R6/5N2/8/8/8/8/6K1 w - - 0 1', goal: 'mate', explain: 'Th7#: el caballo protege la torre y vigila g8.' }
      ] },
      { id: 'u9l4', title: 'Mates con alfiles', items: [
        { t: 'learn', title: 'Mate de Boden', text: 'Dos alfiles en diagonales cruzadas dan mate al rey enrocado en largo.', fen: '2kr4/p2n4/8/8/5B2/8/4B3/6K1 w - - 0 1', demo: ['e2a6'] },
        { t: 'move', q: 'Da el mate de Boden', fen: '2kr4/p2n4/8/8/5B2/8/4B3/6K1 w - - 0 1', goal: 'mate', explain: 'Aa6#: el otro alfil vigila b8 y c7.' },
        { t: 'move', q: 'El mate más rápido del ajedrez. Juegan las negras.', fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', goal: 'mate', explain: '...Dh4#: el mate del loco, en dos jugadas.' },
        { t: 'move', q: 'Mate de Legal: termina en dos jugadas', fen: 'rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6', line: ['c4f7', 'e8e7', 'c3d5'], goal: 'mate', explain: 'Axf7+ Re7 y Cd5#.' },
        { gen: 'puzzle', theme: 'mateIn1', max: 1200 }, { gen: 'puzzle', theme: 'mateIn1', max: 1200 }
      ] },
      { id: 'u9l5', title: 'Repaso de patrones', review: true, items: [
        { gen: 'puzzle', theme: 'mateIn1', max: 1300 }, { gen: 'puzzle', theme: 'mateIn1', max: 1300 }, { gen: 'puzzle', theme: 'mateIn2', max: 1500 },
        { gen: 'puzzle', theme: 'mateIn2', max: 1600 }, { gen: 'puzzle', theme: 'mateIn2', max: 1700 }, { gen: 'puzzle', theme: 'mateIn1', max: 1400 }
      ] }
    ]
  },
  {
    id: 'ua', title: 'Tácticas avanzadas', color: '#2fb5a3', edge: '#228f80', icon: 'bolt', level: 'Intermedio',
    desc: 'Enfilada, descubierta, jaque doble, eliminar al defensor y piezas atrapadas.',
    guide: [
      { h: 'Enfilada', p: 'Como una clavada al revés: atacas una pieza valiosa que, al apartarse, deja otra detrás.' },
      { h: 'Ataque a la descubierta', p: 'Mueves una pieza y descubres el ataque de otra que estaba detrás.' },
      { h: 'Jaque doble', p: 'Dos piezas dan jaque a la vez. Solo se puede responder moviendo el rey.' },
      { h: 'Eliminar al defensor', p: 'Si una pieza defiende algo importante, captúrala o desvíala primero.' }
    ],
    lessons: [
      { id: 'ual1', title: 'La enfilada', items: [
        { t: 'learn', title: 'Enfilada', text: 'El alfil da jaque y, cuando el rey se aparta, captura la torre que estaba detrás en la misma diagonal.', fen: '8/7B/4k3/8/8/8/r7/6K1 w - - 0 1', demo: ['h7g8', 'e6e5', 'g8a2'] },
        { t: 'move', q: 'Gana la torre con una enfilada', fen: '8/7B/4k3/8/8/8/r7/6K1 w - - 0 1', line: ['h7g8', 'e6e5', 'g8a2'], explain: 'Ag8+ y, cuando el rey se mueve, Axa2.' },
        { t: 'move', q: 'Gana la dama con una enfilada de torre', fen: '8/8/8/q2k4/8/8/6K1/7R w - - 0 1', line: ['h1h5', 'd5c4', 'h5a5'], explain: 'Th5+ y después Txa5.' },
        { t: 'quiz', q: '¿En qué se diferencian la clavada y la enfilada?', options: ['En la clavada la pieza valiosa está detrás; en la enfilada, delante', 'Son lo mismo', 'La enfilada solo la hace el caballo'], answer: 0, keepOrder: true, explain: 'En la enfilada la pieza de delante es la más valiosa y tiene que apartarse.' }
      ] },
      { id: 'ual2', title: 'Descubierta y jaque doble', items: [
        { t: 'learn', title: 'Ataque a la descubierta', text: 'El caballo tapa la diagonal del alfil. Si se mueve, el alfil da jaque… y el caballo puede capturar lo que quiera.', fen: '7k/3q3p/8/4N3/8/8/1B6/6K1 w - - 0 1', arrows: [['b2', 'h8', 'r']] },
        { t: 'move', q: 'Gana la dama con un jaque a la descubierta', fen: '7k/3q3p/8/4N3/8/8/1B6/6K1 w - - 0 1', accept: ['e5d7'], explain: 'Cxd7+: el alfil da jaque y el caballo se lleva la dama.' },
        { t: 'move', q: 'Mueve el alfil, descubre el jaque y gana la dama', fen: 'q3k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1', accept: ['e4a8'], explain: 'Axa8+: la torre de e1 da jaque.' },
        { t: 'learn', title: 'Jaque doble', text: 'El caballo da jaque y además descubre el jaque de la torre. Contra un jaque doble solo vale mover el rey.', fen: '4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', demo: ['e4d6'] },
        { t: 'quiz', q: '¿Cómo se sale de un jaque doble?', options: ['Moviendo el rey', 'Tapando uno de los jaques', 'Capturando una de las piezas'], answer: 0, keepOrder: true, explain: 'Al haber dos atacantes, tapar o capturar uno no basta.' },
        { gen: 'puzzle', theme: 'check', max: 1400 }, { gen: 'puzzle', theme: 'fork', max: 1600 }
      ] },
      { id: 'ual3', title: 'Eliminar al defensor', items: [
        { t: 'learn', title: 'Elimina al defensor', text: 'La torre de c5 solo está defendida por el caballo de d7. Si capturas al caballo, la torre se queda sin defensa.', fen: '6k1/3n1ppp/8/1Br5/8/8/3K1PPP/2R5 w - - 0 1', arrows: [['d7', 'c5', 'r'], ['b5', 'd7', 'g']] },
        { t: 'move', q: 'Elimina al defensor y gana material', fen: '6k1/3n1ppp/8/1Br5/8/8/3K1PPP/2R5 w - - 0 1', accept: ['b5d7'], explain: 'Axd7: la torre de c5 queda colgada.' },
        { gen: 'puzzle', theme: 'hanging', max: 1400 }, { gen: 'puzzle', theme: 'advantage', max: 1500 }, { gen: 'puzzle', theme: 'hanging', max: 1500 }
      ] },
      { id: 'ual4', title: 'Piezas atrapadas', items: [
        { t: 'learn', title: 'Una pieza sin casillas', text: 'Una pieza que no tiene adónde ir puede perderse aunque nadie la esté atacando todavía. El alfil de b3 está a punto de quedar encerrado.', fen: 'r1bqkbnr/2p2ppp/p2p4/1p6/3QP3/1B6/PPP2PPP/RNB1K2R b KQkq - 0 8', marks: { b3: 'bad' } },
        { t: 'move', q: 'Encierra al alfil de b3: el arca de Noé', fen: 'r1bqkbnr/2p2ppp/p2p4/1p6/3QP3/1B6/PPP2PPP/RNB1K2R b KQkq - 0 8', line: ['c7c5', 'd4d5', 'c8e6', 'd5c6', 'e6d7', 'c6d5', 'c5c4'], explain: '...c5, ...Ae6 y ...c4: el alfil no tiene escapatoria.' },
        { t: 'move', q: 'La dama blanca no tiene casillas seguras. ¡Atrápala!', fen: 'r1b1kb1r/ppqp1ppp/2n1p3/8/2B1P1n1/2N2N1P/PP2QPP1/R1B2RK1 b kq - 0 9', accept: ['c6d4'], explain: '...Cd4! ataca la dama y amenaza ...Dh2#.' },
        { gen: 'puzzle', theme: 'advantage', max: 1600 }
      ] },
      { id: 'ual5', title: 'Repaso de tácticas avanzadas', review: true, items: [
        { gen: 'puzzle', theme: 'fork', max: 1700 }, { gen: 'puzzle', theme: 'advantage', max: 1700 }, { gen: 'puzzle', theme: 'check', max: 1600 },
        { gen: 'puzzle', theme: 'hanging', max: 1600 }, { gen: 'puzzle', theme: 'mateIn2', max: 1700 }, { gen: 'puzzle', theme: 'fork', max: 1800 }
      ] }
    ]
  },
  {
    id: 'ub', title: 'Estrategia', color: '#8f6fd8', edge: '#7157b3', icon: 'chart', level: 'Intermedio',
    desc: 'Estructura de peones, columnas abiertas, puestos avanzados y planes.',
    guide: [
      { h: 'Peones', p: 'Doblados, aislados y retrasados son debilidades. Un peón pasado es una fuerza.' },
      { h: 'Columnas abiertas', p: 'Una columna sin peones es una autopista para las torres.' },
      { h: 'Puestos avanzados', p: 'Una casilla que ningún peón rival puede atacar es ideal para un caballo.' },
      { h: 'Plan', p: 'Busca las debilidades del rival, mejora tu peor pieza y no te precipites.' }
    ],
    lessons: [
      { id: 'ubl1', title: 'Estructura de peones', items: [
        { t: 'learn', title: 'Peones doblados', text: 'Dos peones del mismo color en la misma columna. Se estorban y no se pueden defender entre sí.', fen: '4k3/pp3ppp/8/8/8/2P5/P1P2PPP/4K3 w - - 0 1', marks: { c2: 'bad', c3: 'bad' } },
        { t: 'learn', title: 'Peón aislado', text: 'Un peón sin peones propios en las columnas de al lado. Nadie puede defenderlo con un peón.', fen: '4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - - 0 1', marks: { d4: 'bad' } },
        { t: 'learn', title: 'Peón pasado', text: 'Un peón que ningún peón rival puede parar: ni delante ni en las columnas vecinas. En el final vale oro.', fen: '4k3/5ppp/8/1P6/8/8/5PPP/4K3 w - - 0 1', marks: { b5: 'ok' }, arrows: [['b5', 'b8', 'g']] },
        { t: 'tap', q: 'Toca el peón aislado de las blancas', fen: '4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - - 0 1', targets: ['d4'], explain: 'd4 no tiene peones blancos en las columnas c ni e.' },
        { t: 'tap', q: 'Toca el peón pasado de las blancas', fen: '4k3/5ppp/8/1P6/8/8/5PPP/4K3 w - - 0 1', targets: ['b5'], explain: 'Ningún peón negro puede parar al peón de b5.' },
        { t: 'tap', q: 'Selecciona los peones doblados', fen: '4k3/pp3ppp/8/8/8/2P1P3/P1P2P1P/4K3 w - - 0 1', targets: ['c2', 'c3'], multi: true, explain: 'c2 y c3 están en la misma columna.' },
        { t: 'quiz', q: '¿Cuántas islas de peones tienen las blancas?', fen: '4k3/8/8/8/8/8/PP1P1PPP/4K3 w - - 0 1', options: ['2', '3', '4'], answer: 1, keepOrder: true, explain: 'a-b, d y f-g-h: tres grupos. Cuantas menos islas, mejor.' },
        { t: 'quiz', q: 'En un final, ¿qué peón suele ser más valioso?', options: ['Un peón pasado', 'Un peón doblado', 'Un peón aislado'], answer: 0, explain: 'El peón pasado amenaza con coronar.' }
      ] },
      { id: 'ubl2', title: 'Torres y columnas abiertas', items: [
        { t: 'learn', title: 'Columna abierta', text: 'Las columnas c, d y e no tienen peones: son columnas abiertas. Una torre ahí controla todo el tablero de arriba abajo.', fen: 'r4rk1/pp3ppp/2n5/8/8/2N5/PP3PPP/R4RK1 w - - 0 1', marks: { d1: 'hint', d2: 'hint', d3: 'hint', d4: 'hint', d5: 'hint', d6: 'hint', d7: 'hint', d8: 'hint' } },
        { t: 'move', q: 'Coloca una torre en una columna abierta', fen: 'r4rk1/pp3ppp/2n5/8/8/2N5/PP3PPP/R4RK1 w - - 0 1', accept: ['a1d1', 'a1e1', 'f1d1', 'f1e1', 'a1c1', 'f1c1'], explain: 'Td1 o Te1: la torre se activa.' },
        { t: 'learn', title: 'La séptima fila', text: 'Una torre en la séptima fila ataca los peones que aún no se han movido y encierra al rey. ¡Dos torres ahí son devastadoras!', fen: '6k1/pR3ppp/8/8/8/8/5PPP/6K1 w - - 0 1', arrows: [['b7', 'f7', 'r']] },
        { t: 'move', q: 'Lleva la torre a la séptima fila', fen: '6k1/p4pp1/7p/8/8/8/5PPP/1R4K1 w - - 0 1', accept: ['b1b7'], explain: 'Tb7: ataca a7 y f7.' },
        { t: 'quiz', q: '¿Dónde suelen estar mejor las torres?', options: ['En columnas abiertas y en la séptima fila', 'Detrás de sus propios peones bloqueados', 'En las esquinas'], answer: 0, explain: 'Las torres necesitan líneas abiertas.' }
      ] },
      { id: 'ubl3', title: 'Caballos y alfiles', items: [
        { t: 'learn', title: 'Puesto avanzado', text: 'd5 es un puesto avanzado: ningún peón negro puede atacarlo. Un caballo ahí es una pieza monstruosa.', fen: '6k1/1p3ppp/p2p4/2p1p3/4P3/2N5/PP3PPP/6K1 w - - 0 1', marks: { d5: 'ok' } },
        { t: 'move', q: 'Lleva el caballo a su puesto avanzado', fen: '6k1/1p3ppp/p2p4/2p1p3/4P3/2N5/PP3PPP/6K1 w - - 0 1', accept: ['c3d5'], explain: 'Cd5: nadie puede echarlo con un peón.' },
        { t: 'quiz', q: '«Caballo en el borde…»', options: ['…rinde la mitad', '…gana la partida', '…es el mejor'], answer: 0, keepOrder: true, explain: 'En el borde, el caballo controla muchas menos casillas.' },
        { t: 'learn', title: 'Alfil bueno y alfil malo', text: 'El alfil negro de e7 está tapado por sus propios peones en casillas oscuras: es un alfil malo. El alfil blanco de d3 tiene diagonales libres.', fen: '4k3/pp2bp2/4p1p1/3pP2p/3P3P/3B4/PP3PP1/6K1 w - - 0 1', marks: { e7: 'bad', d3: 'ok' } },
        { t: 'quiz', q: 'Si tus peones están en casillas oscuras, ¿qué alfil suele ser el malo?', options: ['El de casillas oscuras', 'El de casillas claras'], answer: 0, keepOrder: true, explain: 'Tus propios peones le tapan las diagonales.' },
        { t: 'quiz', q: '¿Qué suele valer más en una posición abierta?', options: ['La pareja de alfiles', 'Dos caballos'], answer: 0, keepOrder: true, explain: 'Los alfiles brillan con líneas abiertas.' }
      ] },
      { id: 'ubl4', title: 'El rey y los planes', items: [
        { t: 'learn', title: 'Seguridad del rey', text: 'Un rey enrocado con sus peones intactos está seguro. Si avanzas esos peones sin motivo, abres casillas al ataque rival.', fen: 'r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1' },
        { t: 'quiz', q: '¿Qué rey está más seguro?', fen: 'r4rk1/ppp3p1/7p/5p2/8/8/PPP2PPP/R4RK1 w - - 0 1', options: ['El blanco', 'El negro'], answer: 0, keepOrder: true, explain: 'Los peones del rey negro han avanzado y dejan huecos.' },
        { t: 'learn', title: 'Cómo hacer un plan', text: '1) ¿Qué quiere mi rival? 2) ¿Cuál es mi peor pieza? Mejórala. 3) ¿Dónde están sus debilidades? Atácalas con más piezas de las que pueden defender.', fen: START },
        { t: 'quiz', q: 'No hay tácticas a la vista. ¿Qué haces?', options: ['Mejorar mi peor pieza', 'Mover un peón al azar', 'Ofrecer tablas'], answer: 0, explain: 'Activar tus piezas es casi siempre buena idea.' },
        { t: 'quiz', q: '¿Cuándo conviene cambiar piezas?', options: ['Cuando voy ganando material', 'Cuando voy perdiendo material', 'Nunca'], answer: 0, explain: 'Con ventaja, cambiar piezas simplifica el camino hacia la victoria.' }
      ] }
    ]
  },
  {
    id: 'uc', title: 'Finales esenciales', color: '#3b8fd9', edge: '#2c6fab', icon: 'flag', level: 'Intermedio',
    desc: 'Oposición, peones pasados, Lucena y Philidor.',
    guide: [
      { h: 'Oposición', p: 'Reyes frente a frente con una casilla en medio: el que no tiene que mover gana la lucha.' },
      { h: 'Rey activo', p: 'En el final el rey es una pieza de ataque: llévalo al centro.' },
      { h: 'Lucena', p: 'Con torre y peón en séptima, «construye el puente» con tu torre en la cuarta fila.' },
      { h: 'Philidor', p: 'Para defender torre y peón contra torre, mantén tu torre en tu tercera fila hasta que el peón avance.' }
    ],
    lessons: [
      { id: 'ucl1', title: 'La oposición', items: [
        { t: 'learn', title: 'Oposición', text: 'Los reyes están frente a frente con una casilla en medio. El que tiene que mover debe ceder el paso.', fen: '8/8/4k3/8/4K3/8/8/8 b - - 0 1', marks: { e5: 'bad' } },
        { t: 'move', q: 'Toma la oposición', fen: '8/8/4k3/8/3K4/8/8/8 w - - 0 1', accept: ['d4e4'], explain: 'Re4: ahora son las negras las que tienen que ceder.' },
        { t: 'play', q: 'Corona el peón: usa la oposición', fen: '8/4k3/8/3K4/4P3/8/8/8 w - - 0 1', goal: 'promote', max: 20, explain: 'Re5 primero: con el rey delante del peón y la oposición, se gana.' },
        { t: 'quiz', q: 'Rey y peón de torre contra rey en la esquina. ¿Resultado?', fen: '7k/8/8/8/7P/8/8/6K1 w - - 0 1', options: ['Tablas', 'Ganan las blancas'], answer: 0, keepOrder: true, explain: 'Si el rey defensor llega a la esquina, no hay forma de ganar.' }
      ] },
      { id: 'ucl2', title: 'Peones pasados', items: [
        { t: 'learn', title: 'Empuja el peón pasado', text: 'Un peón pasado que el rey rival no alcanza corona solo. Usa la regla del cuadrado.', fen: '6k1/8/8/1P6/8/8/5K2/8 w - - 0 1', marks: sqBox('b5', 'e8') },
        { t: 'move', q: 'El rey negro está fuera del cuadrado. ¡Corre!', fen: '6k1/8/8/1P6/8/8/5K2/8 w - - 0 1', accept: ['b5b6'], explain: 'b6 y el peón corona.' },
        { t: 'play', q: 'Corona el peón', fen: '8/8/1P6/8/8/5k2/8/6K1 w - - 0 1', goal: 'promote', max: 6, explain: 'Avanza el peón sin perder tiempo.' },
        { t: 'quiz', q: 'En el final, ¿dónde debe estar tu rey?', options: ['En el centro, activo', 'Escondido en la esquina'], answer: 0, keepOrder: true, explain: 'Sin damas, el rey es una pieza más.' }
      ] },
      { id: 'ucl3', title: 'Finales de torre', items: [
        { t: 'learn', title: 'Posición de Lucena', text: 'El peón está en séptima y el rey delante. Las blancas «construyen el puente»: la torre va a la cuarta fila para tapar los jaques.', fen: '1K6/1P1k4/8/8/8/8/r7/5R2 w - - 0 1', demo: ['f1d1', 'd7e7', 'd1d4', 'a2a1', 'b8c7', 'a1c1', 'c7b6', 'c1b1', 'b6c6', 'b1c1', 'c6b5', 'c1b1', 'd4b4'] },
        { t: 'move', q: 'Primer paso de Lucena: aparta al rey negro con un jaque', fen: '1K6/1P1k4/8/8/8/8/r7/5R2 w - - 0 1', accept: ['f1d1'], explain: 'Td1+ empuja al rey negro lejos de la columna del peón.' },
        { t: 'learn', title: 'Posición de Philidor', text: 'El defensor mantiene la torre en su tercera fila (aquí la sexta) para que el rey blanco no avance. Cuando el peón avance, la torre se va atrás y da jaques.', fen: '4k3/8/r7/4PK2/8/8/8/1R6 b - - 0 1', arrows: [['a6', 'h6', 'b']] },
        { t: 'quiz', q: 'En la defensa Philidor, ¿dónde va la torre del defensor?', options: ['En su tercera fila', 'Pegada a su rey', 'En la primera fila desde el principio'], answer: 0, keepOrder: true, explain: 'Así corta al rey atacante. Cuando el peón avanza, la torre baja y da jaques por detrás.' }
      ] },
      { id: 'ucl4', title: 'Practica los mates básicos', review: true, items: [
        { gen: 'kqk' }, { gen: 'krk' }, { t: 'play', q: 'Da jaque mate con dos torres', fen: '8/8/8/3k4/8/8/8/R3K2R w - - 0 1', goal: 'mate', max: 16, explain: 'Escalera: una corta, la otra da jaque.' }
      ] }
    ]
  },
  {
    id: 'ud', title: 'Cálculo y combinaciones', color: '#d98b2b', edge: '#b06e1d', icon: 'target', level: 'Avanzado',
    desc: 'Mates en 2 y en 3, ataques dobles y combinaciones para ganar material.',
    guide: [
      { h: 'Jaques, capturas y amenazas', p: 'Revisa siempre las jugadas forzadas primero: jaques, luego capturas, luego amenazas.' },
      { h: 'Calcula hasta el final', p: 'No te quedes en la primera jugada: mira la mejor respuesta del rival.' }
    ],
    lessons: [
      { id: 'udl1', title: 'Mates en 2', items: [
        { t: 'learn', title: 'Jugadas forzadas', text: 'En un mate en 2, busca primero jaques. Una jugada que deja al rival con una sola respuesta es fácil de calcular.', fen: '3r3k/6pp/7N/8/2Q5/8/6PP/6K1 w - - 0 1' },
        { gen: 'puzzle', theme: 'mateIn2', max: 1500 }, { gen: 'puzzle', theme: 'mateIn2', max: 1600 }, { gen: 'puzzle', theme: 'mateIn2', max: 1700 }, { gen: 'puzzle', theme: 'mateIn2', max: 1800 }, { gen: 'puzzle', theme: 'mateIn2', max: 1900 }
      ] },
      { id: 'udl2', title: 'Mates en 3', items: [
        { gen: 'puzzle', theme: 'mateIn3', max: 1600 }, { gen: 'puzzle', theme: 'mateIn3', max: 1700 }, { gen: 'puzzle', theme: 'mateIn3', max: 1800 }, { gen: 'puzzle', theme: 'mateIn3', max: 1900 }
      ] },
      { id: 'udl3', title: 'Ataques dobles', items: [
        { gen: 'puzzle', theme: 'fork', max: 1500 }, { gen: 'puzzle', theme: 'fork', max: 1600 }, { gen: 'puzzle', theme: 'fork', max: 1700 }, { gen: 'puzzle', theme: 'fork', max: 1800 }, { gen: 'puzzle', theme: 'fork', max: 1900 }
      ] },
      { id: 'udl4', title: 'Gana material', items: [
        { gen: 'puzzle', theme: 'advantage', max: 1500 }, { gen: 'puzzle', theme: 'advantage', max: 1600 }, { gen: 'puzzle', theme: 'advantage', max: 1700 }, { gen: 'puzzle', theme: 'hanging', max: 1600 }, { gen: 'puzzle', theme: 'advantage', max: 1800 }
      ] },
      { id: 'udl5', title: 'Examen final', review: true, items: [
        { gen: 'puzzle', theme: 'any', max: 1700 }, { gen: 'puzzle', theme: 'any', max: 1800 }, { gen: 'puzzle', theme: 'mateIn3', max: 1900 }, { gen: 'puzzle', theme: 'fork', max: 1900 },
        { gen: 'puzzle', theme: 'any', max: 1900 }, { gen: 'puzzle', theme: 'advantage', max: 2000 }, { gen: 'puzzle', theme: 'mateIn2', max: 2000 }, { gen: 'puzzle', theme: 'any', max: 2000 }
      ] }
    ]
  }

];
function line(x, kind, cls) {
  const sqs = kind === 'file' ? Array.from({ length: 8 }, (_, i) => x + (i + 1)) : Array.from({ length: 8 }, (_, i) => 'abcdefgh'[i] + x);
  if (!cls) return sqs;
  const m = {}; sqs.forEach(s => (m[s] = cls)); return m;
}
function sqBox(a, b) { const [f1, r1] = sqFR(a), [f2, r2] = sqFR(b), m = {}; for (let f = Math.min(f1, f2); f <= Math.max(f1, f2); f++) for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) m[sqName(f, r)] = 'hint'; return m; }

// ---------------- generators ----------------
const pick = (arr, rnd = Math.random) => arr[(rnd() * arr.length) | 0];
const NAMES = { R: 'la torre', B: 'el alfil', Q: 'la dama', K: 'el rey', N: 'el caballo', P: 'el peón' };
export function generate(spec, ctx) {
  const g = spec.gen;
  if (g === 'coord') { const s = pick(ALL_SQUARES); return { t: 'tap', q: `Toca la casilla ${s}`, fen: EMPTY, targets: [s], explain: `Columna ${s[0]}, fila ${s[1]}.` }; }
  if (g === 'name') {
    const s = pick(ALL_SQUARES), [f, r] = sqFR(s);
    const opts = new Set([s]);
    const cand = [sqName((f + 1) % 8, r), sqName(f, (r + 1) % 8), sqName((f + 7) % 8, r), sqName(f, (r + 7) % 8), sqName(r, f), sqName((f + 2) % 8, (r + 3) % 8)].filter(x => x !== s);
    while (opts.size < 4) opts.add(pick(cand));
    const options = [...opts].sort(() => Math.random() - 0.5);
    return { t: 'quiz', q: '¿Cómo se llama la casilla marcada?', fen: EMPTY, marks: { [s]: 'pick' }, options, answer: options.indexOf(s), explain: `Es ${s}: columna ${s[0]}, fila ${s[1]}.` };
  }
  if (g === 'reach') return genReach(spec.piece);
  if (g === 'stars') return genStars(spec.piece, spec.n);
  if (g === 'puzzle') return ctx && ctx.puzzle ? ctx.puzzle(spec) : null;
  if (g === 'promote') return genPromote();
  if (g === 'kqk' || g === 'krk') return genEndgame(g);
  return null;
}
function genReach(t) {
  for (let k = 0; k < 50; k++) {
    const s = pick(ALL_SQUARES.filter(x => { const [f, r] = sqFR(x); return f > 0 && f < 7 && r > 0 && r < 7; }));
    const map = { [s]: 'w' + t };
    // one own blocker and one rival piece to capture, on the piece's lines
    const tg0 = pieceTargets({ [s]: 'w' + t }, s);
    const pool = tg0.filter(x => x !== s);
    if (t !== 'K' && t !== 'N' && pool.length > 4 && Math.random() < 0.85) {
      map[pick(pool)] = 'wP';
      const p2 = pieceTargets(map, s).filter(x => !map[x]);
      if (p2.length > 3) map[pick(p2)] = 'b' + pick(['N', 'B', 'R', 'P']);
    }
    const targets = pieceTargets(map, s);
    if (targets.length < 3) continue;
    return { t: 'tap', q: `Selecciona todas las casillas a las que puede ir ${NAMES[t]}`, fen: mapToFen(map), from: s, targets, multi: true, explain: 'Recuerda: no se puede pasar por encima de las piezas (salvo el caballo) y se captura la pieza rival.' };
  }
}
// BFS over (square, collected stars) to know the fewest moves needed
export function starsPar(map, from, stars) {
  const piece = map[from], idx = new Map(stars.map((s, i) => [s, i])), full = (1 << stars.length) - 1;
  const key = (s, m) => s + ':' + m, seen = new Set([key(from, 0)]);
  let frontier = [[from, 0]], d = 0;
  while (frontier.length && d < 12) {
    d++; const next = [];
    for (const [s, m] of frontier) {
      const mm = { ...map }; delete mm[from]; mm[s] = piece;
      for (const t of pieceTargets(mm, s)) {
        const nm = idx.has(t) ? m | (1 << idx.get(t)) : m;
        if (nm === full) return d;
        const k = key(t, nm); if (!seen.has(k)) { seen.add(k); next.push([t, nm]); }
      }
    }
    frontier = next;
  }
  return null;
}
function genStars(t, n) {
  for (let k = 0; k < 200; k++) {
    const from = pick(ALL_SQUARES), map = { [from]: 'w' + t };
    let pool = ALL_SQUARES.filter(x => x !== from);
    if (t === 'B') pool = pool.filter(x => isLight(x) === isLight(from));
    const stars = []; while (stars.length < n) { const s = pick(pool); if (!stars.includes(s)) stars.push(s); }
    const par = starsPar(map, from, stars);
    const limit = { R: 2 * n + 1, B: 2 * n + 1, Q: 2 * n, K: 4 * n + 2, N: 3 * n + 1 }[t];
    if (!par || par > limit || par < n) continue;
    return { t: 'stars', q: n === 1 ? `Lleva ${NAMES[t]} hasta la estrella` : `Recoge todas las estrellas con ${NAMES[t]}`, fen: mapToFen(map), from, stars, par };
  }
}
// ---------------- variety: practice pools and replays ----------------
export const PRACTICE = {
  u1: [{ gen: 'coord' }, { gen: 'coord' }, { gen: 'name' }, { gen: 'coord' }, { gen: 'name' }],
  u2: [{ gen: 'stars', piece: 'R', n: 3 }, { gen: 'stars', piece: 'B', n: 3 }, { gen: 'stars', piece: 'N', n: 2 }, { gen: 'stars', piece: 'Q', n: 4 }, { gen: 'reach', piece: 'N' }, { gen: 'reach', piece: 'Q' }, { gen: 'stars', piece: 'K', n: 2 }],
  u3: [{ gen: 'puzzle', theme: 'hanging', max: 1000 }, { gen: 'puzzle', theme: 'hanging', max: 1000 }, { gen: 'puzzle', theme: 'hanging', max: 1100 }],
  u4: [{ gen: 'puzzle', theme: 'mateIn1', max: 1000 }, { gen: 'puzzle', theme: 'mateIn1', max: 1100 }, { gen: 'puzzle', theme: 'mateIn1', max: 1100 }],
  u5: [{ gen: 'promote' }, { gen: 'promote' }, { gen: 'puzzle', theme: 'check', max: 1200 }],
  u6: [{ gen: 'puzzle', theme: 'fork', max: 1700 }, { gen: 'puzzle', theme: 'hanging', max: 1400 }, { gen: 'puzzle', theme: 'mateIn2', max: 1700 }, { gen: 'puzzle', theme: 'advantage', max: 1700 }],
  u7: [{ gen: 'puzzle', theme: 'mateIn1', max: 1100 }, { gen: 'puzzle', theme: 'hanging', max: 1100 }],
  u8: [{ gen: 'kqk' }, { gen: 'krk' }, { gen: 'promote' }],
  u9: [{ gen: 'puzzle', theme: 'mateIn1', max: 1300 }, { gen: 'puzzle', theme: 'mateIn1', max: 1300 }, { gen: 'puzzle', theme: 'mateIn2', max: 1600 }],
  ua: [{ gen: 'puzzle', theme: 'fork', max: 1700 }, { gen: 'puzzle', theme: 'advantage', max: 1700 }, { gen: 'puzzle', theme: 'check', max: 1600 }],
  ub: [{ gen: 'puzzle', theme: 'hanging', max: 1300 }, { gen: 'puzzle', theme: 'advantage', max: 1500 }],
  uc: [{ gen: 'kqk' }, { gen: 'krk' }, { gen: 'promote' }],
  ud: [{ gen: 'puzzle', theme: 'mateIn2', max: 1900 }, { gen: 'puzzle', theme: 'mateIn3', max: 1900 }, { gen: 'puzzle', theme: 'fork', max: 1900 }, { gen: 'puzzle', theme: 'advantage', max: 1900 }]
};
const SQ_RE = /\b[a-h][1-8]\b|[RDTAC][a-h]?x?[a-h][1-8]/;
const mirSq = s => 'hgfedcba'['abcdefgh'.indexOf(s[0])] + s[1];
const mirU = u => mirSq(u.slice(0, 2)) + mirSq(u.slice(2, 4)) + u.slice(4);
export function mirrorFen(fen) {
  const p = fen.split(' ');
  const rows = p[0].split('/').map(r => { let x = ''; for (const ch of r) x += /\d/.test(ch) ? '.'.repeat(+ch) : ch; return x.split('').reverse().join('').replace(/\.+/g, m => m.length); });
  return [rows.join('/'), p[1], '-', p[3] && p[3] !== '-' ? mirSq(p[3]) : '-', p[4] || '0', p[5] || '1'].join(' ');
}
// a left-right mirrored copy of an exercise, when nothing in it depends on the exact squares or on castling
export function mirrorItem(it) {
  if (!it.fen || (it.fen.split(' ')[2] || '-') !== '-' || SQ_RE.test(it.q || '') || it.noMirror || it.why) return null;
  const m = { ...it, fen: mirrorFen(it.fen), mirrored: true };
  if (it.accept) m.accept = it.accept.map(mirU);
  if (it.line) m.line = it.line.map(mirU);
  if (it.targets) { if (it.any) return null; m.targets = it.targets.map(mirSq); }
  if (it.from) m.from = mirSq(it.from);
  if (it.marks) { m.marks = {}; for (const k in it.marks) m.marks[mirSq(k)] = it.marks[k]; }
  if (it.arrows) m.arrows = it.arrows.map(([a, b, c]) => [mirSq(a), mirSq(b), c]);
  if (SQ_RE.test(it.explain || '')) m.explain = null;
  return m;
}
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; };
export function shuffleQuiz(it) {
  if (it.t !== 'quiz' || it.keepOrder || it.options.length < 2 || /^(Sí|Mate|Clara)$/.test(it.options[0])) return it;
  const idx = shuffle(it.options.map((_, i) => i));
  return { ...it, options: idx.map(i => it.options[i]), answer: idx.indexOf(it.answer) };
}
// the exercises of a lesson: the first time as written; on a replay, no intros, new generated exercises,
// mirrored positions and shuffled answers, in a new order
export function buildItems(L, replay) {
  if (!replay) return L.items.map(shuffleQuiz);
  const base = L.items.filter(it => it.t !== 'learn').map(it => {
    if (it.gen) return it;
    const m = (it.t === 'move' || it.t === 'tap') && Math.random() < 0.6 ? mirrorItem(it) : null;
    return shuffleQuiz(m || it);
  });
  const pool = shuffle(PRACTICE[L.unit ? L.unit.id : L.id.slice(0, 2)] || []);
  const extra = pool.slice(0, Math.max(2, 8 - base.length));
  const items = shuffle([...base, ...extra]);
  return items.slice(0, Math.max(6, Math.min(10, items.length)));
}
// random endgame starts for the "play" exercises
export function genEndgame(kind) {
  for (let k = 0; k < 300; k++) {
    const sq = () => ALL_SQUARES[(Math.random() * 64) | 0];
    const wk = sq(), bk = sq(), pc = sq();
    if (new Set([wk, bk, pc]).size < 3) continue;
    const [a, b] = sqFR(wk), [c, d] = sqFR(bk), [e, f] = sqFR(pc);
    if (Math.max(Math.abs(a - c), Math.abs(b - d)) < 3) continue;
    if (c === 0 || c === 7 || d === 0 || d === 7) continue; // the lone king starts away from the edge
    if (e === c || f === d || Math.abs(e - c) === Math.abs(f - d)) continue; // no check at the start
    if (Math.max(Math.abs(e - c), Math.abs(f - d)) < 2) continue; // the piece is not next to the king
    const map = { [wk]: 'wK', [bk]: 'bK', [pc]: kind === 'kqk' ? 'wQ' : 'wR' };
    const fen = mapToFen(map);
    return kind === 'kqk'
      ? { t: 'play', q: 'Da jaque mate con dama y rey', fen, goal: 'mate', max: 25, explain: 'Encierra al rey con la dama y acerca tu rey.' }
      : { t: 'play', q: 'Da jaque mate con torre y rey', fen, goal: 'mate', max: 40, explain: 'Corta con la torre, pon tu rey enfrente y da jaque.' };
  }
}
export function genPromote() {
  const files = 'abcdefgh', f = (Math.random() * 8) | 0;
  const pawn = files[f] + '7', wk = files[(f + 4) % 8] + '1', bk = files[(f + 4) % 8] + '4';
  return { t: 'move', q: 'Corona el peón', fen: mapToFen({ [pawn]: 'wP', [wk]: 'wK', [bk]: 'bK' }), accept: [pawn + files[f] + '8*'], explain: 'Avanza a la última fila y elige la dama.' };
}
// all lessons in order, with unit info
export function allLessons() { const out = []; UNITS.forEach((u, ui) => u.lessons.forEach((l, li) => out.push({ ...l, unit: u, ui, li }))); return out; }
