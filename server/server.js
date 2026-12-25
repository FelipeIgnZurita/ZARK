// ==========================================
// SERVIDOR ZARK (relay WebSocket)
// ==========================================
// Servidor central que maneja "salas" por PIN y reenvía los mensajes
// entre el host (la pantalla grande) y los mandos (celulares).
//
// Reemplaza al viejo P2P (WebRTC/PeerJS): como todo pasa por este servidor
// via TCP, no hay problemas de NAT, ni TURN, ni conexiones que fallan al azar.
//
// Topología: una sala por PIN. Cada mensaje de un cliente se reenvía a todos
// los demás de la misma sala (igual que un "broadcast").

const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;

// pin -> { host: ws|null, clientes: Set<ws> }
const salas = new Map();

// Healthcheck simple (Render hace ping a "/" para ver si está vivo)
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ZARK server OK · salas activas: ' + salas.size);
});

const wss = new WebSocketServer({ server });

function enviar(ws, obj) {
    if (ws && ws.readyState === 1) {
        try { ws.send(JSON.stringify(obj)); } catch (_) {}
    }
}

wss.on('connection', (ws) => {
    ws.sala = null;
    ws.rol = null;
    ws.vivo = true;
    ws.on('pong', () => { ws.vivo = true; });

    ws.on('message', (raw) => {
        let m;
        try { m = JSON.parse(raw); } catch { return; }

        // --- El host intenta abrir una sala con un PIN ---
        if (m.c === 'host') {
            const pin = (m.pin || '').toUpperCase();
            const existente = salas.get(pin);
            // Si ya hay una sala viva con ese PIN, le avisamos para que pruebe otro
            if (existente && existente.host && existente.host.readyState === 1) {
                enviar(ws, { c: 'host_taken' });
                return;
            }
            const sala = existente || { host: null, clientes: new Set() };
            sala.host = ws;
            sala.clientes.add(ws);
            salas.set(pin, sala);
            ws.sala = pin;
            ws.rol = 'host';
            enviar(ws, { c: 'host_ok', pin });
            return;
        }

        // --- Un mando se quiere unir a una sala ---
        if (m.c === 'guest') {
            const pin = (m.pin || '').toUpperCase();
            const sala = salas.get(pin);
            if (!sala || !sala.host || sala.host.readyState !== 1) {
                enviar(ws, { c: 'no_room' });
                return;
            }
            sala.clientes.add(ws);
            ws.sala = pin;
            ws.rol = 'guest';
            enviar(ws, { c: 'guest_ok' });
            return;
        }

        // --- Reenvío de un mensaje a todos los demás de la sala ---
        if (m.c === 'relay') {
            const sala = ws.sala && salas.get(ws.sala);
            if (!sala) return;
            for (const c of sala.clientes) {
                if (c !== ws) enviar(c, { c: 'data', event: m.event, payload: m.payload });
            }
            return;
        }
    });

    ws.on('close', () => {
        const sala = ws.sala && salas.get(ws.sala);
        if (!sala) return;
        sala.clientes.delete(ws);

        if (ws.rol === 'host') {
            // Si se cae el host, la sala deja de existir y avisamos a los mandos
            for (const c of sala.clientes) {
                enviar(c, { c: 'host_gone' });
                try { c.close(); } catch (_) {}
            }
            salas.delete(ws.sala);
        } else if (sala.clientes.size === 0) {
            salas.delete(ws.sala);
        }
    });
});

// Heartbeat: cada 25s pingeamos a todos para que los proxies no corten
// las conexiones "quietas" (ej: mientras alguien escribe en el diccionario).
const latido = setInterval(() => {
    wss.clients.forEach((ws) => {
        if (ws.vivo === false) { try { ws.terminate(); } catch (_) {} return; }
        ws.vivo = false;
        try { ws.ping(); } catch (_) {}
    });
}, 25000);

wss.on('close', () => clearInterval(latido));

server.listen(PORT, () => console.log('Servidor ZARK escuchando en el puerto', PORT));
