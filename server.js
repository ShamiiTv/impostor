const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, "public")));

const rooms = {};

// --- LISTAS DE CATEGORÍAS (30+ palabras cada una) ---
const categorias = {
    famosos: [
        "Shakira", "Lionel Messi", "Cristiano Ronaldo", "Elon Musk", "Michael Jackson",
        "Donald Trump", "Will Smith", "Tom Cruise", "Marilyn Monroe", "Bad Bunny",
        "Taylor Swift", "Kylie Jenner", "Dwayne The Rock", "Leonardo DiCaprio", "Brad Pitt",
        "Beyoncé", "Justin Bieber", "Eminem", "Bill Gates", "Mark Zuckerberg",
        "Papa Francisco", "Reina Isabel II", "Harry Potter", "Batman", "Spiderman",
        "Joker", "Darth Vader", "Bob Esponja", "Goku", "Mickey Mouse",
        "Karol G", "Daddy Yankee", "Johnny Depp", "Angelina Jolie", "Rosalía"
    ],
    peliculas: [
        "Titanic", "Avatar", "El Padrino", "Star Wars", "Jurassic Park",
        "Avengers", "El Rey León", "Harry Potter", "Matrix", "Forrest Gump",
        "Shrek", "Toy Story", "Frozen", "Coco", "Joker",
        "Terminator", "Rocky", "Volver al Futuro", "Indiana Jones", "Piratas del Caribe",
        "El Señor de los Anillos", "Rápido y Furioso", "Spiderman", "Batman", "Superman",
        "Barbie", "Oppenheimer", "Intensamente", "Mi Villano Favorito", "Los Increíbles",
        "Buscando a Nemo", "Cars", "Up", "Soul", "Gladiador"
    ],
    futbolistas: [
        "Lionel Messi", "Cristiano Ronaldo", "Neymar", "Mbappé", "Haaland",
        "Pelé", "Maradona", "Ronaldinho", "Zidane", "Beckham",
        "Iniesta", "Xavi", "Sergio Ramos", "Piqué", "Luis Suárez",
        "Lewandowski", "Modric", "Benzema", "Vinicius Jr", "Salah",
        "Harry Kane", "De Bruyne", "Courtois", "Dibu Martínez", "Alexis Sánchez",
        "Arturo Vidal", "Claudio Bravo", "James Rodríguez", "Keylor Navas", "Chicharito",
        "Griezmann", "Dybala", "Julián Álvarez", "Kun Agüero", "Ibrahimovic"
    ],
    videojuegos: [
        "Mario Bros", "Minecraft", "Fortnite", "GTA V", "Call of Duty",
        "FIFA", "League of Legends", "Pokemon", "Zelda", "God of War",
        "Among Us", "Clash Royale", "Free Fire", "Roblox", "Pacman",
        "Tetris", "Sonic", "Street Fighter", "Mortal Kombat", "Resident Evil",
        "The Last of Us", "Red Dead Redemption", "Cyberpunk", "Valorant", "Overwatch",
        "Halo", "Gran Turismo", "Candy Crush", "Angry Birds", "Plantas vs Zombies",
        "Rocket League", "Brawl Stars", "Genshin Impact", "Elden Ring", "Silent Hill"
    ]
};

function generarCodigo() {
    return Math.random().toString(36).substring(2, 6).toUpperCase();
}

io.on("connection", (socket) => {
    
    socket.on("crearSala", ({ nombre }) => {
        const codigo = generarCodigo();
        rooms[codigo] = {
            host: socket.id,
            players: [{ id: socket.id, nombre, role: null }],
            started: false
        };
        socket.join(codigo);
        socket.emit("salaCreada", { codigo, esHost: true });
        io.to(codigo).emit("jugadores", rooms[codigo].players);
    });

    socket.on("unirseSala", ({ codigo, nombre }) => {
        const sala = rooms[codigo];
        if (!sala) {
            socket.emit("error", "La sala no existe");
            return;
        }
        if (sala.started) {
            socket.emit("error", "El juego ya comenzó");
            return;
        }
        if (sala.players.length >= 10) {
            socket.emit("error", "Sala llena");
            return;
        }

        sala.players.push({ id: socket.id, nombre, role: null });
        socket.join(codigo);
        socket.emit("salaUnida", codigo);
        io.to(codigo).emit("jugadores", sala.players);
    });

    socket.on("iniciarJuego", ({ codigo, impostores, categoria }) => {
        const sala = rooms[codigo];
        if (!sala) return;
        
        sala.started = true;
        
        // 1. Seleccionar la lista según la categoría
        const listaSeleccionada = categorias[categoria] || categorias['famosos'];
        // 2. Elegir palabra al azar
        const palabra = listaSeleccionada[Math.floor(Math.random() * listaSeleccionada.length)];

        // Mezclar jugadores
        const jugadores = [...sala.players].sort(() => Math.random() - 0.5);

        // Asignar roles
        jugadores.forEach((jugador, index) => {
            let dataEnviar;
            if (index < impostores) {
                dataEnviar = { tipo: "impostor" };
            } else {
                dataEnviar = { tipo: "civil", palabra };
            }
            io.to(jugador.id).emit("rol", dataEnviar);
        });
        
        io.to(codigo).emit("juegoIniciado");
    });

    socket.on("disconnect", () => {
        for (const codigo in rooms) {
            let sala = rooms[codigo];
            const jugadorRemovido = sala.players.find(p => p.id === socket.id);
            
            if (jugadorRemovido) {
                sala.players = sala.players.filter(p => p.id !== socket.id);
                io.to(codigo).emit("jugadores", sala.players);
                
                if (sala.players.length === 0) {
                    delete rooms[codigo];
                }
            }
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));