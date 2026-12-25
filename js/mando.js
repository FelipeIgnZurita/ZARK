import { conectarASala, mensajeDeError } from './canal.js';
import { STI_TEMAS, temaPorId, postHTML, inyectarEstilosSTI, escHTML as stiEsc } from './sobrevivi.js';

const pantallaIngreso = document.getElementById('pantalla-ingreso');
const pantallaEspera = document.getElementById('pantalla-espera');
const controlDiccionario = document.getElementById('control-diccionario');
const controlVotacion = document.getElementById('control-votacion');
const contenedorBotones = document.getElementById('contenedor-botones-voto');

const textoEspera = document.getElementById('texto-espera');
const tituloEspera = document.getElementById('titulo-espera');
const btnDirectorArrancar = document.getElementById('btn-director-arrancar');
const mensajeEsperaVoto = document.getElementById('mensaje-espera-voto');

const inputPin = document.getElementById('input-pin');
const inputNombre = document.getElementById('input-nombre');
const btnUnirse = document.getElementById('btn-unirse');
const mensajeError = document.getElementById('mensaje-error');
const btnReconectar = document.getElementById('btn-reconectar');

const btnMandarChamuyo = document.getElementById('btn-mandar-chamuyo');
const inputDefinicion = document.getElementById('input-definicion');

// Pictionary
const controlDibujo = document.getElementById('control-dibujo');
const controlAdivinar = document.getElementById('control-adivinar');
const palabraObjetivo = document.getElementById('palabra-objetivo');
const quienDibuja = document.getElementById('quien-dibuja');
const inputAdivinar = document.getElementById('input-adivinar');
const btnAdivinar = document.getElementById('btn-adivinar');
const feedbackAdivinar = document.getElementById('feedback-adivinar');
const lienzo = document.getElementById('lienzo-dibujo');
const ctxDibujo = lienzo.getContext('2d');

// Trivia
const controlTrivia = document.getElementById('control-trivia');
const triviaPregunta = document.getElementById('trivia-pregunta');
const triviaBotones = document.getElementById('trivia-botones');
const triviaFeedback = document.getElementById('trivia-feedback');
const triviaTimerEl = document.getElementById('trivia-timer');
let yaRespondiTrivia = false;

// Sobreviví al Internet
const controlSobrevivi = document.getElementById('control-sobrevivi');

let canalSala = null;
let nombreActual = "";
let pinActual = "";
let esDirector = false;
let miIdTemp = ""; // ID único temporal para el proceso de validación
// Token fijo por dispositivo/pestaña: sirve para que el host sepa que una
// reconexión es la MISMA persona (y no un nombre repetido de otro jugador).
let miToken = sessionStorage.getItem('zark_token');
if (!miToken) { miToken = Math.random().toString(36).slice(2); sessionStorage.setItem('zark_token', miToken); }
let timerMando = null;
let soyJuez = false;
let yaChamuyee = false;
// Pictionary
let soyDibujante = false;
let dibujando = false;
let ultimoPunto = null;
let colorActual = '#111111';
let grosorActual = 0.012;
const COLORES = ['#111111', '#e74c3c', '#2e86de', '#2ecc71', '#f1c40f', '#8e44ad'];

inputPin.addEventListener('input', function() { this.value = this.value.toUpperCase(); });
btnUnirse.addEventListener('click', unirseASala);

async function unirseASala() {
    const pin = inputPin.value.trim().toUpperCase();
    nombreActual = inputNombre.value.trim();
    pinActual = pin;

    if (pin.length !== 4 || !nombreActual) { mensajeError.innerText = "Llená los datos bien."; return; }

    mensajeError.innerText = "";

    btnUnirse.innerText = "Conectando...";
    btnUnirse.disabled = true;

    try {
        canalSala = await conectarASala(pin);
    } catch (err) {
        mensajeError.innerText = mensajeDeError(err);
        btnUnirse.innerText = "Entrar a la Sala";
        btnUnirse.disabled = false;
        return;
    }
    
    // Generamos un ID random para que el Host sepa a quién le contesta
    miIdTemp = Math.random().toString(36).substring(2, 9);
    conectarWebSocket(pin, nombreActual);
}

function conectarWebSocket(pin, nombre) {
    canalSala.onDesconexion(() => {
        // En vez de recargar a la fuerza, avisamos y resaltamos el botón
        // "Reconectar" para que el jugador vuelva a entrar con un toque.
        mostrarCorte();
    });

    canalSala
        .on('broadcast', { event: 'rechazo_unirse' }, (mensaje) => {
            // Si el host rebota nuestra ID temporal, mostramos error
            if (mensaje.payload.id_temp === miIdTemp) {
                mensajeError.innerText = "Ese nombre ya está en uso. Elegí otro.";
                btnUnirse.innerText = "Entrar a la Sala";
                btnUnirse.disabled = false;
                canalSala.cerrar(); // Cortamos la conexión
            }
        })
        .on('broadcast', { event: 'aceptacion_unirse' }, (mensaje) => {
            // Si el host nos da luz verde
            if (mensaje.payload.id_temp === miIdTemp) {
                pantallaIngreso.classList.add('oculto');
                pantallaEspera.classList.remove('oculto');
                const badge = document.getElementById('codigo-sala');
                if (badge) { badge.innerHTML = `<small>SALA</small>${pin}`; badge.classList.remove('oculto'); }
                // Guardamos los datos para poder reconectar con un toque
                sessionStorage.setItem('zark_mando', JSON.stringify({ pin, nombre }));
                btnReconectar.classList.remove('oculto', 'resaltado');
            }
        })
        .on('broadcast', { event: 'asignar_director' }, (mensaje) => {
            if (nombre === mensaje.payload.director) {
                esDirector = true;
                btnDirectorArrancar.classList.remove('oculto');
                if (tituloEspera) tituloEspera.innerText = "¡Sos el host!";
                textoEspera.innerText = "Arrancá cuando estén todos.";
            }
        })
        .on('broadcast', { event: 'iniciar_diccionario' }, (mensaje) => {
            const { palabra, juez, duracion } = mensaje.payload;
            soyJuez = (nombre === juez);
            yaChamuyee = false;

            pantallaEspera.classList.add('oculto');
            controlVotacion.classList.add('oculto');
            controlDiccionario.classList.remove('oculto');

            document.getElementById('dic-palabra').innerText = palabra;

            if (nombre === juez) {
                controlDiccionario.classList.remove('modo-vandalo');
                controlDiccionario.classList.add('modo-juez');
                document.getElementById('dic-instruccion').innerText = "Sos el Comelibros. Esperá a que los demás inventen su chamuyo.";
                document.getElementById('dic-input-container').classList.add('oculto');
            } else {
                controlDiccionario.classList.remove('modo-juez');
                controlDiccionario.classList.add('modo-vandalo');
                document.getElementById('dic-instruccion').innerText = "Inventá una definición trucha, que parezca de diccionario: en minúscula, con comas y sin punto final.";
                document.getElementById('dic-input-container').classList.remove('oculto');
                inputDefinicion.value = "";
            }

            arrancarTimerMando(duracion || 90);
        })
        .on('broadcast', { event: 'tiempo_agotado' }, () => {
            clearInterval(timerMando);
            const cont = document.getElementById('dic-input-container');
            // El mentiroso que no envió: mandamos lo que tenga escrito (si hay algo)
            if (!soyJuez && !yaChamuyee) {
                const borrador = inputDefinicion.value.trim();
                if (borrador) {
                    canalSala.send({ type: 'broadcast', event: 'respuesta_enviada', payload: { jugador: nombreActual, definicion: borrador } });
                }
                yaChamuyee = true;
            }
            if (cont) cont.classList.add('oculto');
            if (!soyJuez) document.getElementById('dic-instruccion').innerText = "¡Se acabó el tiempo!";
        })
        .on('broadcast', { event: 'fase_votacion' }, (mensaje) => {
            const { opciones, juez } = mensaje.payload;
            clearInterval(timerMando);
            controlDiccionario.classList.add('oculto');
            controlVotacion.classList.remove('oculto');
            
            contenedorBotones.style.display = 'grid';
            contenedorBotones.style.gridTemplateColumns = 'repeat(2, 1fr)';
            contenedorBotones.style.gap = '15px';
            contenedorBotones.innerHTML = ''; 

            if (nombre === juez) {
                mensajeEsperaVoto.classList.add('oculto');
                const letras = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
                
                opciones.forEach((opcion, index) => {
                    const btn = document.createElement('button');
                    btn.innerText = letras[index];
                    
                    btn.style.cssText = `
                        background-color: #e67e22; color: #fff; font-weight: 900; font-size: 3.5rem; border-radius: 15px; border: none; cursor: pointer; aspect-ratio: 1 / 1; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 15px rgba(0,0,0,0.3); transition: transform 0.1s;
                    `;
                    
                    btn.addEventListener('mousedown', () => btn.style.transform = 'scale(0.95)');
                    btn.addEventListener('mouseup', () => btn.style.transform = 'scale(1)');
                    
                    btn.addEventListener('click', () => {
                        canalSala.send({ type: 'broadcast', event: 'voto_emitido', payload: opcion });
                        contenedorBotones.innerHTML = '';
                        contenedorBotones.style.display = 'block'; 
                        mensajeEsperaVoto.innerText = "Voto enviado, mirá la pantalla.";
                        mensajeEsperaVoto.classList.remove('oculto');
                    });
                    contenedorBotones.appendChild(btn);
                });
            } else {
                contenedorBotones.style.display = 'block';
                mensajeEsperaVoto.innerText = "Esperando que el Comelibros decida...";
                mensajeEsperaVoto.classList.remove('oculto');
            }
        })
        .on('broadcast', { event: 'iniciar_trivia' }, (m) => arrancarRondaTrivia(m.payload))
        .on('broadcast', { event: 'resultado_trivia' }, (m) => mostrarResultadoTrivia(m.payload))
        .on('broadcast', { event: 'sti_responder' }, (m) => stiResponder(m.payload))
        .on('broadcast', { event: 'sti_tergiversar' }, (m) => stiTergiversar(m.payload))
        .on('broadcast', { event: 'sti_votar' }, (m) => stiVotar(m.payload))
        .on('broadcast', { event: 'sti_resultado' }, () => stiMirarPantalla('Listo. Mirá los resultados en la pantalla.'))
        .on('broadcast', { event: 'pict_ronda' }, (m) => arrancarRondaPict(m.payload))
        .on('broadcast', { event: 'pict_fallo' }, (m) => {
            if (m.payload.jugador === nombreActual) {
                feedbackAdivinar.style.color = '#e74c3c';
                feedbackAdivinar.innerText = "¡No! Seguí intentando.";
            }
        })
        .on('broadcast', { event: 'pict_acierto' }, (m) => {
            const { ganador, palabra } = m.payload;
            feedbackAdivinar.style.color = '#2ecc71';
            feedbackAdivinar.innerText = ganador === nombreActual ? `¡La sacaste! Era "${palabra}".` : `${ganador} la adivinó: "${palabra}".`;
        })
        .on('broadcast', { event: 'fin_de_ronda' }, () => {
            clearInterval(timerMando);
            dibujando = false;
            controlDiccionario.classList.add('oculto');
            controlVotacion.classList.add('oculto');
            controlDibujo.classList.add('oculto');
            controlAdivinar.classList.add('oculto');
            controlTrivia.classList.add('oculto');
            if (controlSobrevivi) controlSobrevivi.classList.add('oculto');
            pantallaEspera.classList.remove('oculto');

            if (esDirector) {
                btnDirectorArrancar.innerText = "Siguiente Ronda";
                btnDirectorArrancar.classList.remove('oculto');
                if (tituloEspera) tituloEspera.innerText = "¡Sos el host!";
                textoEspera.innerText = "Cuando estén listos, mandale a la siguiente.";
            } else {
                if (tituloEspera) tituloEspera.innerText = "Esperando al host...";
                textoEspera.innerText = "Mirá los resultados en la pantalla...";
                btnDirectorArrancar.classList.add('oculto');
            }
        })
        .subscribe((estado) => {
            if (estado === 'SUBSCRIBED') {
                // En vez de entrar automáticamente, pedimos permiso al Host
                canalSala.send({
                    type: 'broadcast',
                    event: 'solicitar_unirse',
                    payload: { nombre: nombre, id_temp: miIdTemp, token: miToken }
                });
            }
        });
}

function arrancarTimerMando(seg) {
    clearInterval(timerMando);
    let restante = seg;
    const el = document.getElementById('dic-timer');
    const pintar = () => {
        if (!el) return;
        const m = Math.floor(Math.max(0, restante) / 60);
        const s = (Math.max(0, restante) % 60).toString().padStart(2, '0');
        el.innerText = `${m}:${s}`;
        el.classList.toggle('poco', restante <= 10);
    };
    pintar();
    timerMando = setInterval(() => {
        restante--;
        pintar();
        if (restante <= 0) {
            clearInterval(timerMando);
            // El host avisa con 'tiempo_agotado' y ahí recién mandamos el borrador y trabamos
        }
    }, 1000);
}

btnDirectorArrancar.addEventListener('click', () => {
    canalSala.send({ type: 'broadcast', event: 'orden_arrancar' });
    btnDirectorArrancar.classList.add('oculto');
    textoEspera.innerText = "Mirá la pantalla principal...";
});

btnMandarChamuyo.addEventListener('click', () => {
    const definicionInventada = inputDefinicion.value.trim();
    if (!definicionInventada) return;

    canalSala.send({
        type: 'broadcast',
        event: 'respuesta_enviada',
        payload: { jugador: nombreActual, definicion: definicionInventada }
    });

    yaChamuyee = true;
    document.getElementById('dic-input-container').classList.add('oculto');
    document.getElementById('dic-instruccion').innerText = "¡Enviado! Esperando a que terminen los demás...";
});

// ==========================================
// PICTIONARY (mando)
// ==========================================
function arrancarRondaPict({ dibujante, palabra }) {
    soyDibujante = (dibujante === nombreActual);
    pantallaEspera.classList.add('oculto');
    controlDiccionario.classList.add('oculto');
    controlVotacion.classList.add('oculto');
    feedbackAdivinar.innerText = "";

    if (soyDibujante) {
        controlAdivinar.classList.add('oculto');
        controlDibujo.classList.remove('oculto');
        palabraObjetivo.innerText = palabra;
        limpiarLienzoLocal();
    } else {
        controlDibujo.classList.add('oculto');
        controlAdivinar.classList.remove('oculto');
        quienDibuja.innerText = dibujante;
        inputAdivinar.value = "";
    }
}

function posNorm(e) {
    const r = lienzo.getBoundingClientRect();
    return {
        x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
        y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    };
}

function pintarLocal(a, b, color, grosor) {
    ctxDibujo.strokeStyle = color;
    ctxDibujo.lineWidth = Math.max(1, grosor * lienzo.width);
    ctxDibujo.lineCap = 'round';
    ctxDibujo.lineJoin = 'round';
    ctxDibujo.beginPath();
    ctxDibujo.moveTo(a.x * lienzo.width, a.y * lienzo.height);
    ctxDibujo.lineTo(b.x * lienzo.width, b.y * lienzo.height);
    ctxDibujo.stroke();
}

function limpiarLienzoLocal() {
    ctxDibujo.fillStyle = '#ffffff';
    ctxDibujo.fillRect(0, 0, lienzo.width, lienzo.height);
}

lienzo.addEventListener('pointerdown', (e) => {
    if (!soyDibujante) return;
    dibujando = true;
    ultimoPunto = posNorm(e);
    lienzo.setPointerCapture(e.pointerId);
});
lienzo.addEventListener('pointermove', (e) => {
    if (!dibujando || !soyDibujante) return;
    const p = posNorm(e);
    pintarLocal(ultimoPunto, p, colorActual, grosorActual);
    canalSala.send({ type: 'broadcast', event: 'pict_trazo', payload: { x0: ultimoPunto.x, y0: ultimoPunto.y, x1: p.x, y1: p.y, color: colorActual, grosor: grosorActual } });
    ultimoPunto = p;
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => lienzo.addEventListener(ev, () => { dibujando = false; }));

// Paleta de colores
const paleta = document.getElementById('paleta');
COLORES.forEach((c, i) => {
    const b = document.createElement('div');
    b.className = 'color-btn' + (i === 0 ? ' activo' : '');
    b.style.backgroundColor = c;
    b.addEventListener('click', () => {
        colorActual = c;
        grosorActual = 0.012;
        document.querySelectorAll('.color-btn').forEach(x => x.classList.remove('activo'));
        b.classList.add('activo');
    });
    paleta.appendChild(b);
});

document.getElementById('btn-goma').addEventListener('click', () => {
    colorActual = '#ffffff';
    grosorActual = 0.05;
    document.querySelectorAll('.color-btn').forEach(x => x.classList.remove('activo'));
});

document.getElementById('btn-limpiar').addEventListener('click', () => {
    limpiarLienzoLocal();
    canalSala.send({ type: 'broadcast', event: 'pict_limpiar' });
});

document.getElementById('btn-rendirse').addEventListener('click', () => {
    canalSala.send({ type: 'broadcast', event: 'pict_rendirse' });
});

function enviarIntento() {
    const texto = inputAdivinar.value.trim();
    if (!texto) return;
    canalSala.send({ type: 'broadcast', event: 'pict_intento', payload: { jugador: nombreActual, texto } });
    inputAdivinar.value = "";
}
btnAdivinar.addEventListener('click', enviarIntento);
inputAdivinar.addEventListener('keydown', (e) => { if (e.key === 'Enter') enviarIntento(); });

// ==========================================
// TRIVIA (mando)
// ==========================================
const LETRAS_TRIVIA = ['A', 'B', 'C', 'D'];
const COLORES_TRIVIA = ['#e74c3c', '#2e86de', '#f1c40f', '#2ecc71'];
let miRespuestaTrivia = -1;

function arrancarRondaTrivia({ pregunta, opciones, duracion }) {
    yaRespondiTrivia = false;
    miRespuestaTrivia = -1;
    pantallaEspera.classList.add('oculto');
    controlDiccionario.classList.add('oculto');
    controlVotacion.classList.add('oculto');
    controlDibujo.classList.add('oculto');
    controlAdivinar.classList.add('oculto');
    controlTrivia.classList.remove('oculto');

    triviaPregunta.innerText = pregunta;
    triviaFeedback.innerText = "";
    triviaBotones.innerHTML = '';

    opciones.forEach((op, i) => {
        const btn = document.createElement('button');
        btn.innerHTML = `<span style="font-weight:900; margin-right:8px;">${LETRAS_TRIVIA[i]}</span>${op}`;
        btn.style.cssText = `background:${COLORES_TRIVIA[i]}; color:#111; font-weight:bold; font-size:1.05rem; border:none; border-radius:12px; padding:18px 10px; cursor:pointer; min-height:70px;`;
        btn.addEventListener('click', () => {
            if (yaRespondiTrivia) return;
            yaRespondiTrivia = true;
            miRespuestaTrivia = i;
            canalSala.send({ type: 'broadcast', event: 'respuesta_trivia', payload: { jugador: nombreActual, opcion: i } });
            [...triviaBotones.children].forEach((b, j) => {
                b.style.opacity = j === i ? '1' : '0.4';
                b.disabled = true;
            });
            triviaFeedback.style.color = '#aaa';
            triviaFeedback.innerText = "Respuesta enviada, mirá la pantalla.";
        });
        triviaBotones.appendChild(btn);
    });

    // Cuenta regresiva (reusa timerMando para que fin_de_ronda la frene)
    clearInterval(timerMando);
    let restante = duracion || 20;
    const pintar = () => { if (triviaTimerEl) triviaTimerEl.innerText = `0:${String(Math.max(0, restante)).padStart(2, '0')}`; };
    pintar();
    timerMando = setInterval(() => { restante--; pintar(); if (restante <= 0) clearInterval(timerMando); }, 1000);
}

function mostrarResultadoTrivia({ correcta }) {
    clearInterval(timerMando);
    yaRespondiTrivia = true;
    [...triviaBotones.children].forEach((b, j) => {
        b.disabled = true;
        b.style.opacity = j === correcta ? '1' : '0.25';
        if (j === correcta) b.style.boxShadow = '0 0 0 4px #fff';
    });
    if (miRespuestaTrivia === correcta) {
        triviaFeedback.style.color = '#2ecc71';
        triviaFeedback.innerText = "¡Correcto! 🎉";
    } else if (miRespuestaTrivia === -1) {
        triviaFeedback.style.color = '#e74c3c';
        triviaFeedback.innerText = `Se te pasó el tiempo. Era la ${LETRAS_TRIVIA[correcta]}.`;
    } else {
        triviaFeedback.style.color = '#e74c3c';
        triviaFeedback.innerText = `¡Casi! La correcta era la ${LETRAS_TRIVIA[correcta]}.`;
    }
}

// ==========================================
// SOBREVIVÍ AL INTERNET (mando)
// ==========================================
function stiOcultarTodo() {
    pantallaEspera.classList.add('oculto');
    controlDiccionario.classList.add('oculto');
    controlVotacion.classList.add('oculto');
    controlDibujo.classList.add('oculto');
    controlAdivinar.classList.add('oculto');
    controlTrivia.classList.add('oculto');
    if (controlSobrevivi) controlSobrevivi.classList.remove('oculto');
}

function stiTimerEl(seg, id) {
    return `<div id="${id}" class="dic-timer" style="color:#1f5fd8; text-align:center;">0:${String(Math.max(0, seg)).padStart(2, '0')}</div>`;
}
function stiCorreTimer(total, id) {
    clearInterval(timerMando);
    let r = total;
    const pintar = () => { const el = document.getElementById(id); if (el) { el.innerText = `0:${String(Math.max(0, r)).padStart(2, '0')}`; el.classList.toggle('poco', r <= 10); } };
    pintar();
    timerMando = setInterval(() => { r--; pintar(); if (r <= 0) clearInterval(timerMando); }, 1000);
}

function stiMirarPantalla(msg) {
    if (!controlSobrevivi) return;
    stiOcultarTodo();
    controlSobrevivi.innerHTML = `
        <div class="mirar-pantalla">
            <span class="material-symbols-outlined">desktop_windows</span>
            <h3 style="margin:10px 0 0 0;">${stiEsc(msg)}</h3>
        </div>`;
}

// FASE 1
function stiResponder({ prompts, duracion }) {
    inyectarEstilosSTI();
    const mio = prompts && prompts[nombreActual];
    if (!mio) { stiMirarPantalla('Mirá la pantalla...'); return; }
    stiOcultarTodo();
    controlSobrevivi.innerHTML = `
        <h3 class="text-center" style="margin:0; color:#fff; font-size:1.3rem; line-height:1.35;">${stiEsc(mio.q)}</h3>
        ${stiTimerEl(duracion || 75, 'sti-t-resp')}
        <input type="text" id="sti-in-resp" class="input-estilo input-mando" placeholder="Escribí algo corto..." maxlength="80" style="text-transform:none; letter-spacing:normal; color:#fff; background:#2a2a2a;" autocomplete="off">
        <button id="sti-btn-resp" class="btn-accion" style="width:100%; padding:15px; border-radius:12px; background:#1f5fd8; color:#fff; border:none; font-weight:bold; font-size:1.15rem;">Enviar</button>
        <p id="sti-fb-resp" class="text-center" style="margin:0; min-height:20px; color:#aaa;"></p>`;

    const input = document.getElementById('sti-in-resp');
    const btn = document.getElementById('sti-btn-resp');
    const enviar = () => {
        const texto = input.value.trim();
        if (!texto) return;
        canalSala.send({ type: 'broadcast', event: 'sti_respuesta', payload: { jugador: nombreActual, texto } });
        clearInterval(timerMando);
        stiMirarPantalla('Enviado. Esperando a los demás...');
    };
    btn.addEventListener('click', enviar);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') enviar(); });
    input.focus();
    stiCorreTimer(duracion || 75, 'sti-t-resp');
}

// FASE 2
function stiTergiversar({ asignaciones, duracion }) {
    inyectarEstilosSTI();
    const mia = asignaciones && asignaciones[nombreActual];
    if (!mia) { stiMirarPantalla('Esta ronda te toca mirar. Ya vas a votar.'); return; }
    const tema = temaPorId(mia.temaId);
    stiOcultarTodo();
    controlSobrevivi.innerHTML = `
        <p class="text-center" style="margin:0; color:#aaa; font-size:0.9rem;">Alguien respondió esto:</p>
        <div style="width:100%; background:#000; color:#fff; border-radius:12px; padding:16px; font-size:1.3rem; text-align:center; line-height:1.3;">“${stiEsc(mia.respuesta)}”</div>
        <p class="text-center" style="margin:0; color:#fff; font-size:1.05rem; line-height:1.35;"><b style="color:#9ab4ff;">${stiEsc(tema.sitio)}</b><br>${stiEsc(tema.instruccion)}</p>
        ${stiTimerEl(duracion || 75, 'sti-t-twist')}
        <input type="text" id="sti-in-twist" class="input-estilo input-mando" placeholder="${stiEsc(tema.placeholder)}" maxlength="90" style="text-transform:none; letter-spacing:normal; color:#fff; background:#2a2a2a;" autocomplete="off">
        <button id="sti-btn-twist" class="btn-accion" style="width:100%; padding:15px; border-radius:12px; background:#c0392b; color:#fff; border:none; font-weight:bold; font-size:1.15rem;">Mandar al frente</button>`;

    const input = document.getElementById('sti-in-twist');
    const btn = document.getElementById('sti-btn-twist');
    const enviar = () => {
        const texto = input.value.trim();
        if (!texto) return;
        canalSala.send({ type: 'broadcast', event: 'sti_twist', payload: { jugador: nombreActual, texto } });
        clearInterval(timerMando);
        stiMirarPantalla('Mandado. Esperando a los demás...');
    };
    btn.addEventListener('click', enviar);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') enviar(); });
    input.focus();
    stiCorreTimer(duracion || 75, 'sti-t-twist');
}

// FASE 3
function stiVotar({ posts, duracion }) {
    inyectarEstilosSTI();
    stiOcultarTodo();
    // No puedo votar el post que YO tergiversé
    const votables = (posts || []).filter(p => p.twister !== nombreActual);

    controlSobrevivi.innerHTML = `
        <h3 class="text-center" style="margin:0; color:#fff;">Votá el más gracioso</h3>
        ${stiTimerEl(duracion || 30, 'sti-t-voto')}
        <div id="sti-voto-lista" style="display:flex; flex-direction:column; gap:14px; width:100%;"></div>
        <p id="sti-voto-fb" class="text-center" style="margin:0; min-height:20px; color:#aaa;"></p>`;

    const lista = document.getElementById('sti-voto-lista');
    votables.forEach(p => {
        const b = document.createElement('button');
        b.className = 'sti-votocard';
        b.innerHTML = postHTML(p);
        b.addEventListener('click', () => {
            canalSala.send({ type: 'broadcast', event: 'sti_voto', payload: { jugador: nombreActual, postId: p.id } });
            clearInterval(timerMando);
            [...lista.children].forEach(c => c.classList.remove('elegido'));
            b.classList.add('elegido');
            document.getElementById('sti-voto-fb').innerText = 'Voto enviado. Mirá la pantalla.';
            [...lista.children].forEach(c => c.disabled = true);
        });
        lista.appendChild(b);
    });

    if (votables.length === 0) stiMirarPantalla('No hay nada para votar. Mirá la pantalla.');
    else stiCorreTimer(duracion || 30, 'sti-t-voto');
}

// ==========================================
// RECONEXIÓN / VOLVER A ENTRAR
// ==========================================
// Avisa que se cortó la conexión y resalta el botón para volver a entrar.
function mostrarCorte() {
    btnReconectar.classList.remove('oculto');
    btnReconectar.classList.add('resaltado');
    if (tituloEspera) {
        pantallaEspera.classList.remove('oculto');
        tituloEspera.innerText = "Se cortó la conexión";
        textoEspera.innerText = "Tocá \"Reconectar\" para volver a entrar con tu nombre.";
        btnDirectorArrancar.classList.add('oculto');
    }
}

// Reconectar = recargar la página; al cargar vuelve a entrar solo con los
// datos guardados (abajo). Así se evitan handlers duplicados y queda prolijo.
btnReconectar.addEventListener('click', () => location.reload());

// Si el jugador vuelve al inicio, olvidamos la sala para no auto-reconectar.
const btnVolver = document.querySelector('.btn-volver');
if (btnVolver) btnVolver.addEventListener('click', () => sessionStorage.removeItem('zark_mando'));

// Si entraste por QR (mando.html?sala=XXXX), dejamos el código ya cargado.
(function prefillDesdeURL() {
    const sala = new URLSearchParams(location.search).get('sala');
    if (sala) { inputPin.value = sala.toUpperCase().slice(0, 4); if (inputNombre) inputNombre.focus(); }
})();

// Al cargar la página: si había una sala guardada (reconexión), entramos solos.
(function autoReconectar() {
    const guardado = sessionStorage.getItem('zark_mando');
    if (!guardado) return;
    try {
        const { pin, nombre } = JSON.parse(guardado);
        if (pin && nombre) {
            inputPin.value = pin;
            inputNombre.value = nombre;
            unirseASala();
        }
    } catch (_) {}
})();