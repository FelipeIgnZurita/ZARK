// ==========================================
// CANAL (WebSocket a servidor central)
// ==========================================
// Conecta cada navegador a un servidor WebSocket que maneja las salas por PIN
// y reenvía los mensajes. Reemplaza al viejo P2P (WebRTC/PeerJS): como todo
// pasa por el servidor via TCP, no hay fallas de NAT ni de TURN, y reconectar
// es simple y confiable.
//
// Mantiene la MISMA interfaz que usaba antes el proyecto, así los juegos
// (host.js, mando.js, hostind.js, mandoind.js) no necesitan cambios:
//   canal.on('broadcast', { event: 'x' }, (mensaje) => mensaje.payload)
//   canal.send({ type: 'broadcast', event: 'x', payload: {...} })
//   canal.subscribe((estado) => { if (estado === 'SUBSCRIBED') ... })
//
// ⚠️  IMPORTANTE: después de deployar el servidor (ver server/COMO-DEPLOYAR.md)
//     pegá acá abajo la URL que te da Render. Tiene que empezar con wss://
const SERVIDOR_RENDER = 'wss://zark-x8rn.onrender.com';

// Si abrís la página en tu propia compu (localhost), usa el servidor local
// (server/ corriendo con "npm start"); si está publicada, usa el de Render.
// Así podés probar todo local sin tocar nada antes de subirlo.
const ES_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const SERVIDOR_WS = ES_LOCAL ? 'ws://localhost:8080' : SERVIDOR_RENDER;

// Damos tiempo de sobra para el "arranque en frío" de Render (~50s dormido).
const TIMEOUT_CONEXION_MS = 60000;

// PRE-CALENTADO: apenas se carga una pantalla online (Crear Sala / Unirse),
// le mandamos un ping HTTP a Render para que empiece a despertarse en segundo
// plano mientras el usuario escribe su nombre. Así el primer "Crear Sala" ya
// lo encuentra prendido (o casi). En localhost no hace falta.
if (!ES_LOCAL) {
    try {
        fetch(SERVIDOR_RENDER.replace('wss://', 'https://'), { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
    } catch (_) {}
}

class Canal {
    constructor(rol) {
        this.rol = rol;            // 'host' | 'invitado'
        this.ws = null;
        this.handlers = {};        // evento -> [callbacks]
        this.abierto = false;
        this.alDesconectar = null; // callback opcional
    }

    on(tipo, filtro, callback) {
        const evento = filtro && filtro.event;
        if (!evento) return this;
        (this.handlers[evento] ||= []).push(callback);
        return this;
    }

    // El canal ya se abrió antes (crearSalaHost / conectarASala), así que
    // subscribe solo avisa que está listo (igual que hacía con Supabase).
    subscribe(callback) {
        if (callback) queueMicrotask(() => callback(this.abierto ? 'SUBSCRIBED' : 'CLOSED'));
        return this;
    }

    send({ event, payload }) {
        if (this.ws && this.ws.readyState === 1) {
            try { this.ws.send(JSON.stringify({ c: 'relay', event, payload })); }
            catch (e) { console.warn('[canal] no se pudo enviar', e); }
        }
        return Promise.resolve('ok');
    }

    // Se llama cuando se corta la conexión con el servidor o se cae el host.
    onDesconexion(callback) {
        this.alDesconectar = callback;
        return this;
    }

    cerrar() {
        this.abierto = false;
        if (this.ws) {
            try { this.ws.onclose = null; this.ws.close(); } catch (_) {}
            this.ws = null;
        }
    }

    _despachar(event, payload) {
        (this.handlers[event] || []).forEach(cb => {
            try { cb({ type: 'broadcast', event, payload }); }
            catch (e) { console.error(`[canal] error en handler "${event}"`, e); }
        });
    }
}

// HOST: abre la sala. Si el PIN ya está ocupado en el servidor, prueba con otro.
// Devuelve { pin, canal } con el canal ya listo para recibir mandos.
export function crearSalaHost(generarPIN, intentos = 5) {
    return new Promise((resolve, reject) => {
        const canal = new Canal('host');
        let ws;
        try { ws = new WebSocket(SERVIDOR_WS); }
        catch (e) { reject(new Error('SIN_CONEXION')); return; }
        canal.ws = ws;

        let resuelto = false;
        let restantes = intentos;
        let pinActual = generarPIN();

        const timer = setTimeout(() => {
            if (!resuelto) { canal.cerrar(); reject(new Error('SIN_CONEXION')); }
        }, TIMEOUT_CONEXION_MS);

        ws.onopen = () => ws.send(JSON.stringify({ c: 'host', pin: pinActual }));

        ws.onmessage = (ev) => {
            let m;
            try { m = JSON.parse(ev.data); } catch { return; }

            if (m.c === 'host_ok') {
                resuelto = true;
                clearTimeout(timer);
                canal.abierto = true;
                resolve({ pin: m.pin, canal });
            } else if (m.c === 'host_taken') {
                if (restantes > 1) {
                    restantes--;
                    pinActual = generarPIN();
                    ws.send(JSON.stringify({ c: 'host', pin: pinActual }));
                } else {
                    clearTimeout(timer);
                    canal.cerrar();
                    reject(new Error('SIN_CONEXION'));
                }
            } else if (m.c === 'data') {
                canal._despachar(m.event, m.payload);
            }
        };

        ws.onerror = () => {
            if (!resuelto) { clearTimeout(timer); canal.cerrar(); reject(new Error('SIN_CONEXION')); }
        };

        ws.onclose = () => {
            canal.abierto = false;
            if (resuelto && canal.alDesconectar) canal.alDesconectar();
        };
    });
}

// INVITADO: se conecta a la sala del PIN.
// Resuelve con el canal abierto, o rechaza con Error('SALA_NO_EXISTE' | 'SIN_CONEXION').
export function conectarASala(pin) {
    return new Promise((resolve, reject) => {
        const canal = new Canal('invitado');
        let ws;
        try { ws = new WebSocket(SERVIDOR_WS); }
        catch (e) { reject(new Error('SIN_CONEXION')); return; }
        canal.ws = ws;

        let resuelto = false;

        const fallar = (motivo) => {
            if (resuelto) return;
            resuelto = true;
            clearTimeout(timer);
            canal.cerrar();
            reject(new Error(motivo));
        };

        const timer = setTimeout(() => fallar('SIN_CONEXION'), TIMEOUT_CONEXION_MS);

        ws.onopen = () => ws.send(JSON.stringify({ c: 'guest', pin: (pin || '').toUpperCase() }));

        ws.onmessage = (ev) => {
            let m;
            try { m = JSON.parse(ev.data); } catch { return; }

            if (m.c === 'guest_ok') {
                resuelto = true;
                clearTimeout(timer);
                canal.abierto = true;
                resolve(canal);
            } else if (m.c === 'no_room') {
                fallar('SALA_NO_EXISTE');
            } else if (m.c === 'host_gone') {
                canal.abierto = false;
                if (canal.alDesconectar) canal.alDesconectar();
            } else if (m.c === 'data') {
                canal._despachar(m.event, m.payload);
            }
        };

        ws.onerror = () => { if (!resuelto) fallar('SIN_CONEXION'); };

        ws.onclose = () => {
            if (!resuelto) { fallar('SIN_CONEXION'); return; }
            canal.abierto = false;
            if (canal.alDesconectar) canal.alDesconectar();
        };
    });
}

export const mensajeDeError = (err) =>
    err && err.message === 'SALA_NO_EXISTE'
        ? 'La sala no existe.'
        : 'No se pudo conectar. Revisá tu conexión.';
