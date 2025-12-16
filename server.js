const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Servir archivos estáticos (HTML, CSS, JS) desde la carpeta "public"
app.use(express.static(path.join(__dirname, "public")));

const rooms = {};
const palabras = [
    "Pizza", "Hospital", "Playa", "Escuela", "Avión", 
    "Cine", "Restaurante", "Parque", "Cementerio", "Circo",
    "Banco", "Hotel", "Supermercado", "Gimnasio", "Biblioteca"
];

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
        // Notificamos a quien se une el código de la sala
        socket.emit("salaUnida", codigo);
        io.to(codigo).emit("jugadores", sala.players);
    });

    socket.on("iniciarJuego", ({ codigo, impostores }) => {
        const sala = rooms[codigo];
        if (!sala) return;
        
        sala.started = true;
        const palabra = palabras[Math.floor(Math.random() * palabras.length)];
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
        
        // Avisar a todos que el juego inició para cambiar la pantalla
        io.to(codigo).emit("juegoIniciado");
    });

    socket.on("disconnect", () => {
        for (const codigo in rooms) {
            let sala = rooms[codigo];
            const jugadorRemovido = sala.players.find(p => p.id === socket.id);
            
            if (jugadorRemovido) {
                sala.players = sala.players.filter(p => p.id !== socket.id);
                io.to(codigo).emit("jugadores", sala.players);
                
                // Si la sala se queda vacía, borrarla
                if (sala.players.length === 0) {
                    delete rooms[codigo];
                }
            }
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));