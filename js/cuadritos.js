// ==========================================
// CUADRITOS / TIMBIRICHE (1v1) - módulo compartido
// ==========================================
// Lo usan hostind.js (anfitrión = ROJO) y mandoind.js (invitado = AZUL).
// Para que los dos vean exactamente lo mismo, el ANFITRIÓN es el árbitro:
// tiene el estado real del tablero, aplica las jugadas y se lo manda al rival.
// El invitado solo pide jugadas y dibuja lo que el anfitrión le confirma.

const DOTS = 6;                       // 6x6 puntos => 5x5 = 25 cuadritos
const ROJO = '#e74c3c', AZUL = '#3498db';

let estilosPuestos = false;
function inyectarEstilos() {
    if (estilosPuestos) return;
    estilosPuestos = true;
    const s = document.createElement('style');
    s.textContent = `
    .cd-wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; width: 100%; }
    .cd-titulo { margin: 0; color: #fff; font-size: 1.4rem; text-align: center; }
    .cd-marcador { display: flex; gap: 10px; width: 100%; max-width: 340px; }
    .cd-chip { flex: 1; text-align: center; padding: 10px; border-radius: 12px; background: #1a1a1a; border: 2px solid #333; }
    .cd-chip .n { display: block; font-size: 0.8rem; color: #aaa; text-transform: uppercase; letter-spacing: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cd-chip .p { display: block; font-size: 1.6rem; font-weight: 900; }
    .cd-chip.rojo { border-color: ${ROJO}; } .cd-chip.rojo .p { color: ${ROJO}; }
    .cd-chip.azul { border-color: ${AZUL}; } .cd-chip.azul .p { color: ${AZUL}; }
    .cd-chip.turno { box-shadow: 0 0 0 3px rgba(255,255,255,0.15); transform: translateY(-2px); }

    .cd-banner { width: 100%; max-width: 340px; text-align: center; padding: 10px; border-radius: 10px; background: #111; border: 1px solid #333; font-weight: bold; color: #aaa; box-sizing: border-box; }
    .cd-banner.mio { background: #0c2d16; border-color: #2ecc71; color: #2ecc71; }

    .cd-board { display: grid; width: 100%; max-width: 330px; aspect-ratio: 1 / 1; margin: 4px auto; }
    .cd-dot { display: flex; align-items: center; justify-content: center; }
    .cd-dot::after { content: ''; width: 9px; height: 9px; border-radius: 50%; background: #8a93a0; }
    .cd-edge { display: flex; align-items: center; justify-content: center; }
    .cd-edge > b { display: block; border-radius: 4px; background: #2a2a2a; }
    .cd-h > b { height: 6px; width: 100%; }
    .cd-v > b { width: 6px; height: 100%; }
    .cd-edge.libre.toca { cursor: pointer; }
    .cd-edge.libre.toca > b { background: #4a4a4a; }
    .cd-edge.libre.toca:hover > b { background: #777; }
    .cd-edge.rojo > b { background: ${ROJO}; }
    .cd-edge.azul > b { background: ${AZUL}; }
    .cd-box { display: flex; align-items: center; justify-content: center; font-weight: 900; color: #fff; }
    .cd-box.rojo { background: rgba(231,76,60,0.55); }
    .cd-box.azul { background: rgba(52,152,219,0.55); }

    .cd-btn { width: 100%; max-width: 340px; background: #775adf; color: #fff; border: none; border-radius: 12px; padding: 14px; font-weight: 900; font-size: 1.05rem; cursor: pointer; }
    .cd-btn:active { transform: scale(0.97); }
    .cd-fin h1 { margin: 0; font-size: 2.4rem; text-align: center; }
    `;
    document.head.appendChild(s);
}

class Cuadritos {
    constructor(canal, yo, rival, anfitrion, cont) {
        this.canal = canal;
        this.yo = yo;
        this.rival = rival || 'Rival';
        this.anfitrion = anfitrion;
        this.cont = cont;
        this.miColor = anfitrion ? 'rojo' : 'azul';
        this.estado = null;

        this.registrar();
        this.cont.addEventListener('click', (e) => this.onClick(e));

        if (this.anfitrion) {
            this.estado = this.estadoInicial();
            this.broadcastEstado();
            this.render();
        } else {
            this.estado = { fase: 'esperando' };
            this.canal.send({ type: 'broadcast', event: 'cd_hola', payload: {} });
            this.render();
        }
    }

    registrar() {
        this.canal
            .on('broadcast', { event: 'cd_hola' }, () => { if (this.anfitrion) this.broadcastEstado(); })
            .on('broadcast', { event: 'cd_estado' }, (m) => { if (!this.anfitrion) { this.estado = m.payload; this.render(); } })
            .on('broadcast', { event: 'cd_mover' }, (m) => { if (this.anfitrion) this.aplicar(m.payload.color, m.payload.move); })
            .on('broadcast', { event: 'cd_reiniciar' }, () => { if (this.anfitrion) this.reiniciar(); });
    }

    estadoInicial() {
        const matriz = (filas, cols) => Array.from({ length: filas }, () => Array.from({ length: cols }, () => null));
        return {
            fase: 'juego',
            h: matriz(DOTS, DOTS - 1),      // líneas horizontales
            v: matriz(DOTS - 1, DOTS),      // líneas verticales
            boxes: matriz(DOTS - 1, DOTS - 1),
            turno: Math.random() < 0.5 ? 'rojo' : 'azul'
        };
    }

    broadcastEstado() { this.canal.send({ type: 'broadcast', event: 'cd_estado', payload: this.estado }); }

    reiniciar() {
        this.estado = this.estadoInicial();
        this.broadcastEstado();
        this.render();
    }

    // ---------- lógica (solo corre en el anfitrión) ----------
    boxCompleta(br, bc) {
        const e = this.estado;
        return e.h[br][bc] && e.h[br + 1][bc] && e.v[br][bc] && e.v[br][bc + 1];
    }

    aplicar(color, move) {
        const e = this.estado;
        if (!e || e.fase !== 'juego' || e.turno !== color) return;
        const { o, r, c } = move;
        const lineas = o === 'h' ? e.h : e.v;
        if (!lineas[r] || lineas[r][c] === undefined || lineas[r][c]) return; // fuera de rango o ya tomada
        lineas[r][c] = color;

        let completadas = 0;
        const revisar = (br, bc) => {
            if (br < 0 || bc < 0 || br >= DOTS - 1 || bc >= DOTS - 1) return;
            if (e.boxes[br][bc]) return;
            if (this.boxCompleta(br, bc)) { e.boxes[br][bc] = color; completadas++; }
        };
        if (o === 'h') { revisar(r - 1, c); revisar(r, c); }
        else { revisar(r, c - 1); revisar(r, c); }

        // Si cerraste al menos un cuadrito, jugás de nuevo; si no, cambia el turno
        if (completadas === 0) e.turno = color === 'rojo' ? 'azul' : 'rojo';

        const total = 2 * DOTS * (DOTS - 1);
        let dibujadas = 0;
        e.h.forEach(f => f.forEach(x => { if (x) dibujadas++; }));
        e.v.forEach(f => f.forEach(x => { if (x) dibujadas++; }));
        if (dibujadas >= total) e.fase = 'fin';

        this.broadcastEstado();
        this.render();
    }

    // ---------- interacción ----------
    intentar(move) {
        if (!this.estado || this.estado.fase !== 'juego' || this.estado.turno !== this.miColor) return;
        if (this.anfitrion) this.aplicar(this.miColor, move);
        else this.canal.send({ type: 'broadcast', event: 'cd_mover', payload: { color: this.miColor, move } });
    }

    onClick(e) {
        const volver = e.target.closest('[data-action="volver"]');
        if (volver) {
            if (this.anfitrion) this.reiniciar();
            else this.canal.send({ type: 'broadcast', event: 'cd_reiniciar', payload: {} });
            return;
        }
        const edge = e.target.closest('.cd-edge.libre.toca');
        if (!edge) return;
        this.intentar({ o: edge.dataset.o, r: +edge.dataset.r, c: +edge.dataset.c });
    }

    // ---------- render ----------
    nombreDe(color) {
        const soyEse = color === this.miColor;
        return soyEse ? this.yo : this.rival;
    }

    contar() {
        let rojo = 0, azul = 0;
        this.estado.boxes.forEach(f => f.forEach(x => { if (x === 'rojo') rojo++; else if (x === 'azul') azul++; }));
        return { rojo, azul };
    }

    render() {
        if (!this.estado || this.estado.fase === 'esperando') {
            this.cont.innerHTML = `<div class="cd-wrap"><h2 class="cd-titulo">Conectando el tablero...</h2></div>`;
            return;
        }
        if (this.estado.fase === 'fin') { this.renderFin(); return; }

        const e = this.estado;
        const esMiTurno = e.turno === this.miColor;
        const { rojo, azul } = this.contar();

        // Grilla: columnas/filas alternando punto (16px) y hueco (1fr)
        const tam = [];
        for (let i = 0; i < 2 * DOTS - 1; i++) tam.push(i % 2 === 0 ? '16px' : '1fr');
        const plantilla = tam.join(' ');

        let celdas = '';
        for (let gr = 0; gr < 2 * DOTS - 1; gr++) {
            for (let gc = 0; gc < 2 * DOTS - 1; gc++) {
                const parR = gr % 2 === 0, parC = gc % 2 === 0;
                if (parR && parC) {
                    celdas += `<div class="cd-dot"></div>`;
                } else if (parR && !parC) {
                    const r = gr / 2, c = (gc - 1) / 2, estado = e.h[r][c];
                    const cls = estado ? estado : (esMiTurno ? 'libre toca' : 'libre');
                    celdas += `<div class="cd-edge cd-h ${cls}" data-o="h" data-r="${r}" data-c="${c}"><b></b></div>`;
                } else if (!parR && parC) {
                    const r = (gr - 1) / 2, c = gc / 2, estado = e.v[r][c];
                    const cls = estado ? estado : (esMiTurno ? 'libre toca' : 'libre');
                    celdas += `<div class="cd-edge cd-v ${cls}" data-o="v" data-r="${r}" data-c="${c}"><b></b></div>`;
                } else {
                    const br = (gr - 1) / 2, bc = (gc - 1) / 2, due = e.boxes[br][bc];
                    celdas += `<div class="cd-box ${due || ''}"></div>`;
                }
            }
        }

        this.cont.innerHTML = `
        <div class="cd-wrap">
            <div class="cd-marcador">
                <div class="cd-chip rojo ${e.turno === 'rojo' ? 'turno' : ''}"><span class="n">${this.nombreDe('rojo')}</span><span class="p">${rojo}</span></div>
                <div class="cd-chip azul ${e.turno === 'azul' ? 'turno' : ''}"><span class="n">${this.nombreDe('azul')}</span><span class="p">${azul}</span></div>
            </div>
            <div class="cd-banner ${esMiTurno ? 'mio' : ''}">${esMiTurno ? '¡Te toca! Marcá una línea.' : `Esperando a ${this.rival}...`}</div>
            <div class="cd-board" style="grid-template-columns:${plantilla}; grid-template-rows:${plantilla};">${celdas}</div>
        </div>`;
    }

    renderFin() {
        const { rojo, azul } = this.contar();
        const miPuntaje = this.miColor === 'rojo' ? rojo : azul;
        const suPuntaje = this.miColor === 'rojo' ? azul : rojo;
        let titulo, color;
        if (miPuntaje === suPuntaje) { titulo = '🤝 ¡EMPATE!'; color = '#f1c40f'; }
        else if (miPuntaje > suPuntaje) { titulo = '🏆 ¡GANASTE!'; color = '#2ecc71'; }
        else { titulo = '💀 PERDISTE'; color = '#e74c3c'; }

        this.cont.innerHTML = `
        <div class="cd-wrap cd-fin" style="gap:18px; padding:20px 0;">
            <h1 style="color:${color};">${titulo}</h1>
            <div class="cd-marcador">
                <div class="cd-chip rojo"><span class="n">${this.nombreDe('rojo')}</span><span class="p">${rojo}</span></div>
                <div class="cd-chip azul"><span class="n">${this.nombreDe('azul')}</span><span class="p">${azul}</span></div>
            </div>
            <button class="cd-btn" data-action="volver">Volver a jugar</button>
        </div>`;
    }
}

export function iniciarCuadritos({ canal, miNombre, rivalNombre, soyAnfitrion, contenedor }) {
    inyectarEstilos();
    return new Cuadritos(canal, miNombre, rivalNombre, soyAnfitrion, contenedor);
}
