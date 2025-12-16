const socket = io(); // Conexión automática
let codigoActual = null;
let esHost = false;

// Elementos DOM
const pantallas = {
    login: document.getElementById('pantalla-login'),
    lobby: document.getElementById('pantalla-lobby'),
    juego: document.getElementById('pantalla-juego')
};

function cambiarPantalla(nombrePantalla) {
    Object.values(pantallas).forEach(p => p.classList.remove('active'));
    pantallas[nombrePantalla].classList.add('active');
}

function crearSala() {
    const nombre = document.getElementById("nombre").value;
    if(!nombre) return alert("¡Ponte un nombre!");
    socket.emit("crearSala", { nombre });
}

function unirseSala() {
    const nombre = document.getElementById("nombre").value;
    const codigo = document.getElementById("codigoInput").value.toUpperCase();
    if(!nombre || !codigo) return alert("Nombre y código requeridos");
    
    codigoActual = codigo;
    socket.emit("unirseSala", { codigo, nombre });
}

function iniciarJuego() {
    const impostores = document.getElementById("cantidadImpostores").value;
    // Capturamos la categoría seleccionada
    const categoria = document.getElementById("categoriaSelect").value;
    
    // Enviamos código, cantidad de impostores y categoría
    socket.emit("iniciarJuego", { codigo: codigoActual, impostores, categoria });
}

// --- EVENTOS DEL SOCKET ---

socket.on("salaCreada", (data) => {
    codigoActual = data.codigo;
    esHost = data.esHost;
    document.getElementById("codigoSalaDisplay").innerText = "CÓDIGO: " + data.codigo;
    
    // Mostrar controles solo al host
    document.getElementById("controlesHost").style.display = "block";
    document.getElementById("esperandoHostMsg").style.display = "none";
    
    cambiarPantalla('lobby');
});

socket.on("salaUnida", (codigo) => {
    codigoActual = codigo;
    document.getElementById("codigoSalaDisplay").innerText = "CÓDIGO: " + codigo;
    document.getElementById("controlesHost").style.display = "none";
    document.getElementById("esperandoHostMsg").style.display = "block";
    cambiarPantalla('lobby');
});

socket.on("jugadores", (lista) => {
    const ul = document.getElementById("listaJugadores");
    ul.innerHTML = "";
    lista.forEach(player => {
        const li = document.createElement("li");
        li.innerText = player.nombre + (player.id === socket.id ? " (Tú)" : "");
        ul.appendChild(li);
    });
});

socket.on("error", (msg) => {
    document.getElementById("error-msg").innerText = msg;
    setTimeout(() => document.getElementById("error-msg").innerText = "", 3000);
});

socket.on("juegoIniciado", () => {
    cambiarPantalla('juego');
});

socket.on("rol", (data) => {
    const icono = document.getElementById("icono-rol");
    const titulo = document.getElementById("titulo-rol");
    const secreto = document.getElementById("secreto-box");

    if (data.tipo === "impostor") {
        icono.innerText = "🔪";
        titulo.innerText = "ERES EL IMPOSTOR";
        titulo.style.color = "#ff4d4d";
        secreto.innerText = "SOLO MIENTE";
        secreto.classList.add("impostor-style");
    } else {
        icono.innerText = "🤫";
        titulo.innerText = "ERES CIVIL";
        titulo.style.color = "#4dff4d";
        secreto.innerText = data.palabra.toUpperCase();
        secreto.classList.remove("impostor-style");
    }
});