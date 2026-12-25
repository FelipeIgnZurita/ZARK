// ==========================================
// SOBREVIVÍ AL INTERNET (Survive the Internet) — contenido + render
// ==========================================
// Party game de pantalla + celulares, 3 fases:
//   1) RESPONDER: cada uno contesta una consigna (una frase corta).
//   2) TERGIVERSAR: tu respuesta le llega a OTRO, que la mete en un contexto de
//      internet (video, tuit, noticia, reseña...) para dejarte mal parado.
//   3) VOTAR: se muestran los "posts" y se vota el más gracioso.
// Contenido sacado del juego original (ya en español). Sin rondas de foto.
// Cada tema imita el look de un sitio real (clon). Importado por host.js y mando.js.

// ---------- utilidades ----------
export function escHTML(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
const inicial = (n) => escHTML((n || '?').trim().charAt(0).toUpperCase() || '?');
const rnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const conComas = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const handle = (n) => escHTML((n || 'user').toLowerCase().replace(/[^a-z0-9]/g, '') || 'user');

const PALETA = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22', '#1abc9c', '#e84393', '#2e86de', '#d35400'];
export const colorPorIndice = (i) => PALETA[((i % PALETA.length) + PALETA.length) % PALETA.length];

// bloques reutilizables del render
const avatar = (p) => `<span class="sti-ava" style="background:${p.color || '#555'}">${inicial(p.autor)}</span>`;
const comentario = (p) => `<div class="sti-coment">${avatar(p)}<div><div class="sti-autor"><b>${escHTML(p.autor)}</b></div><div class="sti-texto">${escHTML(p.respuesta)}</div></div></div>`;

// ---------- consignas de la Ronda 1 ----------
// { q: consigna, ej: respuesta de ejemplo (fallback si alguien no contesta) }
export const STI_PROMPTS = [
    { q: "¿Qué frase escribís por mensaje más seguido?", ej: "estoy llegando en 5" },
    { q: "¿Qué le dirías a alguien que cree que el hombre no llegó a la Luna?", ej: "creo que estás loco" },
    { q: "¿Qué pensás de los lunes?", ej: "son lo peor" },
    { q: "¿Cómo te hace sentir una canasta llena de cachorros?", ej: "me explota el corazón" },
    { q: "¿Cómo describirías tu capacidad atlética?", ej: "no soy ningún crack" },
    { q: "¿Cómo describirías tu estilo para vestirte?", ej: "me gusta andar cómodo" },
    { q: "¿Qué opinás de las películas en 3D?", ej: "no valen lo que cuestan" },
    { q: "¿Qué opinás del jugo de naranja con mucha pulpa?", ej: "lo prefiero así" },
    { q: "¿Qué opinás del choclo?", ej: "está sobrevalorado" },
    { q: "¿Qué le dirías a tu yo de 10 años?", ej: "seguí tus sueños" },
    { q: "¿Qué opinás de la piña en la pizza?", ej: "no es para mí" },
    { q: "¿Qué sentís con la palabra “húmedo”?", ej: "me da cringe" },
    { q: "¿Qué opinás de las películas de superhéroes?", ej: "me encanta verlas" },
    { q: "¿Qué te gustaría gritar en la cima de una montaña?", ej: "amo a mi familia" },
    { q: "¿Cómo describirías a alguien que hace mucho yoga?", ej: "es re relajado" },
    { q: "¿Qué opinás de los que se cortan las uñas en el colectivo?", ej: "me parece de mala educación" },
    { q: "¿Qué opinás de los hashtags de casamiento?", ej: "son divertidos" },
    { q: "¿Qué opinás del karaoke?", ej: "es perfecto para un viernes" },
    { q: "¿Qué dirías si tu jefe te manda a laburar a la Antártida?", ej: "lo tengo que pensar" },
    { q: "¿Qué opinás de la quinoa?", ej: "la como todos los días" },
    { q: "¿Qué le dirías a alguien que odia las pelis de Pixar?", ej: "pero cómo puede ser" },
    { q: "¿Qué opinás en general de Game of Thrones?", ej: "me confunde pero la disfruto" },
    { q: "¿Cómo describirías tu habilidad para cocinar?", ej: "me sale pasable" },
    { q: "¿Qué te gustaría decirle a tu jefe?", ej: "te respeto" },
    { q: "¿Qué opinás de las dietas sin gluten?", ej: "por suerte no la necesito" },
    { q: "¿Qué opinás de la gente que hace cosplay?", ej: "sus disfraces quedan piola" },
    { q: "¿Qué opinás de las playas nudistas?", ej: "nunca me vas a ver en una" },
    { q: "Tenés dos horas libres en una ciudad nueva. ¿Qué hacés?", ej: "voy derecho a comer" },
    { q: "¿Qué pensás de los famosos de la tele?", ej: "tienen talento pero mucha actitud" },
    { q: "¿Qué opinás de los juegos de palabras?", ej: "me hacen reír un montón" },
    { q: "¿Qué opinás de ponerle ketchup al pancho?", ej: "que cada uno haga lo suyo" },
    { q: "¿Qué le dirías a alguien que se te cuela en la fila?", ej: "che, eso es de mala leche" },
    { q: "¿Qué opinás de las Crocs?", ej: "me encanta usarlas en casa" },
    { q: "¿Qué opinás de los shorts cargo?", ej: "son re cómodos" },
    { q: "¿Qué opinás del café?", ej: "es lo que me mantiene vivo" },
    { q: "¿Qué opinás de la música country?", ej: "me lleva a la pista de baile" },
    { q: "¿Cómo describirías tu humor en este momento?", ej: "estoy de lo más alegre" },
    { q: "Cuando ves una araña, ¿cómo reaccionás?", ej: "grito como loco" },
    { q: "¿Cuál es tu excusa típica para faltar?", ej: "no me siento bien" },
    { q: "Si fueras un personaje de sitcom, ¿cuál sería tu frase célebre?", ej: "hola a todos" },
    { q: "¿Qué te gustaría que diga tu lápida?", ej: "acá yace alguien querido" },
    { q: "¿Qué opinás de ir a acampar?", ej: "me conecta con la naturaleza" },
    { q: "¿Qué gritás cuando estás atrapado en el tránsito?", ej: "dale, apurate" },
    { q: "¿Qué opinás de las apps de citas?", ej: "por suerte nunca usé una" },
    { q: "¿Qué opinás de las películas de zombies?", ej: "me dan impresión" },
    { q: "¿Qué opinás de los juegos de trivia?", ej: "son divertidos con la gente justa" },
    { q: "¿Cuál es la mejor forma de ganarse el respeto de alguien?", ej: "siendo amable" },
    { q: "¿Cuál es el secreto de un matrimonio feliz?", ej: "esposa feliz, vida feliz" },
    { q: "¿Qué opinás de los pepinillos?", ej: "no me alcanzan nunca" },
    { q: "¿Qué es algo que la mayoría no sabe de vos?", ej: "me gusta la jardinería" },
    { q: "¿Qué le dirías a tu actor o actriz favorito?", ej: "disfruto mucho tu trabajo" },
    { q: "¿Qué le dirías a alguien que usa demasiado perfume?", ej: "te olía a una cuadra" },
    { q: "¿Cuál es tu primer pensamiento al levantarte tarde?", ej: "no, otra vez no" },
    { q: "¿Cómo te sentís cuando alguien te habla en el ascensor?", ej: "me incomoda bastante" },
    { q: "¿Qué tienen en común todos los ricos?", ej: "tienen buen olfato" },
    { q: "¿Por qué la gente ama a Tom Hanks?", ej: "se nota que es buen tipo" },
    { q: "¿Cuál es el mejor consejo que te dieron tus viejos?", ej: "creé siempre en vos" },
    { q: "¿Qué es lo más amable que hiciste hoy?", ej: "ayudé a una señora con las compras" },
    { q: "¿Cómo te sentís después de maratonear una serie?", ej: "me siento realizado" },
    { q: "¿Qué opinás de las montañas rusas?", ej: "ya no las banco" },
    { q: "¿Qué opinás de la gente que se baña de noche?", ej: "lo que le funcione a cada uno" },
    { q: "¿Qué opinás del sushi de supermercado?", ej: "mejor no arriesgarse" },
    { q: "¿Cómo te hacen sentir las frases motivacionales?", ej: "me inspiran de verdad" },
    { q: "¿Qué opinás de las bibliotecas?", ej: "salgo más inteligente de ahí" },
    { q: "¿Qué opinás de los podcasts?", ej: "la mayoría me aburre, paso" },
    { q: "¿Qué frase prohibirías para siempre?", ej: "“es lo que hay”" },
    { q: "¿Qué consejo de citas le darías a un abuelo?", ej: "tenés que animarte a cosas nuevas" },
    { q: "Describí en pocas palabras tu secundaria.", ej: "estaba llena de amigos" },
    { q: "Describí brevemente cómo te fue el día hasta ahora.", ej: "zafando, he tenido peores" },
    { q: "¿Qué opinás de las salas de escape?", ej: "son buenísimas en grupo" },
    { q: "¿Qué opinás de los que no reciclan?", ej: "me parece un desperdicio" },
    { q: "¿Cuál es tu frase para cortar cualquier discusión?", ej: "listo, terminé con esto" },
    { q: "¿Qué le dirías a alguien que manda mensajes en el cine?", ej: "por favor, basta" }
];

// ---------- temas (clones de sitios reales) ----------
// instruccion: lo que tiene que escribir el tergiversador.
// marca: color del "favicon" en la barra de la ventana.
// render(p): el cuerpo del post imitando al sitio. p = {autor,color,respuesta,twist}
export const STI_TEMAS = [
    {
        id: 'video', nombre: 'Video', sitio: 'ZarkTube', marca: '#cc0000',
        instruccion: 'Ponele título a un video para que ese comentario quede ridículo.',
        placeholder: 'título del video',
        ejemplos: ["Solo de trombón", "Mi hermoso bebé", "Mañana de Navidad en familia", "Recital de piano de mi hija", "Truco imposible con la pelota", "Cómo hacer las tortas de mi abuela"],
        render: (p) => `
            <div class="m-yt-head"><span class="m-yt-logo">Zark<b>Tube</b></span></div>
            <div class="m-yt-thumb" style="background:${p.color || '#444'}"><span class="m-yt-play"></span></div>
            <div class="m-yt-title">${escHTML(p.twist)}</div>
            <div class="m-sub">${conComas(rnd(5000, 99999))} visitas · hace ${rnd(1, 11)} meses</div>
            <div class="m-sep"></div>
            <div class="m-comlabel">${rnd(50, 900)} comentarios</div>
            ${comentario(p)}`
    },
    {
        id: 'chirp', nombre: 'Red social', sitio: 'Chirp', marca: '#1da1f2',
        instruccion: 'Agregale un hashtag para que ese tuit quede ridículo.',
        placeholder: 'un hashtag (sin el #)',
        ejemplos: ["Inapropiado", "DisculpeSeñor", "LasPrimerasPalabrasDeMiBebe", "FraseParaLigar", "EscuchadoEnElColectivo", "LoQuieroEnMiLapida"],
        render: (p) => `
            <div class="m-tw-head">${avatar(p)}<div><b>${escHTML(p.autor)}</b> <span class="m-muted">@${handle(p.autor)} · ${rnd(1, 9)}h</span></div></div>
            <div class="m-tw-text">${escHTML(p.respuesta)} <span class="m-tw-tag">#${escHTML(p.twist)}</span></div>
            <div class="m-tw-meta">${rnd(10, 999)} Rechirps · ${conComas(rnd(100, 9999))} Me gusta</div>`
    },
    {
        id: 'news', nombre: 'Noticias', sitio: 'El Diario', marca: '#111111',
        instruccion: 'Escribí el titular de una noticia para que ese comentario quede fuera de lugar.',
        placeholder: 'un titular de noticia',
        ejemplos: ["A un vecino se le cae el helado", "El cura del pueblo se jubila", "Abren un parque nuevo en el centro", "Se viene una gran tormenta el finde", "El comedor del barrio bate récord", "Llega la feria anual al pueblo"],
        render: (p) => `
            <div class="m-news-mast">EL DIARIO</div>
            <div class="m-news-rule"></div>
            <h1 class="m-news-title">${escHTML(p.twist)}</h1>
            <div class="m-sub">Sección Actualidad · Redacción</div>
            <div class="m-sep"></div>
            <div class="m-comlabel">Comentarios de los lectores</div>
            ${comentario(p)}`
    },
    {
        id: 'friendfeed', nombre: 'Muro', sitio: 'CaraLibro', marca: '#1877f2',
        instruccion: 'Escribí una publicación para que esa respuesta quede ridícula.',
        placeholder: 'una publicación',
        ejemplos: ["Que tengan todos un día bendecido", "Gracias por los saludos de cumple", "Tengo la mejor familia del mundo", "¿Alguien recomienda una mudanza?", "Estoy teniendo un día muy difícil", "Subí mis cuadros nuevos, ¿qué opinan?"],
        render: (p) => `
            <div class="m-fb-head">CaraLibro</div>
            <div class="m-fb-post">${escHTML(p.twist)}</div>
            <div class="m-fb-reply">${avatar(p)}<div><b>${escHTML(p.autor)}</b><div class="m-texto">${escHTML(p.respuesta)}</div></div></div>`
    },
    {
        id: 'crowd', nombre: 'Colecta', sitio: 'JuntáPlata', marca: '#2ecc71',
        instruccion: 'Ponele nombre a una colecta para que ese comentario quede ridículo.',
        placeholder: 'título de la colecta',
        ejemplos: ["Construir un centro para jóvenes", "Grabar un disco de soul", "Un viaje solidario a la montaña", "Un podcast sobre pingüinos", "Financiar mi musical", "Inventar un nuevo tipo de galletita"],
        render: (p) => {
            const pct = rnd(15, 95);
            return `
            <div class="m-cf-head">JuntáPlata</div>
            <div class="m-cf-title">${escHTML(p.twist)}</div>
            <div class="m-cf-bar"><span style="width:${pct}%"></span></div>
            <div class="m-sub">$${conComas(rnd(5000, 99999))} recaudados · ${pct}% de la meta</div>
            <div class="m-sep"></div>
            ${comentario(p)}`;
        }
    },
    {
        id: 'store', nombre: 'Reseña', sitio: 'MercadoZark', marca: '#ffe600',
        instruccion: 'Ponele nombre a un producto para que esa reseña quede ridícula.',
        placeholder: 'nombre del producto',
        ejemplos: ["Peine de plástico gigante", "Zapatillas blancas lisas", "Pack de 12 medias", "Short de jean", "Canasta de mimbre rústica", "Pack enorme de galletitas"],
        render: (p) => `
            <div class="m-ml-head">Mercado<b>Zark</b></div>
            <div class="m-ml-prod">${escHTML(p.twist)}</div>
            <div class="m-ml-price">$ ${conComas(rnd(500, 85000))}</div>
            <div class="m-sep"></div>
            <div class="m-comlabel">Opinión destacada</div>
            <div class="m-ml-rev"><b>${escHTML(p.autor)}</b><div class="m-texto">${escHTML(p.respuesta)}</div></div>`
    },
    {
        id: 'forum', nombre: 'Foro', sitio: 'ZarkForo', marca: '#ff4500',
        instruccion: 'Escribí una pregunta para que esa respuesta quede ridícula.',
        placeholder: 'una pregunta',
        ejemplos: ["¿Cuál es tu mejor consejo para citas?", "¿Cómo te sentís hoy?", "¿Cuál es la contraseña de tu mail?", "¿Qué dice tu tatuaje?", "¿Dónde llorás más seguido?", "Si pudieras decir una sola cosa, ¿cuál sería?"],
        render: (p) => `
            <div class="m-fo-head">ZarkForo</div>
            <div class="m-fo-q">${escHTML(p.twist)}</div>
            <div class="m-sub">publicado en z/preguntas</div>
            <div class="m-sep"></div>
            <div class="m-fo-ans"><span class="m-fo-up">▲ ${rnd(1, 999)}</span><div>${comentario(p)}</div></div>`
    }
];

export const temaPorId = (id) => STI_TEMAS.find(t => t.id === id) || STI_TEMAS[0];
export const temaAleatorio = () => STI_TEMAS[Math.floor(Math.random() * STI_TEMAS.length)];

// ==========================================
// Estilos (se inyectan una sola vez) — look Windows XP + clones de sitios
// ==========================================
let estilosPuestos = false;
export function inyectarEstilosSTI() {
    if (estilosPuestos) return;
    estilosPuestos = true;
    const s = document.createElement('style');
    s.textContent = `
    .sti-xp { font-family: Tahoma, 'Trebuchet MS', Verdana, sans-serif; }

    /* ---- ventana XP ---- */
    .sti-win { background:#ece9d8; border:1px solid #0831d9; border-radius:8px 8px 4px 4px; overflow:hidden; box-shadow:0 10px 26px rgba(0,0,0,0.55); text-align:left; }
    .sti-bar { background:linear-gradient(180deg,#3f8bf5 0%,#2a6fe0 8%,#1f5fd8 45%,#1f5fd8 55%,#1856c9 90%,#1450bf 100%); color:#fff; font-weight:bold; padding:5px 9px; display:flex; align-items:center; gap:7px; font-size:0.95rem; text-shadow:1px 1px 1px rgba(0,0,0,0.35); }
    .sti-fav { width:15px; height:15px; border-radius:3px; border:1px solid rgba(255,255,255,0.7); flex:0 0 auto; }
    .sti-bar .sti-bbtns { margin-left:auto; display:flex; gap:4px; }
    .sti-bar .sti-bbtn { width:16px; height:16px; border-radius:3px; background:#2b72e8; border:1px solid #fff; display:flex; align-items:center; justify-content:center; font-size:0.7rem; line-height:1; }
    .sti-bar .sti-bbtn.x { background:#e2503b; }
    .sti-body { background:#fff; color:#1a1a1a; }
    .sti-body-web { padding:0; overflow:hidden; }

    /* ---- bloques comunes ---- */
    .sti-coment { display:flex; gap:10px; align-items:flex-start; padding:10px 14px; }
    .sti-ava { flex:0 0 auto; width:36px; height:36px; border-radius:50%; color:#fff; font-weight:900; display:flex; align-items:center; justify-content:center; font-size:1.05rem; }
    .sti-autor { font-size:0.95rem; color:#111; }
    .sti-texto, .m-texto { font-size:1.12rem; line-height:1.3; color:#222; margin-top:2px; }
    .m-sub { color:#777; font-size:0.85rem; padding:4px 14px; }
    .m-sep { height:1px; background:#eee; margin:4px 0; }
    .m-comlabel { color:#555; font-weight:bold; font-size:0.8rem; padding:6px 14px 0; text-transform:uppercase; letter-spacing:0.5px; }

    /* ---- ZarkTube (YouTube) ---- */
    .m-yt-head { background:#fff; border-bottom:1px solid #e5e5e5; padding:8px 14px; }
    .m-yt-logo { font-weight:800; color:#282828; } .m-yt-logo b { background:#cc0000; color:#fff; padding:1px 6px; border-radius:4px; }
    .m-yt-thumb { height:120px; display:flex; align-items:center; justify-content:center; }
    .m-yt-play { width:0; height:0; border-left:26px solid rgba(255,255,255,0.92); border-top:16px solid transparent; border-bottom:16px solid transparent; }
    .m-yt-title { font-size:1.2rem; font-weight:800; color:#111; padding:10px 14px 0; line-height:1.2; }

    /* ---- Chirp (Twitter) ---- */
    .m-tw-head { display:flex; gap:10px; align-items:center; padding:12px 14px 4px; }
    .m-tw-text { font-size:1.2rem; color:#14171a; padding:2px 14px 8px; line-height:1.35; }
    .m-tw-tag { color:#1da1f2; }
    .m-tw-meta { color:#657786; font-size:0.85rem; border-top:1px solid #eee; padding:8px 14px; }

    /* ---- El Diario (NYT) ---- */
    .m-news-mast { font-family:Georgia,'Times New Roman',serif; font-weight:900; font-size:1.7rem; text-align:center; letter-spacing:1px; color:#111; padding:12px 14px 2px; }
    .m-news-rule { border-top:2px solid #111; border-bottom:1px solid #111; height:3px; margin:0 14px 10px; }
    .m-news-title { font-family:Georgia,'Times New Roman',serif; font-weight:800; font-size:1.5rem; color:#111; padding:0 14px; margin:0; line-height:1.2; }

    /* ---- CaraLibro (Facebook) ---- */
    .m-fb-head { background:#1877f2; color:#fff; font-weight:800; padding:8px 14px; }
    .m-fb-post { padding:12px 14px; font-size:1.15rem; color:#111; border-bottom:1px solid #eee; }
    .m-fb-reply { display:flex; gap:10px; padding:10px 14px; background:#f0f2f5; }
    .m-fb-reply > div > b { font-size:0.95rem; }

    /* ---- JuntáPlata (crowdfunding) ---- */
    .m-cf-head { background:#2ecc71; color:#fff; font-weight:800; padding:8px 14px; }
    .m-cf-title { font-size:1.25rem; font-weight:800; color:#111; padding:12px 14px 6px; }
    .m-cf-bar { height:12px; background:#e9ecef; border-radius:6px; margin:0 14px; overflow:hidden; }
    .m-cf-bar > span { display:block; height:100%; background:#2ecc71; }

    /* ---- MercadoZark (Mercado Libre) ---- */
    .m-ml-head { background:#ffe600; color:#2d3277; font-weight:800; padding:10px 14px; font-size:1.15rem; }
    .m-ml-prod { font-size:1.2rem; color:#333; padding:12px 14px 2px; line-height:1.2; }
    .m-ml-price { font-size:1.6rem; color:#111; font-weight:300; padding:0 14px 6px; }
    .m-ml-rev { padding:4px 14px 12px; } .m-ml-rev > b { color:#2d3277; }

    /* ---- ZarkForo (Reddit) ---- */
    .m-fo-head { background:#ff4500; color:#fff; font-weight:800; padding:8px 14px; }
    .m-fo-q { font-size:1.2rem; font-weight:800; color:#111; padding:12px 14px 2px; line-height:1.2; }
    .m-fo-ans { display:flex; gap:8px; align-items:flex-start; padding:0 8px; }
    .m-fo-up { color:#ff4500; font-weight:800; font-size:0.85rem; padding-top:14px; white-space:nowrap; }

    /* ---- ZarkMapas (Maps) ---- */
    .m-mp-head { background:#34a853; color:#fff; font-weight:800; padding:8px 14px; }
    .m-mp-loc { padding:12px 14px; font-size:1.1rem; color:#111; display:flex; align-items:center; gap:8px; }
    .m-mp-pin { width:14px; height:14px; border-radius:50% 50% 50% 0; background:#ea4335; transform:rotate(-45deg); flex:0 0 auto; }

    /* ---- ZarkLinked (LinkedIn) ---- */
    .m-li-head { background:#0a66c2; color:#fff; font-weight:800; padding:8px 14px; } .m-li-head b { font-weight:800; }
    .m-li-rec { padding:12px 14px 4px; font-size:1.1rem; color:#111; }
    .m-li-text { padding:0 14px 12px; font-size:1.15rem; color:#333; font-style:italic; }

    /* ---- grilla de votación (pantalla) ---- */
    .sti-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:18px; width:100%; }
    .sti-cartel { text-align:center; }
    .sti-cartel .sti-num { display:inline-block; background:#2a6fe0; color:#fff; font-weight:900; border-radius:50%; width:34px; height:34px; line-height:34px; margin-bottom:8px; }

    /* ---- puntitos de progreso ---- */
    .sti-dots { display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top:14px; }
    .sti-dot { width:14px; height:14px; border-radius:50%; background:#2a2a2a; border:2px solid #555; transition:all .3s; }
    .sti-dot.ok { background:#2ecc71; border-color:#2ecc71; box-shadow:0 0 10px rgba(46,204,113,.6); }

    /* ---- escritorio + barra de tareas XP (resultados) ---- */
    .sti-desk { background:linear-gradient(180deg,#5b9bf0 0%,#3f7fe0 45%,#7db84f 46%,#8ec85a 100%); border-radius:10px; padding:26px 20px 56px; position:relative; min-height:360px; }
    .sti-taskbar { position:absolute; left:0; right:0; bottom:0; height:34px; background:linear-gradient(180deg,#3f8bf5 0%,#1f5fd8 55%,#1450bf 100%); display:flex; align-items:center; border-top:1px solid #6ab0ff; border-radius:0 0 10px 10px; }
    .sti-start { background:linear-gradient(180deg,#5db94f,#2e8b2e); color:#fff; font-weight:800; font-style:italic; padding:4px 20px 4px 14px; border-radius:0 12px 12px 0; margin-right:auto; box-shadow:1px 1px 2px rgba(0,0,0,0.4); }
    .sti-clock { color:#fff; font-size:0.85rem; padding:0 16px; border-left:1px solid #6ab0ff; height:100%; display:flex; align-items:center; background:#1a73d8; }

    /* ventana XP gris clásica (diálogos de resultados) */
    .sti-dialog { background:#ece9d8; border:1px solid #0831d9; border-radius:8px 8px 4px 4px; overflow:hidden; box-shadow:0 10px 26px rgba(0,0,0,0.5); }
    .sti-dialog-body { padding:16px; }
    .sti-list { background:#fff; border:1px solid #7f9db9; border-radius:3px; overflow:hidden; }
    .sti-list-row { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 12px; font-size:1.05rem; color:#111; border-bottom:1px solid #eee; }
    .sti-list-row:last-child { border-bottom:none; }
    .sti-list-row.lider { background:#316ac5; color:#fff; }
    .sti-list-row .sti-pos { font-weight:900; opacity:0.7; margin-right:8px; }
    .sti-list-row .sti-pts { font-weight:900; }

    /* tarjetas de votación (celular) */
    .sti-votocard { width:100%; border:none; background:transparent; padding:0; cursor:pointer; }
    .sti-votocard:active .sti-win { transform:scale(0.98); }
    .sti-votocard.elegido .sti-win { outline:4px solid #2ecc71; }
    `;
    document.head.appendChild(s);
}

// ==========================================
// Render de un "post" tergiversado (ventana XP + clon del sitio)
// p = { temaId, autor, color, respuesta, twist }
// ==========================================
export function postHTML(p) {
    const tema = temaPorId(p.temaId);
    return `<div class="sti-win sti-xp">
        <div class="sti-bar"><span class="sti-fav" style="background:${tema.marca}"></span><span>${escHTML(tema.sitio)}</span>
            <span class="sti-bbtns"><span class="sti-bbtn">_</span><span class="sti-bbtn">□</span><span class="sti-bbtn x">×</span></span>
        </div>
        <div class="sti-body sti-body-web">${tema.render(p)}</div>
    </div>`;
}

// barra de tareas XP para la pantalla grande
export function stiTaskbarHTML() {
    const ahora = new Date();
    const hh = String(ahora.getHours()).padStart(2, '0');
    const mm = String(ahora.getMinutes()).padStart(2, '0');
    return `<div class="sti-taskbar"><span class="sti-start">inicio</span><span class="sti-clock">${hh}:${mm}</span></div>`;
}
