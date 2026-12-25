# Cómo poner online el servidor de ZARK (gratis, en Render)

Este servidor es lo que hace que los juegos online (Pictionary y Diccionario)
funcionen de verdad entre varios celulares, sin que "no cargue el mando".

Lo subís **una sola vez**. Después queda andando solo.

---

## Paso 1 — Subir el código a GitHub

El servidor ya está en la carpeta `server/` de tu repo. Solo asegurate de
haber hecho `git push` (que todo esté en GitHub).

## Paso 2 — Crear la cuenta en Render

1. Entrá a https://render.com y hacé **"Get Started"**.
2. Registrate con tu cuenta de **GitHub** (es lo más fácil).

## Paso 3 — Crear el servicio

1. En el panel de Render, apretá **"New +"** → **"Web Service"**.
2. Conectá tu repositorio **ZARK** (si no aparece, dale "Configure account"
   y permitile a Render ver el repo).
3. Completá la configuración así:
   - **Name:** `zark-server` (o el que quieras).
   - **Region:** la más cercana (ej. Oregon o São Paulo).
   - **Branch:** `main`
   - **Root Directory:** `server`   ← ⚠️ MUY IMPORTANTE, escribí `server`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** **Free**
4. Apretá **"Create Web Service"** y esperá a que diga **"Live"** (1-2 min).

## Paso 4 — Copiar la URL y pegarla en el código

1. Arriba de todo Render te da una URL tipo:
   `https://zark-server.onrender.com`
2. Abrí el archivo **`js/canal.js`** de tu proyecto.
3. Buscá esta línea (cerca del principio):

   ```js
   const SERVIDOR_WS = 'wss://zark-server.onrender.com';
   ```

4. Reemplazá esa dirección por la tuya, **cambiando `https://` por `wss://`**.
   Ejemplo: si Render te dio `https://mi-zark.onrender.com`, poné:

   ```js
   const SERVIDOR_WS = 'wss://mi-zark.onrender.com';
   ```

   > Si tu URL ya es `zark-server.onrender.com`, no tenés que cambiar nada.

5. Guardá, hacé `git commit` y `git push`. ¡Listo!

---

## Importante sobre el plan gratis de Render

- Si **nadie lo usa por 15 minutos**, el servidor se "duerme".
- La **primera** persona que crea o entra a una sala después de eso va a
  esperar **~40 segundos** mientras despierta. Es normal.
- Truco para las juntadas: entrá a `https://tu-servidor.onrender.com` desde
  el navegador **un minuto antes** de empezar a jugar, así ya está despierto.

Si esa espera te molesta, podés mover el MISMO código a **Railway** (pago,
~US$5/mes, siempre prendido): mismos pasos, y solo cambia la URL en `canal.js`.

---

## Probar el servidor localmente (opcional)

Si tenés Node instalado, desde la carpeta `server/`:

```bash
npm install
npm start
```

Y en `js/canal.js` poné temporalmente `const SERVIDOR_WS = 'ws://localhost:8080';`
(ojo: `ws://` sin la "s" para local).
