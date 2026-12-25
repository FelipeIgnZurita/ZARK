// ==========================================
// MARCADOR DE TRUCO (fósforos)
// ==========================================
// Cada punto enciende una cerilla. 5 cerillas = un cuadrado (4 lados + diagonal).
// Partida a 30: 15 "malas" (3 cuadrados) + 15 "buenas" (3 cuadrados) por equipo.

const MAX = 30;
const POR_GRUPO = 15;      // malas y buenas
const CUADROS_POR_GRUPO = POR_GRUPO / 5; // 3
// Orden en que se encienden las cerillas de un cuadrado: arriba, derecha, abajo, izquierda, diagonal
const CERILLAS = [
    { cls: 'h m-top' },
    { cls: 'v m-right' },
    { cls: 'h m-bot' },
    { cls: 'v m-left' },
    { cls: 'd m-diag' }
];

const puntos = { nosotros: 0, ellos: 0 };

// Construye los cuadrados vacíos (sin contorno: solo las cerillas, apagadas)
function construirCuadros(contenedor) {
    for (let s = 0; s < CUADROS_POR_GRUPO; s++) {
        const cuadro = document.createElement('div');
        cuadro.className = 'cuadro';
        CERILLAS.forEach(c => {
            const cerilla = document.createElement('span');
            cerilla.className = 'cerilla ' + c.cls;
            cuadro.appendChild(cerilla);
        });
        contenedor.appendChild(cuadro);
    }
}

document.querySelectorAll('.cuadros').forEach(construirCuadros);

function pintarGrupo(contenedor, pts) {
    const cuadros = contenedor.querySelectorAll('.cuadro');
    cuadros.forEach((cuadro, s) => {
        const encendidas = Math.max(0, Math.min(5, pts - s * 5));
        cuadro.querySelectorAll('.cerilla').forEach((cer, i) => {
            cer.classList.toggle('on', i < encendidas);
        });
    });
}

function render(team) {
    const equipo = document.querySelector(`.equipo[data-team="${team}"]`);
    const p = puntos[team];
    const malas = Math.min(p, POR_GRUPO);
    const buenas = Math.max(0, p - POR_GRUPO);
    pintarGrupo(equipo.querySelector('.cuadros[data-grupo="malas"]'), malas);
    pintarGrupo(equipo.querySelector('.cuadros[data-grupo="buenas"]'), buenas);
    equipo.classList.toggle('gano', p >= MAX);
}

function cambiar(team, delta) {
    puntos[team] = Math.max(0, Math.min(MAX, puntos[team] + delta));
    render(team);
}

document.querySelectorAll('.equipo').forEach(equipo => {
    const team = equipo.dataset.team;
    equipo.querySelectorAll('.btn-punto').forEach(btn => {
        btn.addEventListener('click', () => cambiar(team, parseInt(btn.dataset.op, 10)));
    });
});

document.getElementById('btn-reset').addEventListener('click', () => {
    puntos.nosotros = 0;
    puntos.ellos = 0;
    render('nosotros');
    render('ellos');
});

// Estado inicial (todo apagado)
render('nosotros');
render('ellos');
