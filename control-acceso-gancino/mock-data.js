/**
 * Base de Datos Simulada para Control de Acceso (Teatro - Aforo 3000)
 * Gancino - Control de Acceso
 */

const THEATRE_CONFIG = {
    nombre: "Gran Teatro Nacional",
    aforoMaximo: 3000,
    zonas: ["VIP Palco Central", "Platea Baja", "Platea Alta", "Galería General"]
};

// Muestra representativa de boletos iniciales
const INITIAL_MOCK_TICKETS = [
    {
        codigo: "TKT-3001",
        titular: "Carlos Mendoza",
        cedula: "1723485901",
        zona: "VIP Palco Central",
        asiento: "A-01",
        puerta: "Puerta 1 (Acceso VIP)",
        estado: "valido", // 'valido' o 'usado'
        horaIngreso: null
    },
    {
        codigo: "TKT-3002",
        titular: "María José Paredes",
        cedula: "1798342109",
        zona: "VIP Palco Central",
        asiento: "A-02",
        puerta: "Puerta 1 (Acceso VIP)",
        estado: "valido",
        horaIngreso: null
    },
    {
        codigo: "TKT-3003",
        titular: "Andrés Gancino",
        cedula: "1711223344",
        zona: "Platea Baja",
        asiento: "B-14",
        puerta: "Puerta 2 (Platea)",
        estado: "usado",
        horaIngreso: "19:14:22" // Ya registrado para pruebas de duplicado
    },
    {
        codigo: "TKT-3004",
        titular: "Sofía Maldonado",
        cedula: "1755667788",
        zona: "Platea Baja",
        asiento: "B-15",
        puerta: "Puerta 2 (Platea)",
        estado: "valido",
        horaIngreso: null
    },
    {
        codigo: "TKT-3005",
        titular: "David Pujota",
        cedula: "1799887766",
        zona: "Platea Alta",
        asiento: "C-08",
        puerta: "Puerta 3 (Platea Alta)",
        estado: "valido",
        horaIngreso: null
    },
    {
        codigo: "TKT-3006",
        titular: "Camila Oña",
        cedula: "1700112233",
        zona: "Galería General",
        asiento: "G-42",
        puerta: "Puerta 4 (Galería)",
        estado: "valido",
        horaIngreso: null
    },
    {
        codigo: "TKT-3007",
        titular: "Jhon Alexander",
        cedula: "1788776655",
        zona: "Galería General",
        asiento: "G-43",
        puerta: "Puerta 4 (Galería)",
        estado: "usado",
        horaIngreso: "19:28:05"
    }
];

// Generar más boletos de prueba correlativos hasta el 3030
for (let i = 8; i <= 30; i++) {
    const zonaIdx = i % THEATRE_CONFIG.zonas.length;
    const zona = THEATRE_CONFIG.zonas[zonaIdx];
    INITIAL_MOCK_TICKETS.push({
        codigo: `TKT-${3000 + i}`,
        titular: `Asistente #${i}`,
        cedula: `170000${1000 + i}`,
        zona: zona,
        asiento: `${String.fromCharCode(65 + zonaIdx)}-${i}`,
        puerta: `Puerta ${zonaIdx + 1}`,
        estado: "valido",
        horaIngreso: null
    });
}
