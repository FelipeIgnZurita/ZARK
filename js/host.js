import { crearSalaHost } from './canal.js';
import { STI_PROMPTS, STI_TEMAS, temaPorId, temaAleatorio, postHTML, inyectarEstilosSTI, colorPorIndice, escHTML as stiEsc, stiTaskbarHTML } from './sobrevivi.js';

const pantallaSeleccion = document.getElementById('pantalla-seleccion');
const pantallaLobby = document.getElementById('pantalla-lobby');
const tituloJuego = document.getElementById('titulo-juego');
const pinDisplay = document.getElementById('pin-display');
const contenedorJugadores = document.getElementById('jugadores-conectados');
const botonesJuego = document.querySelectorAll('.btn-juego');

let salaPin = "";
let juegoSeleccionado = "";
let jugadores = [];
let puntajes = {};
let tokensPorNombre = {}; // nombre(minúscula) -> token de dispositivo, para distinguir reconexión de nombre repetido
let canalSalaGlobal = null;
let timerEscritura = null;
let votacionIniciada = false;
let mazoPalabras = []; // bolsa barajada: salen todas antes de repetir
const TIEMPO_ESCRITURA = 90; // segundos para chamuyar (1:30)

// --- Estado de Pictionary ---
let dibujanteActual = "";
let turnoDibujante = -1;
let palabraPict = "";
let aciertoPict = false;
let mazoPict = [];
let noEsLista = [];
let ctxHostPict = null;
let lienzoHostPict = null;

const palabrasDiccionario = [
    { palabra: "Garlito", tipo: "m.", definicion: "trampa o red para pescar, engaño o celada" },
    { palabra: "Zaragata", tipo: "f.", definicion: "alboroto, ruido o riña" },
    { palabra: "Jipiar", tipo: "intr.", definicion: "cantar con voz semejante a un gemido" },
    { palabra: "Nefelibata", tipo: "adj.", definicion: "persona soñadora que no se apercibe de la realidad" },
    { palabra: "Cachivache", tipo: "m.", definicion: "cosa rota o arrinconada por inútil" },
    { palabra: "Jitanjáfora", tipo: "f.", definicion: "texto sin sentido, creado solo por su sonoridad" },
    { palabra: "Sibarita", tipo: "adj.", definicion: "persona que disfruta de los placeres refinados, en especial de la buena mesa" },
    { palabra: "Oquedad", tipo: "f.", definicion: "espacio hueco en el interior de un cuerpo sólido" },
    { palabra: "Vetusto", tipo: "adj.", definicion: "sumamente viejo, anticuado o deteriorado por el paso del tiempo" },
    { palabra: "Lóbrego", tipo: "adj.", definicion: "oscuro, sombrío y que inspira tristeza" },
    { palabra: "Zahorí", tipo: "m.", definicion: "persona a la que se atribuye la facultad de descubrir agua o cosas ocultas bajo la tierra" },
    { palabra: "Ataraxia", tipo: "f.", definicion: "estado de serenidad y total ausencia de perturbación del ánimo" },
    { palabra: "Nictálope", tipo: "adj.", definicion: "que ve mejor con poca luz o de noche que a plena claridad" },
    { palabra: "Prístino", tipo: "adj.", definicion: "original y primitivo, puro, tal como era en su primer estado" },
    { palabra: "Ubérrimo", tipo: "adj.", definicion: "extraordinariamente abundante y fértil" },
    { palabra: "Inconsútil", tipo: "adj.", definicion: "sin costuras, que no tiene unión ni juntura alguna" },
    { palabra: "Alborada", tipo: "f.", definicion: "momento del amanecer, también la música o el canto propios de esa hora" },
    { palabra: "Sidéreo", tipo: "adj.", definicion: "perteneciente o relativo a las estrellas y los astros" },
    { palabra: "Luctuoso", tipo: "adj.", definicion: "triste y digno de llanto, propio del duelo" },
    { palabra: "Petricor", tipo: "m.", definicion: "olor agradable que produce la lluvia al caer sobre la tierra seca" },
    { palabra: "Núbil", tipo: "adj.", definicion: "dicho de una persona, que ha llegado a la edad de casarse" },
    { palabra: "Melifluo", tipo: "adj.", definicion: "excesivamente dulce, suave o delicado en el sonido o el trato" },
    { palabra: "Uebos", tipo: "m.", definicion: "palabra en desuso que significa necesidad o cosa obligatoria" },
    { palabra: "Serendipia", tipo: "f.", definicion: "hallazgo valioso que se produce de manera casual o inesperada" },
    { palabra: "Acendrado", tipo: "adj.", definicion: "puro y sin mancha, depurado de todo defecto" },
    { palabra: "Resquemor", tipo: "m.", definicion: "resentimiento o inquietud causados por algo" },
    { palabra: "Fragor", tipo: "m.", definicion: "ruido estruendoso y prolongado" },
    { palabra: "Pávido", tipo: "adj.", definicion: "lleno de pavor o espanto, medroso" },
    { palabra: "Sempiterno", tipo: "adj.", definicion: "algo que durará para siempre o que tiene inicio pero no final" },
    { palabra: "Égida", tipo: "f.", definicion: "protección, amparo o defensa que se brinda a alguien" },
    { palabra: "Prosapia", tipo: "f.", definicion: "linaje noble o ascendencia ilustre de una persona" },
    { palabra: "Conspicuo", tipo: "adj.", definicion: "ilustre, sobresaliente o notable por su importancia" },
    { palabra: "Baladí", tipo: "adj.", definicion: "de poca importancia o sustancia" },
    { palabra: "Mendaz", tipo: "adj.", definicion: "que miente o tiene por costumbre mentir" },
    { palabra: "Pusilánime", tipo: "adj.", definicion: "falto de valor y ánimo para afrontar las cosas, cobarde" },
    { palabra: "Veleidoso", tipo: "adj.", definicion: "inconstante, que cambia de opinión o conducta por capricho" },
    { palabra: "Taimado", tipo: "adj.", definicion: "astuto, disimulado y propenso al engaño" },
    { palabra: "Nimio", tipo: "adj.", definicion: "insignificante, de muy poca importancia" },
    { palabra: "Contumaz", tipo: "adj.", definicion: "obstinado y tenaz en mantener un error o una actitud" },
    { palabra: "Procaz", tipo: "adj.", definicion: "atrevido, desvergonzado o descarado" },
    { palabra: "Añagaza", tipo: "f.", definicion: "artificio o engaño para atraer a alguien con disimulo" },
    { palabra: "Mohíno", tipo: "adj.", definicion: "triste, disgustado o malhumorado" },
    { palabra: "Soslayar", tipo: "tr.", definicion: "esquivar o evitar una dificultad pasando de largo" },
    { palabra: "Cariacontecido", tipo: "adj.", definicion: "que muestra en el rostro pena, sobresalto o preocupación" },
    { palabra: "Deleznable", tipo: "adj.", definicion: "despreciable, de poco valor, o que se rompe con facilidad" },
    { palabra: "Sibilino", tipo: "adj.", definicion: "misterioso, oscuro o con un sentido oculto" },
    { palabra: "Pergeñar", tipo: "tr.", definicion: "disponer o idear algo con cierta habilidad" },
    { palabra: "Fehaciente", tipo: "adj.", definicion: "que da fe o prueba algo de manera indudable" },
    { palabra: "Óbice", tipo: "m.", definicion: "obstáculo o impedimento para algo" },
    { palabra: "Perentorio", tipo: "adj.", definicion: "urgente, que no admite demora ni aplazamiento" },
    { palabra: "Zafio", tipo: "adj.", definicion: "grosero, tosco o falto de modales" },
    { palabra: "Acerbo", tipo: "adj.", definicion: "áspero o cruel en el gusto o en el trato" },
    { palabra: "Bisoño", tipo: "adj.", definicion: "nuevo e inexperto en un oficio o actividad" },
    { palabra: "Melindroso", tipo: "adj.", definicion: "que hace remilgos o se muestra exageradamente delicado" },
    { palabra: "Inefable", tipo: "adj.", definicion: "que no se puede expresar con palabras por lo grande o extraordinario" },
    { palabra: "Perogrullada", tipo: "f.", definicion: "verdad tan sabida que es una tontería decirla" },
    { palabra: "Dislate", tipo: "m.", definicion: "disparate, hecho o dicho sin sentido" },
    { palabra: "Añoranza", tipo: "f.", definicion: "pena de verse ausente de alguien o algo muy querido" },
    { palabra: "Inopia", tipo: "f.", definicion: "pobreza o escasez grande; también estar muy distraído" },
    { palabra: "Palmario", tipo: "adj.", definicion: "claro y evidente, que no deja lugar a dudas" },
    { palabra: "Fútil", tipo: "adj.", definicion: "de poco aprecio o importancia" },
    { palabra: "Lenitivo", tipo: "m.", definicion: "aquello que suaviza o mitiga un sufrimiento" },
    { palabra: "Obnubilar", tipo: "tr.", definicion: "ofuscar o nublar el juicio o la razón" },
    { palabra: "Pingüe", tipo: "adj.", definicion: "abundante, cuantioso o muy fértil" },
    { palabra: "Rutilante", tipo: "adj.", definicion: "que brilla o resplandece con fuerza" },
    { palabra: "Soliviantar", tipo: "tr.", definicion: "alterar los ánimos o incitar a la rebeldía" },
    { palabra: "Inveterado", tipo: "adj.", definicion: "muy arraigado o antiguo por la costumbre" },
    { palabra: "Ladino", tipo: "adj.", definicion: "astuto, sagaz y disimulado" },
    { palabra: "Fárrago", tipo: "m.", definicion: "conjunto de cosas desordenadas o superfluas" },
    { palabra: "Fruición", tipo: "f.", definicion: "goce o placer muy intenso" },
    { palabra: "Apócrifo", tipo: "adj.", definicion: "falso, fingido o no auténtico" },
    { palabra: "Perecedero", tipo: "adj.", definicion: "que ha de acabarse o durar poco" },
    { palabra: "Impío", tipo: "adj.", definicion: "falto de piedad o de religión" },
    { palabra: "Gárrulo", tipo: "adj.", definicion: "que habla mucho y sin sustancia, charlatán" },
    { palabra: "Zascandil", tipo: "m.", definicion: "persona enredadora, bulliciosa y de poco juicio" },
    { palabra: "Camándula", tipo: "f.", definicion: "astucia, hipocresía o doblez" },
    { palabra: "Belitre", tipo: "adj.", definicion: "pícaro, ruin y de viles costumbres" },
    { palabra: "Fatuo", tipo: "adj.", definicion: "lleno de presunción o vanidad ridícula" },
    { palabra: "Lánguido", tipo: "adj.", definicion: "flaco, débil o falto de energía y espíritu" },
    { palabra: "Mácula", tipo: "f.", definicion: "mancha, en especial en la honra o la fama" },
    { palabra: "Nefando", tipo: "adj.", definicion: "tan indigno que no puede nombrarse sin repugnancia" },
    { palabra: "Ominoso", tipo: "adj.", definicion: "de mal agüero, abominable o detestable" },
    { palabra: "Pétreo", tipo: "adj.", definicion: "de piedra, o duro como ella" },
    { palabra: "Quimera", tipo: "f.", definicion: "ilusión o fantasía imposible que se cree real" },
    { palabra: "Rémora", tipo: "f.", definicion: "obstáculo o cosa que detiene o estorba" },
    { palabra: "Taciturno", tipo: "adj.", definicion: "callado, melancólico o de muy pocas palabras" },
    { palabra: "Ufano", tipo: "adj.", definicion: "orgulloso, satisfecho y presumido" },
    { palabra: "Venial", tipo: "adj.", definicion: "leve, dicho de una falta que se comete con facilidad" },
    { palabra: "Yermo", tipo: "adj.", definicion: "despoblado, inhabitado o sin cultivar" },
    { palabra: "Zalamero", tipo: "adj.", definicion: "que demuestra cariño empalagoso para ganarse un favor" },
    { palabra: "Adusto", tipo: "adj.", definicion: "serio, seco y poco afable en el trato" },
    { palabra: "Beocio", tipo: "adj.", definicion: "ignorante, estúpido o rudo" },
    { palabra: "Cejijunto", tipo: "adj.", definicion: "que tiene las cejas muy juntas, o de gesto ceñudo" },
    { palabra: "Dádiva", tipo: "f.", definicion: "cosa que se da gratuitamente, regalo" },
    { palabra: "Enjundia", tipo: "f.", definicion: "sustancia o parte más importante de algo" },
    { palabra: "Falaz", tipo: "adj.", definicion: "engañoso, que atrae con falsas apariencias" },
    { palabra: "Gandul", tipo: "adj.", definicion: "holgazán, que rehúye el trabajo" },
    { palabra: "Hórrido", tipo: "adj.", definicion: "horrendo, que causa horror" },
    { palabra: "Ignaro", tipo: "adj.", definicion: "ignorante, que no tiene noticia de las cosas" },
    { palabra: "Jácara", tipo: "f.", definicion: "relato festivo en verso; también molestia o enfado" },
    { palabra: "Lerdo", tipo: "adj.", definicion: "torpe o lento para comprender o actuar" },
    { palabra: "Mentecato", tipo: "adj.", definicion: "necio, falto de juicio o entendimiento" },
    { palabra: "Prebenda", tipo: "f.", definicion: "empleo o ventaja cómoda y poco trabajosa" }
];

let palabraActual = {};
let juezActual = "";
let respuestasDiccionario = [];

// Palabras concretas y fáciles de dibujar para el Pictionary (nada de adjetivos)
const palabrasPictionary = [
    "espátula", "célula", "casa", "árbol", "sol", "luna", "estrella", "perro", "gato", "pez",
    "pájaro", "serpiente", "elefante", "araña", "flor", "montaña", "nube", "auto", "camión", "avión",
    "barco", "bicicleta", "tren", "cohete", "pizza", "hamburguesa", "helado", "banana", "manzana", "huevo",
    "taza", "botella", "cuchillo", "tenedor", "cuchara", "olla", "silla", "cama", "puerta", "ventana",
    "escalera", "lámpara", "vela", "reloj", "teléfono", "llave", "candado", "martillo", "tijera", "lápiz",
    "libro", "pelota", "guitarra", "tambor", "campana", "sombrero", "zapato", "paraguas", "anteojos", "corazón",
    "ojo", "mano", "diente", "robot", "fantasma", "corona", "ancla", "cactus", "volcán", "faro",
    "puente", "regalo", "globo", "pie", "dado", "gorra", "pala", "hacha", "rueda", "nariz",
    "dinosaurio", "tortuga", "caracol", "mariposa", "abeja", "caballo", "vaca", "chancho", "pollo", "rana",
    "pingüino", "oso", "león", "mono", "jirafa", "ballena", "tiburón", "pulpo", "cangrejo", "naranja",
    "uva", "frutilla", "sandía", "zanahoria", "tomate", "choclo", "mesa", "televisor", "heladera", "moto",
    "helicóptero", "tractor", "piano", "trompeta", "bandera", "mapa", "anillo", "mochila", "linterna", "esqueleto",
    "castillo", "carpa", "arcoíris", "rayo", "diamante", "llama", "pincel", "balde", "pera", "limón",
    "espejo", "peine", "cepillo", "jabón", "inodoro", "ducha", "toalla", "almohada", "semáforo", "buzón",
    "iglú", "pirámide", "escoba", "plancha", "enchufe", "cámara", "teclado", "auriculares", "violín", "saxofón",
    "acordeón", "pecera", "jaula", "hueso", "collar", "brújula", "telescopio", "microscopio", "ladrillo", "tornillo",
    "destornillador", "embudo", "regadera", "maceta", "molino", "cueva", "cascada", "isla", "termómetro", "jeringa",
    "curita", "dardo", "queso", "salchicha", "galleta", "dona", "caramelo", "torta", "barrilete", "hoja", "pou", "otaku", "coca-cola",
    "papa noel", "juez", "barco", "tuco", "espada laser",
];
const normalizarPict = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, '').trim();

// ==========================================
// Estado y banco de TRIVIA
// ==========================================
let mazoTrivia = [];
let preguntaTrivia = null;
let respuestasTrivia = [];
let t0Trivia = 0;
let timerTrivia = null;
let triviaCerrada = false;
const DURACION_TRIVIA = 20; // segundos por pregunta
// Cada pregunta: { p: enunciado, o: [4 opciones], c: índice de la correcta (0-3) }
const preguntasTrivia = [
    { p: "¿Cuál es el río más largo de Sudamérica?", o: ["Paraná", "Amazonas", "Orinoco", "Magdalena"], c: 1 },
    { p: "¿En qué año llegó el hombre a la Luna?", o: ["1965", "1969", "1972", "1958"], c: 1 },
    { p: "¿Cuántos huesos tiene el cuerpo humano adulto?", o: ["206", "180", "250", "152"], c: 0 },
    { p: "¿Quién pintó 'La última cena'?", o: ["Miguel Ángel", "Da Vinci", "Rafael", "Botticelli"], c: 1 },
    { p: "¿Cuál es el planeta más grande del sistema solar?", o: ["Saturno", "Neptuno", "Júpiter", "Urano"], c: 2 },
    { p: "¿En qué país se encuentra Machu Picchu?", o: ["Bolivia", "Perú", "México", "Ecuador"], c: 1 },
    { p: "¿Qué gas respiran principalmente las plantas para la fotosíntesis?", o: ["Oxígeno", "Nitrógeno", "Dióxido de carbono", "Hidrógeno"], c: 2 },
    { p: "¿Cuál es el metal líquido a temperatura ambiente?", o: ["Plomo", "Mercurio", "Hierro", "Zinc"], c: 1 },
    { p: "¿Quién escribió 'Cien años de soledad'?", o: ["Borges", "Cortázar", "García Márquez", "Vargas Llosa"], c: 2 },
    { p: "¿Cuántos jugadores hay en un equipo de fútbol en cancha?", o: ["9", "10", "11", "12"], c: 2 },
    { p: "¿En qué continente está Egipto?", o: ["Asia", "África", "Europa", "Oceanía"], c: 1 },
    { p: "¿Cuál es el océano más grande?", o: ["Atlántico", "Índico", "Ártico", "Pacífico"], c: 3 },
    { p: "¿Qué instrumento mide la temperatura?", o: ["Barómetro", "Termómetro", "Higrómetro", "Anemómetro"], c: 1 },
    { p: "¿Cuál es la capital de Australia?", o: ["Sídney", "Melbourne", "Canberra", "Perth"], c: 2 },
    { p: "¿Cuántos lados tiene un hexágono?", o: ["5", "6", "7", "8"], c: 1 },
    { p: "¿Quién desarrolló la teoría de la relatividad?", o: ["Newton", "Einstein", "Galileo", "Hawking"], c: 1 },
    { p: "¿Cuál es el animal terrestre más rápido?", o: ["León", "Guepardo", "Antílope", "Caballo"], c: 1 },
    { p: "¿En qué año terminó la Segunda Guerra Mundial?", o: ["1943", "1945", "1947", "1950"], c: 1 },
    { p: "¿Qué órgano bombea la sangre?", o: ["Pulmón", "Hígado", "Corazón", "Riñón"], c: 2 },
    { p: "¿Cuál es el idioma más hablado del mundo (nativos)?", o: ["Inglés", "Español", "Chino mandarín", "Hindi"], c: 2 },
    { p: "¿Qué país ganó el Mundial de fútbol 2022?", o: ["Francia", "Brasil", "Argentina", "Croacia"], c: 2 },
    { p: "¿Cuál es el símbolo químico del oro?", o: ["Or", "Au", "Ag", "Go"], c: 1 },
    { p: "¿Cuántos colores tiene el arcoíris?", o: ["5", "6", "7", "8"], c: 2 },
    { p: "¿Quién fue el primer presidente de Argentina?", o: ["San Martín", "Rivadavia", "Belgrano", "Sarmiento"], c: 1 },
    { p: "¿En qué ciudad está la Torre Eiffel?", o: ["Londres", "Roma", "París", "Berlín"], c: 2 },
    { p: "¿Cuál es el hueso más largo del cuerpo?", o: ["Fémur", "Tibia", "Húmero", "Radio"], c: 0 },
    { p: "¿Qué planeta es conocido como el planeta rojo?", o: ["Venus", "Marte", "Júpiter", "Mercurio"], c: 1 },
    { p: "¿Cuántos minutos tiene un partido de fútbol (sin descuento)?", o: ["80", "90", "100", "120"], c: 1 },
    { p: "¿Cuál es la moneda de Japón?", o: ["Yuan", "Won", "Yen", "Ringgit"], c: 2 },
    { p: "¿Qué científica ganó dos premios Nobel?", o: ["Marie Curie", "Rosalind Franklin", "Ada Lovelace", "Jane Goodall"], c: 0 },
    { p: "¿Cuál es el mamífero más grande del mundo?", o: ["Elefante", "Ballena azul", "Jirafa", "Rinoceronte"], c: 1 },
    { p: "¿En qué país nació el tango?", o: ["España", "Argentina", "Italia", "Uruguay"], c: 1 },
    { p: "¿Cuál es el símbolo químico del agua?", o: ["CO2", "H2O", "O2", "NaCl"], c: 1 },
    { p: "¿Qué parte de la planta realiza la fotosíntesis?", o: ["Raíz", "Tallo", "Hoja", "Flor"], c: 2 },
    { p: "¿Quién escribió 'Don Quijote de la Mancha'?", o: ["Lope de Vega", "Cervantes", "Quevedo", "Góngora"], c: 1 },
    { p: "¿Cuál es el país más grande del mundo en superficie?", o: ["China", "Canadá", "Rusia", "EE.UU."], c: 2 },
    { p: "¿Cuántos grados tiene un ángulo recto?", o: ["45", "90", "180", "360"], c: 1 },
    { p: "¿Qué vitamina aporta principalmente el sol?", o: ["Vitamina A", "Vitamina C", "Vitamina D", "Vitamina K"], c: 2 },
    { p: "¿En qué año se hundió el Titanic?", o: ["1905", "1912", "1920", "1898"], c: 1 },
    { p: "¿Cuál es el desierto más grande del mundo?", o: ["Sahara", "Gobi", "Antártico", "Atacama"], c: 2 },
    { p: "¿Qué animal es el 'rey de la selva'?", o: ["Tigre", "León", "Elefante", "Leopardo"], c: 1 },
    { p: "¿Cuántas cuerdas tiene una guitarra clásica?", o: ["4", "5", "6", "7"], c: 2 },
    { p: "¿Cuál es el punto más alto de la Tierra?", o: ["K2", "Everest", "Aconcagua", "Mont Blanc"], c: 1 },
    { p: "¿Qué estudia la biología?", o: ["Los astros", "La vida", "Las rocas", "Los números"], c: 1 },
    { p: "¿Qué selección tiene más Mundiales de fútbol?", o: ["Alemania", "Brasil", "Argentina", "Italia"], c: 1 },
    { p: "¿Cuál es la capital de Japón?", o: ["Osaka", "Kioto", "Tokio", "Nagoya"], c: 2 },
    { p: "¿Cuál es la capital de Italia?", o: ["Milán", "Roma", "Nápoles", "Turín"], c: 1 },
    { p: "¿Cuál es la capital de España?", o: ["Barcelona", "Madrid", "Sevilla", "Valencia"], c: 1 },
    { p: "¿Cuál es la capital de Argentina?", o: ["Córdoba", "Rosario", "Buenos Aires", "Mendoza"], c: 2 },
    { p: "¿Cuántos planetas tiene el sistema solar?", o: ["7", "8", "9", "10"], c: 1 },
    { p: "¿Qué animal pone huevos y a la vez es mamífero?", o: ["Koala", "Ornitorrinco", "Delfín", "Murciélago"], c: 1 },
    { p: "¿Cuál es el símbolo químico del sodio?", o: ["So", "Na", "Sd", "N"], c: 1 },
    { p: "¿Cuántos segundos tiene un minuto?", o: ["30", "60", "100", "120"], c: 1 },
    { p: "¿Quién pintó 'La noche estrellada'?", o: ["Monet", "Van Gogh", "Picasso", "Dalí"], c: 1 },
    { p: "¿En qué país están las pirámides de Giza?", o: ["Irak", "Egipto", "México", "Sudán"], c: 1 },
    { p: "¿Cuál es el continente más poblado?", o: ["África", "Europa", "Asia", "América"], c: 2 },
    { p: "¿Qué órgano filtra la sangre y produce la orina?", o: ["Hígado", "Riñón", "Páncreas", "Bazo"], c: 1 },
    { p: "¿Cuántos días tiene un año bisiesto?", o: ["364", "365", "366", "367"], c: 2 },
    { p: "¿Qué planeta es famoso por sus anillos?", o: ["Marte", "Saturno", "Venus", "Mercurio"], c: 1 },
    { p: "¿Quién escribió 'Romeo y Julieta'?", o: ["Dickens", "Shakespeare", "Molière", "Cervantes"], c: 1 },
    { p: "¿Cuál es la capital de Brasil?", o: ["Río de Janeiro", "São Paulo", "Brasilia", "Salvador"], c: 2 },
    { p: "¿Qué gas necesitamos los humanos para respirar?", o: ["Nitrógeno", "Oxígeno", "Helio", "Hidrógeno"], c: 1 },
    { p: "¿Cuántas patas tiene una araña?", o: ["6", "8", "10", "12"], c: 1 },
    { p: "¿Qué instrumento tiene teclas blancas y negras?", o: ["Violín", "Piano", "Arpa", "Flauta"], c: 1 },
    { p: "¿En qué país está la Casa Rosada?", o: ["Chile", "Uruguay", "Argentina", "Paraguay"], c: 2 },
    { p: "¿Qué científico propuso la teoría de la evolución?", o: ["Mendel", "Darwin", "Pasteur", "Newton"], c: 1 },
    { p: "¿Cuántos lados tiene un triángulo?", o: ["2", "3", "4", "5"], c: 1 },
    { p: "¿Cuál es la estrella más cercana a la Tierra?", o: ["La Luna", "El Sol", "Alfa Centauri", "Sirio"], c: 1 },
    { p: "¿Qué moneda se usa en Estados Unidos?", o: ["Euro", "Dólar", "Libra", "Peso"], c: 1 },
    { p: "¿Cuál es el deporte más popular del mundo?", o: ["Básquet", "Fútbol", "Tenis", "Cricket"], c: 1 },
    { p: "¿Qué órgano produce la insulina?", o: ["Hígado", "Páncreas", "Riñón", "Estómago"], c: 1 },
    { p: "¿De qué color es la clorofila?", o: ["Roja", "Verde", "Azul", "Amarilla"], c: 1 },
    { p: "¿Cómo se llama el hueso de la rodilla?", o: ["Rótula", "Tibia", "Peroné", "Clavícula"], c: 0 },
    { p: "¿Qué planeta está más cerca del Sol?", o: ["Venus", "Mercurio", "Marte", "Tierra"], c: 1 },
    { p: "¿Cuántos jugadores hay en un equipo de básquet en cancha?", o: ["4", "5", "6", "7"], c: 1 },
    { p: "¿Quién lideró la Alemania nazi en la Segunda Guerra?", o: ["Mussolini", "Hitler", "Stalin", "Franco"], c: 1 },
    { p: "¿Cuál es la capital de Inglaterra?", o: ["Mánchester", "Londres", "Liverpool", "Birmingham"], c: 1 },
    { p: "¿Qué fruta es famosa por su potasio?", o: ["Manzana", "Banana", "Pera", "Uva"], c: 1 },
    { p: "¿Dónde viven los canguros en estado salvaje?", o: ["África", "Australia", "India", "Brasil"], c: 1 },
    { p: "¿Cuántos grados tiene una circunferencia completa?", o: ["180", "270", "360", "90"], c: 2 },
    { p: "¿Cuál es el símbolo químico del hierro?", o: ["Hi", "Fe", "Ir", "Fr"], c: 1 },
    { p: "¿Quién pintó el 'Guernica'?", o: ["Dalí", "Picasso", "Miró", "Goya"], c: 1 },
    { p: "¿Cuántos huesos tiene la mano humana?", o: ["14", "20", "27", "33"], c: 2 },
    { p: "¿Qué río pasa por Buenos Aires?", o: ["Paraná", "Río de la Plata", "Uruguay", "Salado"], c: 1 },
    { p: "¿Qué animal es famoso por cambiar de color?", o: ["Iguana", "Camaleón", "Salamandra", "Gecko"], c: 1 },
    { p: "¿Qué idioma se habla en Brasil?", o: ["Español", "Portugués", "Inglés", "Francés"], c: 1 },
    { p: "¿En qué planeta vivimos?", o: ["Marte", "Tierra", "Venus", "Júpiter"], c: 1 },
    { p: "¿Qué vitamina aportan sobre todo las naranjas?", o: ["Vitamina A", "Vitamina C", "Vitamina D", "Vitamina K"], c: 1 },
    { p: "¿Cuántos años tiene un siglo?", o: ["10", "50", "100", "1000"], c: 2 },
    { p: "¿Qué dinosaurio carnívoro era enorme y muy conocido?", o: ["Triceratops", "Tiranosaurio", "Braquiosaurio", "Estegosaurio"], c: 1 },
    { p: "¿Cuál es el punto más profundo del océano?", o: ["Fosa de las Marianas", "Triángulo de las Bermudas", "Fosa de Perú", "Mar Muerto"], c: 0 },
    { p: "¿Qué país tiene forma de bota?", o: ["Grecia", "Italia", "Portugal", "Croacia"], c: 1 },
    { p: "¿Cuántas teclas tiene un piano estándar?", o: ["66", "76", "88", "100"], c: 2 },
    { p: "¿Qué científico descubrió la penicilina?", o: ["Pasteur", "Fleming", "Koch", "Curie"], c: 1 },
    { p: "¿Cuál es el único mamífero que vuela?", o: ["Ardilla voladora", "Murciélago", "Búho", "Colibrí"], c: 1 },
    { p: "¿En qué país nació la pizza?", o: ["Grecia", "Italia", "Francia", "España"], c: 1 },
    { p: "¿Cuántos minutos tiene una hora?", o: ["30", "45", "60", "100"], c: 2 },
    { p: "¿Qué planeta es el más caliente del sistema solar?", o: ["Mercurio", "Venus", "Marte", "Júpiter"], c: 1 },
    { p: "¿Cuál es la capital de México?", o: ["Guadalajara", "Cancún", "Ciudad de México", "Monterrey"], c: 2 },
    { p: "¿Qué metal es el más abundante en la corteza terrestre?", o: ["Hierro", "Aluminio", "Cobre", "Oro"], c: 1 },
    { p: "¿Cuántos corazones tiene un pulpo?", o: ["1", "2", "3", "4"], c: 2 }
];

botonesJuego.forEach(boton => {
    boton.addEventListener('click', () => {
        juegoSeleccionado = boton.getAttribute('data-juego');
        const nombreJuego = boton.querySelector('.texto').innerText;
        
        pantallaSeleccion.classList.add('oculto');
        pantallaLobby.classList.remove('oculto');
        tituloJuego.innerText = `Sala de: ${nombreJuego}`;
        crearSala();
    });
});

function generarPIN() {
    const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let resultado = '';
    for (let i = 0; i < 4; i++) resultado += caracteres.charAt(Math.floor(Math.random() * caracteres.length));
    return resultado;
}

async function crearSala() {
    pinDisplay.innerText = "....";

    try {
        const sala = await crearSalaHost(generarPIN);
        salaPin = sala.pin;
        canalSalaGlobal = sala.canal;
    } catch (err) {
        console.error(err);
        pinDisplay.innerText = "ERROR";
        return;
    }

    pinDisplay.innerText = salaPin;
    const badge = document.getElementById('codigo-sala');
    if (badge) { badge.innerHTML = `<small>SALA</small>${salaPin}`; badge.classList.remove('oculto'); }
    mostrarQRSala(salaPin);
    escucharJugadores();
}

// Genera un QR que lleva a mando.html con el PIN ya cargado, como alternativa
// a escribir el código a mano. Si el QR no puede cargar, no pasa nada: el PIN
// sigue estando visible arriba.
async function mostrarQRSala(pin) {
    const cont = document.getElementById('qr-sala');
    if (!cont) return;
    const url = new URL('mando.html', location.href);
    url.searchParams.set('sala', pin);
    try {
        const { default: QRCode } = await import('https://esm.sh/qrcode@1.5.3');
        const dataUrl = await QRCode.toDataURL(url.href, { width: 200, margin: 2, color: { dark: '#ffffff', light: '#1a1a1a' } });
        cont.innerHTML = `
            <p style="color:#aaa; font-size:0.95rem; margin:0 0 8px 0;">o escaneá para unirte</p>
            <img src="${dataUrl}" alt="QR para unirse" style="width:200px; height:200px; border-radius:12px; background:#1a1a1a; padding:6px;">`;
    } catch (e) {
        console.warn('[QR] no se pudo generar', e);
    }
}

function escucharJugadores() {
    canalSalaGlobal
        .on('broadcast', { event: 'solicitar_unirse' }, (mensaje) => {
            const { nombre, id_temp, token } = mensaje.payload;
            const clave = nombre.toLowerCase();

            // Validación de nombre duplicado (ignorando mayúsculas/minúsculas)
            const nombreExiste = jugadores.some(j => j.toLowerCase() === clave);

            if (nombreExiste) {
                // El nombre ya está: distinguimos "la misma persona reconectando"
                // (mismo token de dispositivo) de "otra persona con el mismo nombre".
                if (tokensPorNombre[clave] && token && tokensPorNombre[clave] !== token) {
                    // Nombre ocupado por OTRA persona -> rechazar para que elija otro
                    canalSalaGlobal.send({ type: 'broadcast', event: 'rechazo_unirse', payload: { id_temp } });
                    return;
                }
                // RECONEXIÓN: lo dejamos volver con su puntaje intacto
                if (token) tokensPorNombre[clave] = token;
                canalSalaGlobal.send({
                    type: 'broadcast',
                    event: 'aceptacion_unirse',
                    payload: { id_temp: id_temp, nombre: nombre }
                });
                // Si era el director (el primero que entró), le devolvemos ese rol
                if (jugadores[0] && jugadores[0].toLowerCase() === clave) {
                    canalSalaGlobal.send({ type: 'broadcast', event: 'asignar_director', payload: { director: jugadores[0] } });
                }
            } else {
                // Si está libre, lo dejamos pasar y le avisamos que entró
                jugadores.push(nombre);
                puntajes[nombre] = 0;
                if (token) tokensPorNombre[clave] = token;
                actualizarPantallaJugadores(nombre);

                canalSalaGlobal.send({
                    type: 'broadcast',
                    event: 'aceptacion_unirse',
                    payload: { id_temp: id_temp, nombre: nombre }
                });

                // Si es el primero en entrar, le damos el rol de Director
                if (jugadores.length === 1) {
                    canalSalaGlobal.send({
                        type: 'broadcast',
                        event: 'asignar_director',
                        payload: { director: nombre }
                    });
                }
            }
        })
        .on('broadcast', { event: 'orden_arrancar' }, () => {
            if (juegoSeleccionado === 'diccionario') iniciarRondaDiccionario();
            else if (juegoSeleccionado === 'pictionary') iniciarRondaPictionary();
            else if (juegoSeleccionado === 'trivia') iniciarRondaTrivia();
            else if (juegoSeleccionado === 'sobrevivi') iniciarRondaSobrevivi();
        })
        .on('broadcast', { event: 'respuesta_trivia' }, (mensaje) => recibirRespuestaTrivia(mensaje.payload))
        .on('broadcast', { event: 'sti_respuesta' }, (m) => stiRecibirRespuesta(m.payload))
        .on('broadcast', { event: 'sti_twist' }, (m) => stiRecibirTwist(m.payload))
        .on('broadcast', { event: 'sti_voto' }, (m) => stiRecibirVoto(m.payload))
        .on('broadcast', { event: 'respuesta_enviada' }, (mensaje) => {
            respuestasDiccionario.push(mensaje.payload);
            const puntos = document.querySelectorAll('.punto:not(.listo)');
            if(puntos.length > 0) puntos[0].classList.add('listo');

            if(respuestasDiccionario.length >= (jugadores.length - 1)) mostrarFaseVotacion();
        })
        .on('broadcast', { event: 'voto_emitido' }, (mensaje) => {
            mostrarResultadoFinal(mensaje.payload);
        })
        /* --- Pictionary --- */
        .on('broadcast', { event: 'pict_trazo' }, (mensaje) => dibujarTrazoPict(mensaje.payload))
        .on('broadcast', { event: 'pict_limpiar' }, () => limpiarLienzoPict())
        .on('broadcast', { event: 'pict_intento' }, (mensaje) => recibirIntentoPict(mensaje.payload))
        .on('broadcast', { event: 'pict_rendirse' }, () => revelarPict(null))
        .subscribe();
}

function actualizarPantallaJugadores(nombre) {
    const div = document.createElement('div');
    div.classList.add('jugador-chip');
    div.innerText = nombre;
    contenedorJugadores.appendChild(div);
}

function formatearTiempo(seg) {
    const m = Math.floor(seg / 60);
    const s = (seg % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function arrancarTimerEscritura() {
    clearInterval(timerEscritura);
    let restante = TIEMPO_ESCRITURA;
    timerEscritura = setInterval(() => {
        restante--;
        const t = document.getElementById('dic-timer-host');
        if (t) {
            t.innerText = formatearTiempo(Math.max(0, restante));
            if (restante <= 10) t.classList.add('poco');
        }
        if (restante <= 0) {
            clearInterval(timerEscritura);
            // Avisamos a los mandos que manden lo que tengan escrito...
            canalSalaGlobal.send({ type: 'broadcast', event: 'tiempo_agotado' });
            // ...y damos una pequeña gracia para que lleguen esos borradores antes de votar
            setTimeout(mostrarFaseVotacion, 1800);
        }
    }, 1000);
}

function elegirPalabra() {
    if (mazoPalabras.length === 0) {
        mazoPalabras = [...palabrasDiccionario].sort(() => Math.random() - 0.5);
        // Que la próxima no sea igual a la última que ya salió
        if (palabraActual && mazoPalabras[mazoPalabras.length - 1] === palabraActual && mazoPalabras.length > 1) {
            mazoPalabras.unshift(mazoPalabras.pop());
        }
    }
    return mazoPalabras.pop();
}

function iniciarRondaDiccionario() {
    palabraActual = elegirPalabra();
    juezActual = jugadores[Math.floor(Math.random() * jugadores.length)];
    respuestasDiccionario = [];
    votacionIniciada = false;

    // Durante el juego sacamos el header "CREAR SALA" de la pantalla grande
    const header = document.querySelector('.header-zark');
    if (header) header.classList.add('oculto');

    canalSalaGlobal.send({
        type: 'broadcast',
        event: 'iniciar_diccionario',
        payload: { palabra: palabraActual.palabra, juez: juezActual, duracion: TIEMPO_ESCRITURA }
    });

    let puntosHTML = '';
    for(let i = 0; i < (jugadores.length - 1); i++){ puntosHTML += '<div class="punto"></div>'; }

    pantallaLobby.innerHTML = `
        <h2 class="subtitulo mb-10" style="color: #e67e22; text-align: center;">Chamuyando...</h2>
        <p style="text-align: center; font-size: 1.4rem; color: #ddd; margin: 0 0 22px 0;">El comelibros es <strong style="color: #fff;">${juezActual}</strong></p>

        <div class="caja-ejemplo">
            <p style="margin: 0 0 6px 0; color: #777; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 1.5px;">Así se ve una definición</p>
            <p style="margin: 0; font-size: 1.15rem; color: #eee;"><strong style="color: #e67e22;">Gaznápiro</strong> <span style="font-style: italic; color: #bbb;">persona tonta, palurda o que se emboba con cualquier cosa</span></p>
        </div>

        <p class="tip-vandalo">¡Inventá tu mentira! como si saliera del diccionario: en minúscula, con comas y sin punto final, así no te cazan.</p>

        <div style="text-align: center;">
            <div id="dic-timer-host" class="timer-chamuyo">${formatearTiempo(TIEMPO_ESCRITURA)}</div>
            <h3 style="color: #aaa; font-size: 1.2rem; margin: 5px 0 0 0;">Esperando mentiras...</h3>
            <div id="contenedor-puntos" class="puntos-container">${puntosHTML}</div>
        </div>
    `;

    arrancarTimerEscritura();
}

function mostrarFaseVotacion() {
    if (votacionIniciada) return; // evita que el timer y "todos respondieron" la disparen dos veces
    votacionIniciada = true;
    clearInterval(timerEscritura);

    // Si nadie chamuyó (ni borradores), el comelibros gana sin votación
    if (respuestasDiccionario.length === 0) {
        mostrarResultadoFinal({ esLaPosta: true, sinChamuyo: true });
        return;
    }

    respuestasDiccionario.push({ jugador: "El Sistema", definicion: palabraActual.definicion, esLaPosta: true });
    respuestasDiccionario.sort(() => Math.random() - 0.5);

    canalSalaGlobal.send({
        type: 'broadcast',
        event: 'fase_votacion',
        payload: { opciones: respuestasDiccionario, juez: juezActual }
    });

    const letras = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    let entradasHTML = '';
    respuestasDiccionario.forEach((resp, index) => {
        const def = (resp.definicion || '').trim().replace(/[.\s]+$/, '');
        entradasHTML += `<div class="entrada-dic"><span class="letra">${letras[index]}.</span>${def}.</div>`;
    });

    pantallaLobby.innerHTML = `
        <h2 class="subtitulo" style="color: #e67e22; margin: 0 0 6px 0; text-align: center;">¿Cuál será la posta?</h2>
        <h1 style="text-align: center; font-family: 'Georgia', serif; color: #fff; font-size: 2.6rem; text-transform: lowercase; margin: 0 0 10px 0; line-height: 1;">${palabraActual.palabra}</h1>
        <p style="text-align: center; color: #ddd; margin: 0 0 20px 0; font-size: 1.3rem;"><strong style="color: #fff;">${juezActual}</strong> tiene que elegir qué significa.</p>
        <div class="pagina-diccionario">${entradasHTML}</div>
    `;
}

function mostrarResultadoFinal(voto) {
    let titulo = "", color = "", subtitulo = "";

    let ganador = "";
    if (voto.esLaPosta) {
        titulo = "EL COMELIBROS SABE"; color = "#2ecc71"; subtitulo = voto.sinChamuyo ? "Nadie se animó a chamuyar, se la regalaron." : "Se nota que sabe."; puntajes[juezActual] += 1; ganador = juezActual;
    } else {
        titulo = "SE COMIÓ EL CHAMUYO"; color = "#e74c3c"; subtitulo = `Picó el anzuelo de <strong>${voto.jugador}</strong>.`; puntajes[voto.jugador] += 1; ganador = voto.jugador;
    }

    let scoreboardHTML = `
        <div style="width: 100%;">
            <p style="margin: 0 0 12px 0; color: #777; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 2px;">Puntajes</p>
            <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 10px;">
                ${Object.entries(puntajes).sort((a, b) => b[1] - a[1]).map(([jug, pts]) => `
                    <div style="display: flex; align-items: center; gap: 8px; background: #222; padding: 10px 18px; border-radius: 12px; border: 2px solid ${jug === ganador ? '#2ecc71' : '#333'};">
                        <span style="font-weight: bold; font-size: 1.1rem;">${jug}</span>
                        <span style="color: #e67e22; font-weight: 900; font-size: 1.15rem;">${pts}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    pantallaLobby.innerHTML = `
        <div style="max-width: 620px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 24px;">
            <div style="text-align: center;">
                <div style="display: inline-block; background: ${color}22; border: 2px solid ${color}; color: ${color}; font-weight: 900; letter-spacing: 1px; padding: 10px 26px; border-radius: 40px; font-size: 1.6rem;">${titulo}</div>
                <p style="color: #ccc; font-size: 1.3rem; margin: 16px 0 0 0;">${subtitulo}</p>
            </div>

            <div style="width: 100%; text-align: center;">
                <p style="margin: 0 0 14px 0; color: #777; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 2px;">La palabra era</p>
                <div class="recorte-diccionario">
                    <span class="headword">${palabraActual.palabra.toUpperCase()}.</span> <span class="pos">${palabraActual.tipo}</span> ${palabraActual.definicion}.
                </div>
            </div>

            ${scoreboardHTML}
        </div>
    `;

    canalSalaGlobal.send({ type: 'broadcast', event: 'fin_de_ronda' });
}

// ==========================================
// PICTIONARY (host)
// ==========================================
function elegirPalabraPict() {
    if (mazoPict.length === 0) {
        mazoPict = [...palabrasPictionary].sort(() => Math.random() - 0.5);
        if (palabraPict && mazoPict[mazoPict.length - 1] === palabraPict && mazoPict.length > 1) mazoPict.unshift(mazoPict.pop());
    }
    return mazoPict.pop();
}

function iniciarRondaPictionary() {
    if (jugadores.length < 2) return; // hace falta quien dibuje y quien adivine
    aciertoPict = false;
    noEsLista = [];
    turnoDibujante = (turnoDibujante + 1) % jugadores.length;
    dibujanteActual = jugadores[turnoDibujante];
    palabraPict = elegirPalabraPict();

    canalSalaGlobal.send({ type: 'broadcast', event: 'pict_ronda', payload: { dibujante: dibujanteActual, palabra: palabraPict } });

    pantallaLobby.innerHTML = `
        <p style="text-align: center; font-size: 1.6rem; margin: 0 0 15px 0; font-weight: bold;">
            <span class="material-symbols-outlined" style="vertical-align: middle; color: #775adf;">draw</span>
            <strong style="color: #fff;">${dibujanteActual}</strong> está dibujando...
        </p>
        <div class="zona-lienzo">
            <canvas id="lienzo-host" width="800" height="600"></canvas>
            <div class="caja-noes">
                <div class="noes-titulo">No es...</div>
                <div id="noes-lista" class="noes-lista"></div>
            </div>
        </div>
    `;
    lienzoHostPict = document.getElementById('lienzo-host');
    ctxHostPict = lienzoHostPict.getContext('2d');
    limpiarLienzoPict();
}

function limpiarLienzoPict() {
    if (!ctxHostPict) return;
    ctxHostPict.fillStyle = '#ffffff';
    ctxHostPict.fillRect(0, 0, lienzoHostPict.width, lienzoHostPict.height);
}

function dibujarTrazoPict(d) {
    if (!ctxHostPict || !d) return;
    ctxHostPict.strokeStyle = d.color || '#111';
    ctxHostPict.lineWidth = Math.max(1, (d.grosor || 0.012) * lienzoHostPict.width);
    ctxHostPict.lineCap = 'round';
    ctxHostPict.lineJoin = 'round';
    ctxHostPict.beginPath();
    ctxHostPict.moveTo(d.x0 * lienzoHostPict.width, d.y0 * lienzoHostPict.height);
    ctxHostPict.lineTo(d.x1 * lienzoHostPict.width, d.y1 * lienzoHostPict.height);
    ctxHostPict.stroke();
}

function renderNoEs() {
    const cont = document.getElementById('noes-lista');
    if (!cont) return;
    cont.innerHTML = noEsLista.map(t => `<span class="noes-chip">${t}</span>`).join('');
}

function recibirIntentoPict({ jugador, texto }) {
    if (aciertoPict || jugador === dibujanteActual) return;
    if (normalizarPict(texto) === normalizarPict(palabraPict)) {
        aciertoPict = true;
        puntajes[jugador] = (puntajes[jugador] || 0) + 1;
        puntajes[dibujanteActual] = (puntajes[dibujanteActual] || 0) + 1; // premio para el dibujante
        canalSalaGlobal.send({ type: 'broadcast', event: 'pict_acierto', payload: { ganador: jugador, dibujante: dibujanteActual, palabra: palabraPict } });
        revelarPict(jugador);
    } else {
        const t = (texto || '').trim();
        if (t && !noEsLista.some(x => normalizarPict(x) === normalizarPict(t))) {
            noEsLista.push(t);
            renderNoEs();
        }
        canalSalaGlobal.send({ type: 'broadcast', event: 'pict_fallo', payload: { jugador } });
    }
}

function revelarPict(ganador) {
    aciertoPict = true;
    const titulo = ganador ? `¡${ganador} la sacó!` : 'Nadie la adivinó';
    const color = ganador ? '#2ecc71' : '#e74c3c';
    const scoreboardHTML = `
        <div style="width: 100%;">
            <p style="margin: 0 0 12px 0; color: #777; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 2px; text-align: center;">Puntajes</p>
            <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 10px;">
                ${Object.entries(puntajes).sort((a, b) => b[1] - a[1]).map(([jug, pts]) => `
                    <div style="display: flex; align-items: center; gap: 8px; background: #222; padding: 10px 18px; border-radius: 12px; border: 2px solid ${jug === ganador ? '#2ecc71' : '#333'};">
                        <span style="font-weight: bold; font-size: 1.1rem;">${jug}</span>
                        <span style="color: #775adf; font-weight: 900; font-size: 1.15rem;">${pts}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    pantallaLobby.innerHTML = `
        <div style="max-width: 620px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 24px;">
            <h1 style="font-size: 3rem; margin: 0; color: ${color}; text-align: center;">${titulo}</h1>
            <div style="width: 100%; text-align: center;">
                <p style="margin: 0 0 14px 0; color: #777; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 2px;">Era</p>
                <div class="recorte-diccionario"><span class="headword">${(palabraPict || '').toUpperCase()}</span></div>
            </div>
            ${scoreboardHTML}
        </div>
    `;
    canalSalaGlobal.send({ type: 'broadcast', event: 'fin_de_ronda' });
}

// ==========================================
// TRIVIA (host)
// ==========================================
function elegirPreguntaTrivia() {
    if (mazoTrivia.length === 0) {
        mazoTrivia = [...preguntasTrivia].sort(() => Math.random() - 0.5);
        if (preguntaTrivia && mazoTrivia[mazoTrivia.length - 1] === preguntaTrivia && mazoTrivia.length > 1) mazoTrivia.unshift(mazoTrivia.pop());
    }
    return mazoTrivia.pop();
}

function iniciarRondaTrivia() {
    preguntaTrivia = elegirPreguntaTrivia();
    respuestasTrivia = [];
    triviaCerrada = false;

    const header = document.querySelector('.header-zark');
    if (header) header.classList.add('oculto');

    canalSalaGlobal.send({
        type: 'broadcast',
        event: 'iniciar_trivia',
        payload: { pregunta: preguntaTrivia.p, opciones: preguntaTrivia.o, duracion: DURACION_TRIVIA }
    });
    t0Trivia = Date.now();

    const letras = ['A', 'B', 'C', 'D'];
    const colores = ['#e74c3c', '#2e86de', '#f1c40f', '#2ecc71'];
    const opcionesHTML = preguntaTrivia.o.map((op, i) => `
        <div style="display:flex; align-items:center; gap:14px; background:#1a1a1a; border:2px solid ${colores[i]}; border-radius:14px; padding:16px 20px;">
            <span style="background:${colores[i]}; color:#111; font-weight:900; width:42px; height:42px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:1.4rem;">${letras[i]}</span>
            <span style="font-size:1.4rem; color:#fff;">${op}</span>
        </div>`).join('');

    let puntosHTML = '';
    for (let i = 0; i < jugadores.length; i++) puntosHTML += '<div class="punto"></div>';

    pantallaLobby.innerHTML = `
        <div style="max-width:720px; margin:0 auto;">
            <h2 class="subtitulo mb-10" style="color:#775adf; text-align:center;">Trivia</h2>
            <p style="text-align:center; font-size:1.9rem; color:#fff; margin:0 0 22px 0; line-height:1.25;">${preguntaTrivia.p}</p>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">${opcionesHTML}</div>
            <div style="text-align:center; margin-top:22px;">
                <div id="trivia-timer-host" class="timer-chamuyo">${formatearTiempo(DURACION_TRIVIA)}</div>
                <div id="contenedor-puntos" class="puntos-container">${puntosHTML}</div>
            </div>
        </div>`;

    arrancarTimerTrivia();
}

function arrancarTimerTrivia() {
    clearInterval(timerTrivia);
    let restante = DURACION_TRIVIA;
    timerTrivia = setInterval(() => {
        restante--;
        const t = document.getElementById('trivia-timer-host');
        if (t) {
            t.innerText = formatearTiempo(Math.max(0, restante));
            if (restante <= 5) t.classList.add('poco');
        }
        if (restante <= 0) { clearInterval(timerTrivia); cerrarTrivia(); }
    }, 1000);
}

function recibirRespuestaTrivia({ jugador, opcion }) {
    if (triviaCerrada) return;
    if (respuestasTrivia.some(r => r.jugador === jugador)) return; // una sola respuesta por persona
    const elapsed = Date.now() - t0Trivia;
    respuestasTrivia.push({ jugador, opcion, elapsed });

    const puntos = document.querySelectorAll('.punto:not(.listo)');
    if (puntos.length > 0) puntos[0].classList.add('listo');

    if (respuestasTrivia.length >= jugadores.length) cerrarTrivia();
}

function cerrarTrivia() {
    if (triviaCerrada) return;
    triviaCerrada = true;
    clearInterval(timerTrivia);

    const correcta = preguntaTrivia.c;
    const maxMs = DURACION_TRIVIA * 1000;

    respuestasTrivia.forEach(r => {
        if (r.opcion === correcta) {
            const fraccion = Math.max(0, (maxMs - r.elapsed) / maxMs);
            puntajes[r.jugador] = (puntajes[r.jugador] || 0) + 500 + Math.round(500 * fraccion);
        }
    });

    canalSalaGlobal.send({ type: 'broadcast', event: 'resultado_trivia', payload: { correcta } });

    const letras = ['A', 'B', 'C', 'D'];
    const colores = ['#e74c3c', '#2e86de', '#f1c40f', '#2ecc71'];
    const scoreboardHTML = `
        <div style="width:100%;">
            <p style="margin:0 0 12px 0; color:#777; font-size:0.8rem; text-transform:uppercase; letter-spacing:2px; text-align:center;">Puntajes</p>
            <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:10px;">
                ${Object.entries(puntajes).sort((a, b) => b[1] - a[1]).map(([jug, pts]) => `
                    <div style="display:flex; align-items:center; gap:8px; background:#222; padding:10px 18px; border-radius:12px; border:2px solid #333;">
                        <span style="font-weight:bold; font-size:1.1rem;">${jug}</span>
                        <span style="color:#775adf; font-weight:900; font-size:1.15rem;">${pts}</span>
                    </div>`).join('')}
            </div>
        </div>`;

    pantallaLobby.innerHTML = `
        <div style="max-width:620px; margin:0 auto; display:flex; flex-direction:column; align-items:center; gap:24px;">
            <h1 style="font-size:2.4rem; margin:0; color:#2ecc71; text-align:center;">Respuesta correcta</h1>
            <div style="display:flex; align-items:center; gap:14px; background:#1a1a1a; border:3px solid #2ecc71; border-radius:14px; padding:18px 26px;">
                <span style="background:#2ecc71; color:#111; font-weight:900; width:46px; height:46px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:1.5rem;">${letras[correcta]}</span>
                <span style="font-size:1.7rem; color:#fff;">${preguntaTrivia.o[correcta]}</span>
            </div>
            ${scoreboardHTML}
        </div>`;

    canalSalaGlobal.send({ type: 'broadcast', event: 'fin_de_ronda' });
}

// ==========================================
// SOBREVIVÍ AL INTERNET (host)
// ==========================================
const STI_T_RESPONDER = 75;   // seg para contestar la consigna
const STI_T_TERGIVERSAR = 75; // seg para tergiversar
const STI_T_VOTAR = 30;       // seg para votar

let stiFase = '';             // 'responder' | 'tergiversar' | 'votar'
let stiTimer = null;
let stiMazoPrompts = [];
let stiPromptDe = {};         // nombre -> {q, ej}
let stiRespuestas = {};       // nombre -> texto
let stiAsignaciones = [];     // [{autor, respuesta, twister, temaId}]
let stiTwists = {};           // twister -> texto
let stiPosts = [];            // [{id, autor, color, respuesta, temaId, twist, twister}]
let stiVotos = {};            // postId -> cantidad
let stiYaVoto = {};           // nombre -> true

function stiColorDe(nombre) {
    const i = jugadores.indexOf(nombre);
    return colorPorIndice(i < 0 ? 0 : i);
}

function stiElegirPrompts(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
        if (stiMazoPrompts.length === 0) stiMazoPrompts = [...STI_PROMPTS].sort(() => Math.random() - 0.5);
        out.push(stiMazoPrompts.pop());
    }
    return out;
}

function stiFormatTimer(seg) { return `0:${String(Math.max(0, seg)).padStart(2, '0')}`; }

function stiArrancarTimer(total, idEl, alTerminar) {
    clearInterval(stiTimer);
    let restante = total;
    stiTimer = setInterval(() => {
        restante--;
        const t = document.getElementById(idEl);
        if (t) { t.innerText = stiFormatTimer(restante); if (restante <= 10) t.classList.add('poco'); }
        if (restante <= 0) { clearInterval(stiTimer); alTerminar(); }
    }, 1000);
}

function stiWin(titulo, cuerpoHTML) {
    return `<div class="sti-win sti-xp" style="max-width:720px; margin:0 auto;">
        <div class="sti-bar"><span class="sti-fav" style="background:#2ecc71;"></span><span>${stiEsc(titulo)}</span>
            <span class="sti-bbtns"><span class="sti-bbtn">_</span><span class="sti-bbtn">□</span><span class="sti-bbtn x">×</span></span>
        </div>
        <div class="sti-body" style="padding:22px;">${cuerpoHTML}</div>
    </div>`;
}

function stiDots(cuantos) {
    let h = '';
    for (let i = 0; i < cuantos; i++) h += '<div class="sti-dot"></div>';
    return `<div class="sti-dots" id="sti-dots">${h}</div>`;
}
function stiMarcarDot() {
    const libres = document.querySelectorAll('#sti-dots .sti-dot:not(.ok)');
    if (libres.length > 0) libres[0].classList.add('ok');
}

// ---------- FASE 1: RESPONDER ----------
function iniciarRondaSobrevivi() {
    inyectarEstilosSTI();
    if (jugadores.length < 3) {
        pantallaLobby.innerHTML = stiWin('Sobreviví al Internet', `
            <p style="font-size:1.4rem; text-align:center; margin:0;">Para este juego hacen falta <b>al menos 3 jugadores</b>.</p>
            <p style="text-align:center; color:#777; margin:14px 0 0 0;">Que entren más al celu y volvé a arrancar.</p>`);
        canalSalaGlobal.send({ type: 'broadcast', event: 'fin_de_ronda' });
        return;
    }

    const header = document.querySelector('.header-zark');
    if (header) header.classList.add('oculto');

    stiFase = 'responder';
    stiRespuestas = {};
    stiPromptDe = {};
    const prompts = stiElegirPrompts(jugadores.length);
    jugadores.forEach((nombre, i) => { stiPromptDe[nombre] = prompts[i]; });

    const mapa = {};
    jugadores.forEach(n => { mapa[n] = { q: stiPromptDe[n].q }; });

    canalSalaGlobal.send({
        type: 'broadcast', event: 'sti_responder',
        payload: { prompts: mapa, duracion: STI_T_RESPONDER }
    });

    pantallaLobby.innerHTML = stiWin('Sobreviví al Internet — Ronda 1: Respondé', `
        <p style="font-size:1.5rem; text-align:center; margin:0 0 6px 0;">Cada uno tiene una consigna en su celular.</p>
        <p style="text-align:center; color:#555; margin:0;">Contestá con una frase corta y honesta.</p>
        <div style="text-align:center; margin-top:18px;"><div id="sti-timer" class="timer-chamuyo" style="color:#1f5fd8;">${stiFormatTimer(STI_T_RESPONDER)}</div>${stiDots(jugadores.length)}</div>`);

    stiArrancarTimer(STI_T_RESPONDER, 'sti-timer', stiCerrarResponder);
}

function stiRecibirRespuesta({ jugador, texto }) {
    if (stiFase !== 'responder') return;
    if (stiRespuestas[jugador] !== undefined) return;
    stiRespuestas[jugador] = (texto || '').trim();
    stiMarcarDot();
    if (Object.keys(stiRespuestas).length >= jugadores.length) stiCerrarResponder();
}

function stiCerrarResponder() {
    if (stiFase !== 'responder') return;
    clearInterval(stiTimer);
    // Rellenamos a los que no contestaron con el ejemplo de su consigna
    jugadores.forEach(n => {
        if (!stiRespuestas[n]) stiRespuestas[n] = (stiPromptDe[n] && stiPromptDe[n].ej) || 'no dije nada';
    });
    stiArrancarTergiversar();
}

// ---------- FASE 2: TERGIVERSAR ----------
function stiArrancarTergiversar() {
    stiFase = 'tergiversar';
    stiTwists = {};

    // Cada respuesta se la damos a OTRO jugador (nadie tergiversa la suya)
    const orden = [...jugadores].sort(() => Math.random() - 0.5);
    const n = orden.length;
    stiAsignaciones = orden.map((autor, i) => ({
        autor,
        respuesta: stiRespuestas[autor],
        twister: orden[(i + 1) % n],
        temaId: temaAleatorio().id
    }));

    const mapa = {};
    stiAsignaciones.forEach(a => { mapa[a.twister] = { respuesta: a.respuesta, temaId: a.temaId }; });

    canalSalaGlobal.send({
        type: 'broadcast', event: 'sti_tergiversar',
        payload: { asignaciones: mapa, duracion: STI_T_TERGIVERSAR }
    });

    pantallaLobby.innerHTML = stiWin('Ronda 2: Mandá al frente', `
        <p style="font-size:1.5rem; text-align:center; margin:0 0 6px 0;">A cada uno le llegó la respuesta de otro.</p>
        <p style="text-align:center; color:#555; margin:0;">Inventá el contexto de internet que lo deje peor parado.</p>
        <div style="text-align:center; margin-top:18px;"><div id="sti-timer" class="timer-chamuyo" style="color:#1f5fd8;">${stiFormatTimer(STI_T_TERGIVERSAR)}</div>${stiDots(jugadores.length)}</div>`);

    stiArrancarTimer(STI_T_TERGIVERSAR, 'sti-timer', stiCerrarTergiversar);
}

function stiRecibirTwist({ jugador, texto }) {
    if (stiFase !== 'tergiversar') return;
    if (stiTwists[jugador] !== undefined) return;
    stiTwists[jugador] = (texto || '').trim();
    stiMarcarDot();
    if (Object.keys(stiTwists).length >= jugadores.length) stiCerrarTergiversar();
}

function stiCerrarTergiversar() {
    if (stiFase !== 'tergiversar') return;
    clearInterval(stiTimer);

    stiPosts = stiAsignaciones.map((a, idx) => {
        let twist = stiTwists[a.twister];
        if (!twist) {
            const t = temaPorId(a.temaId);
            twist = t.ejemplos[Math.floor(Math.random() * t.ejemplos.length)];
        }
        return {
            id: 'p' + idx, autor: a.autor, color: stiColorDe(a.autor),
            respuesta: a.respuesta, temaId: a.temaId, twist, twister: a.twister
        };
    });

    stiArrancarVotar();
}

// ---------- FASE 3: VOTAR ----------
function stiArrancarVotar() {
    stiFase = 'votar';
    stiVotos = {};
    stiYaVoto = {};
    stiPosts.forEach(p => { stiVotos[p.id] = 0; });

    // A los celulares les mandamos los posts (sin revelar quién tergiversó)
    const paraMando = stiPosts.map(p => ({ id: p.id, autor: p.autor, color: p.color, respuesta: p.respuesta, temaId: p.temaId, twist: p.twist, twister: p.twister }));
    canalSalaGlobal.send({
        type: 'broadcast', event: 'sti_votar',
        payload: { posts: paraMando, duracion: STI_T_VOTAR }
    });

    const grid = stiPosts.map((p, i) => `
        <div class="sti-cartel"><div class="sti-num">${i + 1}</div>${postHTML(p)}</div>`).join('');

    pantallaLobby.innerHTML = `
        <div class="sti-xp" style="max-width:1000px; margin:0 auto;">
            <h2 class="sti-xptitulo" style="text-align:center; margin:0 0 4px 0; font-size:1.8rem;">Ronda 3: A votar</h2>
            <p style="text-align:center; color:#aaa; margin:0 0 14px 0;">Votá en tu celu el que más te hizo reír.</p>
            <div style="text-align:center; margin-bottom:16px;"><span id="sti-timer" class="timer-chamuyo" style="color:#775adf;">${stiFormatTimer(STI_T_VOTAR)}</span></div>
            <div class="sti-grid">${grid}</div>
        </div>`;

    stiArrancarTimer(STI_T_VOTAR, 'sti-timer', stiCerrarVotar);
}

function stiRecibirVoto({ jugador, postId }) {
    if (stiFase !== 'votar') return;
    if (stiYaVoto[jugador]) return;
    if (stiVotos[postId] === undefined) return;
    stiYaVoto[jugador] = true;
    stiVotos[postId]++;
    if (Object.keys(stiYaVoto).length >= jugadores.length) stiCerrarVotar();
}

function stiCerrarVotar() {
    if (stiFase !== 'votar') return;
    stiFase = 'resultado';
    clearInterval(stiTimer);

    // Los likes se los lleva el que tergiversó
    stiPosts.forEach(p => {
        const v = stiVotos[p.id] || 0;
        if (v > 0) puntajes[p.twister] = (puntajes[p.twister] || 0) + v * 100;
    });

    const ordenados = [...stiPosts].sort((a, b) => (stiVotos[b.id] || 0) - (stiVotos[a.id] || 0));
    const ganador = ordenados[0];
    const maxVotos = ganador ? (stiVotos[ganador.id] || 0) : 0;

    canalSalaGlobal.send({ type: 'broadcast', event: 'sti_resultado' });

    const ranking = Object.entries(puntajes).sort((a, b) => b[1] - a[1]);
    const filasHTML = ranking.map(([jug, pts], i) => `
        <div class="sti-list-row ${ganador && jug === ganador.twister && maxVotos > 0 ? 'lider' : ''}">
            <span><span class="sti-pos">${i + 1}º</span>${stiEsc(jug)}</span>
            <span class="sti-pts">${pts}</span>
        </div>`).join('');

    let topHTML = '';
    if (ganador && maxVotos > 0) {
        topHTML = `
            <p style="text-align:center; color:#333; margin:0 0 10px 0; font-size:0.95rem;">El post más votado (${maxVotos} ${maxVotos === 1 ? 'voto' : 'votos'}) lo armó <b>${stiEsc(ganador.twister)}</b></p>
            <div style="max-width:420px; margin:0 auto;">${postHTML(ganador)}</div>`;
    } else {
        topHTML = `<p style="text-align:center; color:#333;">Esta vez no votó nadie.</p>`;
    }

    pantallaLobby.innerHTML = `
        <div class="sti-desk sti-xp">
            <div class="sti-dialog" style="max-width:760px; margin:0 auto;">
                <div class="sti-bar"><span class="sti-fav" style="background:#2ecc71;"></span><span>Resultados de la ronda</span>
                    <span class="sti-bbtns"><span class="sti-bbtn">_</span><span class="sti-bbtn">□</span><span class="sti-bbtn x">×</span></span>
                </div>
                <div class="sti-dialog-body">
                    ${topHTML}
                    <div style="height:14px;"></div>
                    <div style="font-weight:bold; color:#333; margin-bottom:6px; font-size:0.9rem;">Puntajes</div>
                    <div class="sti-list">${filasHTML}</div>
                </div>
            </div>
            ${stiTaskbarHTML()}
        </div>`;

    canalSalaGlobal.send({ type: 'broadcast', event: 'fin_de_ronda' });
}

// Limpieza automática: liberamos el PIN en el servidor de PeerJS
function destruirSala() {
    if (canalSalaGlobal) {
        canalSalaGlobal.cerrar();
        canalSalaGlobal = null;
        salaPin = "";
    }
}
window.addEventListener('beforeunload', destruirSala);
window.addEventListener('pagehide', destruirSala);