# Activar las cuentas y el modo online

Torremar usa **Supabase** (Postgres + inicio de sesión + tiempo real, plan gratuito) para que cada persona
tenga su cuenta, su perfil y su rating, y para las partidas online. La web sigue en GitHub Pages: no hace
falta servidor propio.

## 1. Crear el proyecto

1. Crea una cuenta en [supabase.com](https://supabase.com) y un proyecto nuevo (plan Free).
2. Abre **SQL Editor**, pega todo el contenido de [`supabase.sql`](supabase.sql) y pulsa **Run**.
   Crea las tablas `profiles` y `games`, las reglas de seguridad (RLS) y las funciones de las partidas.
   Se puede volver a ejecutar sin problema si actualizas el archivo.
3. En **Authentication → Sign In / Providers** deja activado **Email**. Si quieres que la gente pueda entrar
   sin confirmar el correo, desactiva *Confirm email* (más cómodo para probar).
4. En **Authentication → URL Configuration** pon la URL de tu web
   (`https://TU_USUARIO.github.io/torremar/`) como *Site URL* y añádela en *Redirect URLs*.
5. En **Database → Publications → supabase_realtime** comprueba que la tabla `games` está activada
   (el SQL ya intenta añadirla). Sin tiempo real también funciona, pero las jugadas tardan unos segundos más.

## 2. Conectar la web

En **Project Settings → API** copia la *Project URL* y la *anon public key* y pégalas en `js/config.js`:

```js
export const SUPABASE_URL = 'https://xxxxxxxx.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOi...';
```

La clave anónima es pública por diseño: lo que protege los datos son las reglas RLS y las funciones del SQL.
Haz commit y push; GitHub Pages se actualiza solo.

## 3. Cómo funciona

- **Registro**: al crear la cuenta se crea el perfil (`profiles`) con el nombre de usuario elegido. Si el
  nombre ya existe, se le añaden unos números.
- **Perfil**: foto, portada, biografía y país los edita cada uno. El rating y las estadísticas solo los
  cambia el servidor.
- **Progreso**: las lecciones, puzzles y aperturas se guardan en `profiles.data`, así se conservan al cambiar
  de dispositivo. Al entrar por primera vez, se sube el progreso que hubiera en el navegador.
- **Partidas**: todo pasa por funciones SQL (`create_game`, `join_game`, `make_move`, `resign_game`,
  `offer_draw`, `answer_draw`, `claim_timeout`, `abort_game`, `finish_game`). El servidor comprueba el turno,
  lleva los relojes con su propia hora y actualiza el Elo (K = 32) al terminar.
- **Retar a un amigo**: crea un reto y mándale el enlace `…/#online/ID`.

## 4. Límites conocidos

- La legalidad de cada jugada la comprueba el navegador; el servidor comprueba el turno, el formato y el
  reloj. Para una web pública con premios convendría validar las jugadas en una *Edge Function*
  (el motor `js/engine.js` funciona igual en Deno).
- El jaque mate y las tablas por regla los declara el cliente (`finish_game` solo acepta esos motivos).
- En el plan gratuito, Supabase pausa el proyecto tras una semana sin uso; se reactiva desde el panel.
