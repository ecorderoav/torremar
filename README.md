# Torremar ♜🌊

**Juega al ajedrez. Aprende de verdad.** Torremar es una web de ajedrez al estilo de chess.com o lichess:
partidas online con cuenta propia, bots de varios niveles, puzzles, lecciones y aperturas para practicar.

Hecha con HTML, CSS y JavaScript sin frameworks. Se aloja gratis en GitHub Pages; las cuentas y las
partidas online usan **Supabase** (plan gratuito).

## Qué tiene

- **Jugar**
  - **Online** contra otros jugadores: retos con reloj (bala, blitz, rápidas, clásicas o sin reloj), enlace
    para retar a un amigo, ofertas de tablas, abandono, rating Elo y clasificación.
  - **Contra el ordenador**: seis bots, de 400 a 2100, con pista, deshacer y revisión de la partida
    (precisión y clasificación de cada jugada, como en chess.com).
  - **Con un amigo** en el mismo dispositivo.
- **Puzzles**: 515 puzzles verificados, con rating propio, filtro por tema y puzzle del día.
- **Lecciones**: 13 cursos y 58 lecciones, de principiante a avanzado: el tablero, las piezas, capturas, jaque y
  mate, jugadas especiales, tácticas, **patrones de mate** (pasillo, escalera, beso de la dama, coz,
  Anastasia, árabe, Boden, Legal), **tácticas avanzadas** (enfilada, descubierta, jaque doble, eliminar al
  defensor, piezas atrapadas), **estrategia** (estructura de peones, columnas abiertas, puestos avanzados,
  alfil bueno y malo, planes), **finales** (oposición, peones pasados, Lucena, Philidor) y **cálculo**.
- **Aperturas**: 12 aperturas (Italiana, Española, Escocesa, Londres, Gambito de Dama, Inglesa, Siciliana,
  Francesa, Caro-Kann, Escandinava, India de Rey e Italiana con negras), cada una con:
  1. **Aprender**: la línea jugada a jugada, con explicaciones.
  2. **Entrenar**: juegas tu bando de memoria; la línea queda «dominada» al hacerla dos veces sin fallos.
  3. **Trampas**: ejercicios con las trampas y golpes típicos (arca de Noé, trampa del elefante, Lasker,
     siberiana, mate de Legal, coz en la Caro-Kann…).
  4. **Jugar desde aquí**: una partida completa contra el bot que elijas, empezando desde la apertura.
- **Perfil**: foto (galería de animales y paisajes, una aleatoria o tu propia foto), portada, biografía, país,
  estadísticas, partidas, actividad y logros. Ajustes de tablero (cinco colores), coordenadas y sonido.

## Estructura

```
index.html            punto de entrada
css/app.css           estilos (tema oscuro tipo chess.com)
js/app.js             la app: inicio, jugar, online, puzzles, lecciones, aperturas, perfil, ajustes
js/online.js          cuentas y partidas online con Supabase
js/config.js          URL y clave pública de Supabase (vacías = sin modo online)
js/openings.js        aperturas: líneas, explicaciones y trampas
js/course.js          lecciones y generadores de ejercicios
js/lesson.js          reproductor de lecciones
js/engine.js          motor de ajedrez propio (reglas, búsqueda alfa-beta)
js/rules.js           partida (Game), SAN y el motor en un Web Worker
js/board.js           tablero (arrastrar o tocar, flechas, coronación)
js/review.js          análisis de partidas
js/avatars.js         fotos de perfil y portadas
js/puzzles.js         banco de puzzles
js/vendor/supabase.js cliente oficial de Supabase (v2.45.4)
docs/supabase.sql     base de datos: perfiles, partidas, reglas de seguridad y funciones
docs/ONLINE.md        cómo activar las cuentas y el modo online
tools/                validadores del curso y de las aperturas (Node)
```

## Probarlo en tu ordenador

Hace falta un servidor local (los módulos de JavaScript no funcionan con doble clic):

```bash
python -m http.server 8000
```

y abre `http://localhost:8000`.

Después de tocar el contenido, comprueba que todo sigue siendo correcto:

```bash
node tools/validate.mjs
```

```bash
node tools/check-openings.mjs
```

Los dos deben terminar con `errors 0`.

## Publicarlo en GitHub Pages

En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch**, rama `main`,
carpeta `/ (root)`, **Save**. En un par de minutos estará en `https://TU_USUARIO.github.io/torremar/`.

## Activar cuentas y partidas online

Sigue [docs/ONLINE.md](docs/ONLINE.md): crear un proyecto gratuito en Supabase, ejecutar
[docs/supabase.sql](docs/supabase.sql) y pegar dos claves en `js/config.js`. Sin eso, todo lo demás funciona
y el progreso se guarda en el navegador.

## Créditos

Código, motor, piezas y puzzles: originales de este proyecto. Fotos de perfil: [Lorem Picsum](https://picsum.photos)
(fotografías libres de Unsplash). Fuente: Montserrat (Google Fonts). Cliente de Supabase: MIT.
