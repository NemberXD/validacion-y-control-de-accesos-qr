/**
 * Módulo de Control de Acceso (🚪 Gancino)
 * Sistema de Boletaje para Teatro - Capacidad: 3000 personas
 */

// ==========================================
// 1. ESTADO DE LA APLICACIÓN
// ==========================================
let ticketsDB = [];
let logsHistory = [];
let html5QrCode = null;
let currentCameraId = null;
let availableCameras = [];
let isScanning = false;
let isServerMode = false; // Alternar entre Simulación Local y API de Jhon
let lastScannedCode = null;
let scanCooldown = false;

// Elementos del DOM
const elements = {
    liveClock: document.getElementById('live-clock'),
    statAforo: document.getElementById('stat-aforo'),
    capacityPercent: document.getElementById('capacity-percent'),
    capacityBar: document.getElementById('capacity-bar'),
    statValidos: document.getElementById('stat-validos'),
    statRechazados: document.getElementById('stat-rechazados'),
    statTotal: document.getElementById('stat-total'),
    
    btnStartScan: document.getElementById('btn-start-scan'),
    btnStopScan: document.getElementById('btn-stop-scan'),
    btnSwitchCamera: document.getElementById('btn-switch-camera'),
    formManual: document.getElementById('form-manual-code'),
    inputManual: document.getElementById('manual-code-input'),
    btnToggleSource: document.getElementById('btn-toggle-source'),
    modeText: document.getElementById('mode-text'),
    
    decisionCard: document.getElementById('decision-card'),
    decisionIcon: document.getElementById('decision-icon'),
    decisionStatus: document.getElementById('decision-status'),
    decisionMessage: document.getElementById('decision-message'),
    ticketDetails: document.getElementById('ticket-details'),
    detailName: document.getElementById('detail-name'),
    detailCedula: document.getElementById('detail-cedula'),
    detailZone: document.getElementById('detail-zone'),
    detailSeat: document.getElementById('detail-seat'),
    detailGate: document.getElementById('detail-gate'),
    detailCode: document.getElementById('detail-code'),
    
    logTbody: document.getElementById('log-tbody'),
    btnClearLog: document.getElementById('btn-clear-log'),
    testTicketsGrid: document.getElementById('test-tickets-grid'),
    btnResetDb: document.getElementById('btn-reset-db'),
    
    qrModal: document.getElementById('qr-modal'),
    modalTicketTitle: document.getElementById('modal-ticket-title'),
    modalTicketCode: document.getElementById('modal-ticket-code'),
    modalQrContainer: document.getElementById('modal-qr-container'),
    modalBtnScanDirectly: document.getElementById('modal-btn-scan-directly'),
    modalBtnClose: document.getElementById('modal-btn-close')
};

// ==========================================
// 2. INICIALIZACIÓN
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    initDatabase();
    initClock();
    renderTestTickets();
    updateStats();
    setupEventListeners();
});

function initDatabase() {
    // Clonamos los datos iniciales
    ticketsDB = JSON.parse(JSON.stringify(INITIAL_MOCK_TICKETS));
    
    // Contamos boletos que ya estaban usados en la muestra inicial
    const yaUsados = ticketsDB.filter(t => t.estado === 'usado').length;
    ticketsDB.filter(t => t.estado === 'usado').forEach(t => {
        addLogEntry({
            hora: t.horaIngreso || getFormattedTime(),
            codigo: t.codigo,
            titular: t.titular,
            zona: t.zona,
            estado: 'usado-previo',
            mensaje: 'Ingreso previo registrado'
        });
    });
}

function initClock() {
    const updateTime = () => {
        const now = new Date();
        elements.liveClock.textContent = now.toTimeString().split(' ')[0];
    };
    updateTime();
    setInterval(updateTime, 1000);
}

function getFormattedTime() {
    return new Date().toTimeString().split(' ')[0];
}

// ==========================================
// 3. LÓGICA DE VALIDACIÓN (NÚCLEO DE GANCINO)
// ==========================================

/**
 * Procesa el código obtenido desde el lector QR o el teclado.
 * Soporta formatos de texto simple (TKT-3001), JSON { codigo: '...' } o URLs.
 */
async function processTicketCode(rawCode) {
    if (!rawCode || rawCode.trim() === '') return;

    // Evita escaneos duplicados accidentales por rebote en menos de 2 segundos
    if (scanCooldown && lastScannedCode === rawCode) {
        return;
    }
    
    scanCooldown = true;
    lastScannedCode = rawCode;
    setTimeout(() => { scanCooldown = false; }, 2000);

    // 1. Normalizar código (extraer ID si Maldonado envía un JSON o URL)
    const ticketCode = extractTicketCode(rawCode);
    const timestamp = getFormattedTime();

    if (isServerMode) {
        // Modo conectado al backend de Jhon
        await validateWithJhonServer(ticketCode, timestamp);
    } else {
        // Modo Simulación Local (Rápido y autónomo)
        validateLocalDatabase(ticketCode, timestamp);
    }
}

/**
 * Extrae el código limpio sin importar si Maldonado mandó JSON, URL o texto plano.
 */
function extractTicketCode(input) {
    let clean = input.trim();
    
    // Si viene como JSON ej: {"codigo":"TKT-3001"} o {"id":"TKT-3001"}
    if (clean.startsWith('{') && clean.endsWith('}')) {
        try {
            const parsed = JSON.parse(clean);
            return (parsed.codigo || parsed.id || parsed.ticket || clean).toUpperCase();
        } catch (e) {
            // No es JSON válido, continúa
        }
    }

    // Si viene como URL ej: https://teatro.com/val?code=TKT-3001
    if (clean.includes('?code=') || clean.includes('?id=')) {
        try {
            const url = new URL(clean);
            return (url.searchParams.get('code') || url.searchParams.get('id') || clean).toUpperCase();
        } catch (e) {
            // Continúa como texto
        }
    }

    return clean.toUpperCase();
}

/**
 * Validación local en memoria
 */
function validateLocalDatabase(code, timestamp) {
    const ticket = ticketsDB.find(t => t.codigo.toUpperCase() === code);

    // CASO 1: BOLETO NO EXISTE / INVÁLIDO ❌
    if (!ticket) {
        showResult({
            type: 'warning',
            icon: '❌',
            status: 'BOLETO INVÁLIDO',
            message: `El código "${code}" no está registrado en el sistema.`,
            ticket: null
        });
        sounds.playWarning();
        addLogEntry({
            hora: timestamp,
            codigo: code,
            titular: 'Desconocido',
            zona: 'N/A',
            estado: 'invalido',
            mensaje: 'No encontrado'
        });
        updateStats();
        return;
    }

    // CASO 2: BOLETO YA UTILIZADO (FRAUDE / DOBLE INGRESO) 🔴
    if (ticket.estado === 'usado') {
        showResult({
            type: 'error',
            icon: '🚫',
            status: 'ACCESO DENEGADO',
            message: `¡ALERTA! Este boleto YA FUE USADO anteriormente a las ${ticket.horaIngreso || 'una hora previa'}.`,
            ticket: ticket
        });
        sounds.playError();
        addLogEntry({
            hora: timestamp,
            codigo: ticket.codigo,
            titular: ticket.titular,
            zona: ticket.zona,
            estado: 'duplicado',
            mensaje: `Ya ingresó (${ticket.horaIngreso})`
        });
        updateStats();
        return;
    }

    // CASO 3: BOLETO VÁLIDO (INGRESO EXITOSO) 🟢
    ticket.estado = 'usado';
    ticket.horaIngreso = timestamp;

    showResult({
        type: 'success',
        icon: '✅',
        status: 'ACCESO CONCEDIDO',
        message: `¡Bienvenido(a)! Pase autorizado a ${ticket.zona}.`,
        ticket: ticket
    });
    sounds.playSuccess();
    addLogEntry({
        hora: timestamp,
        codigo: ticket.codigo,
        titular: ticket.titular,
        zona: ticket.zona,
        estado: 'valido',
        mensaje: 'Ingreso Correcto'
    });

    updateStats();
    renderTestTickets(); // Actualizar indicadores visuales de prueba
}

/**
 * Plantilla de conexión con el Servidor / Base de Datos de Jhon
 */
async function validateWithJhonServer(code, timestamp) {
    showResult({
        type: 'idle',
        icon: '🔄',
        status: 'CONSULTANDO SERVIDOR...',
        message: `Verificando con la base de datos de Jhon...`,
        ticket: null
    });

    try {
        // Simulación o llamada real:
        // const response = await fetch('/api/control-acceso/validar', {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify({ codigo: code, puerta: 'Puerta 1', timestamp })
        // });
        // const data = await response.json();

        // Para demo simulamos delay de red de 400ms y respondemos localmente
        await new Promise(r => setTimeout(r, 400));
        validateLocalDatabase(code, timestamp);
    } catch (err) {
        showResult({
            type: 'error',
            icon: '⚠️',
            status: 'ERROR DE CONEXIÓN',
            message: 'No se pudo contactar el servidor de Jhon. Verifique la red.',
            ticket: null
        });
        sounds.playError();
    }
}

// ==========================================
// 4. ACTUALIZACIÓN VISUAL DE LA INTERFAZ
// ==========================================

function showResult({ type, icon, status, message, ticket }) {
    // Clases: idle, success, error, warning
    elements.decisionCard.className = `decision-card ${type}`;
    elements.decisionIcon.textContent = icon;
    elements.decisionStatus.textContent = status;
    
    // Colores de estado
    if (type === 'success') elements.decisionStatus.style.color = 'var(--color-success)';
    else if (type === 'error') elements.decisionStatus.style.color = 'var(--color-error)';
    else if (type === 'warning') elements.decisionStatus.style.color = 'var(--color-warning)';
    else elements.decisionStatus.style.color = 'var(--text-secondary)';

    elements.decisionMessage.textContent = message;

    if (ticket) {
        elements.ticketDetails.style.display = 'grid';
        elements.detailName.textContent = ticket.titular;
        elements.detailCedula.textContent = ticket.cedula || 'N/A';
        elements.detailZone.textContent = ticket.zona;
        elements.detailSeat.textContent = ticket.asiento;
        elements.detailGate.textContent = ticket.puerta;
        elements.detailCode.textContent = ticket.codigo;
    } else {
        elements.ticketDetails.style.display = 'none';
    }
}

function updateStats() {
    const totalAforo = THEATRE_CONFIG.aforoMaximo; // 3000
    const ingresados = ticketsDB.filter(t => t.estado === 'usado').length;
    const porcentaje = ((ingresados / totalAforo) * 100).toFixed(1);

    const validosCount = logsHistory.filter(l => l.estado === 'valido').length;
    const rechazadosCount = logsHistory.filter(l => l.estado === 'duplicado' || l.estado === 'invalido').length;
    const totalEscaneos = logsHistory.length;

    elements.statAforo.textContent = `${ingresados.toLocaleString()} / ${totalAforo.toLocaleString()}`;
    elements.capacityPercent.textContent = `${porcentaje}%`;
    elements.capacityBar.style.width = `${Math.min(porcentaje, 100)}%`;

    // Cambiar color de la barra si se acerca al 100%
    if (porcentaje > 90) {
        elements.capacityBar.style.background = 'linear-gradient(90deg, #f59e0b, #ef4444)';
    } else {
        elements.capacityBar.style.background = 'linear-gradient(90deg, #3b82f6, #10b981)';
    }

    elements.statValidos.textContent = validosCount;
    elements.statRechazados.textContent = rechazadosCount;
    elements.statTotal.textContent = totalEscaneos;
}

function addLogEntry(entry) {
    logsHistory.unshift(entry);
    renderLogs();
}

function renderLogs() {
    elements.logTbody.innerHTML = '';
    
    logsHistory.slice(0, 50).forEach(item => {
        const row = document.createElement('tr');
        
        let tagClass = 'success';
        let tagText = 'Válido';
        
        if (item.estado === 'duplicado') {
            tagClass = 'error';
            tagText = 'Duplicado';
        } else if (item.estado === 'invalido') {
            tagClass = 'warning';
            tagText = 'Inválido';
        } else if (item.estado === 'usado-previo') {
            tagClass = 'error';
            tagText = 'Ya usado';
        }

        row.innerHTML = `
            <td style="font-family: monospace; color: var(--color-cyan);">${item.hora}</td>
            <td style="font-family: monospace; font-weight: bold;">${item.codigo}</td>
            <td>${item.titular}</td>
            <td><span style="font-size:0.75rem; color: var(--text-secondary);">${item.zona}</span></td>
            <td><span class="tag-status ${tagClass}">${tagText}</span></td>
        `;
        elements.logTbody.appendChild(row);
    });
}

// ==========================================
// 5. CONTROLADOR DE CÁMARA (HTML5-QRCODE)
// ==========================================

async function startCameraScanner() {
    try {
        if (!html5QrCode) {
            html5QrCode = new Html5Qrcode("qr-reader");
        }

        const devices = await Html5Qrcode.getCameras();
        if (!devices || devices.length === 0) {
            alert("No se detectó ninguna cámara en este dispositivo. Puedes usar la entrada manual.");
            return;
        }

        availableCameras = devices;
        // Priorizar cámara trasera si existe
        const backCamera = devices.find(d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('trasera'));
        currentCameraId = backCamera ? backCamera.id : devices[0].id;

        const config = {
            fps: 15,
            qrbox: { width: 220, height: 220 },
            aspectRatio: 1.0
        };

        await html5QrCode.start(
            currentCameraId,
            config,
            (decodedText) => {
                // Callback al detectar QR
                processTicketCode(decodedText);
            },
            (errorMessage) => {
                // Fallo de cuadro por cuadro normal al buscar QR
            }
        );

        isScanning = true;
        elements.btnStartScan.style.display = 'none';
        elements.btnStopScan.style.display = 'inline-flex';
        if (devices.length > 1) {
            elements.btnSwitchCamera.style.display = 'inline-flex';
        }
    } catch (err) {
        console.error("Error al iniciar cámara:", err);
        alert("Permiso de cámara denegado o no disponible. Use la entrada manual.");
    }
}

async function stopCameraScanner() {
    if (html5QrCode && isScanning) {
        await html5QrCode.stop();
        isScanning = false;
        elements.btnStartScan.style.display = 'inline-flex';
        elements.btnStopScan.style.display = 'none';
        elements.btnSwitchCamera.style.display = 'none';
    }
}

async function switchCamera() {
    if (availableCameras.length <= 1) return;
    await stopCameraScanner();
    const currentIdx = availableCameras.findIndex(c => c.id === currentCameraId);
    const nextIdx = (currentIdx + 1) % availableCameras.length;
    currentCameraId = availableCameras[nextIdx].id;
    await startCameraScanner();
}

// ==========================================
// 6. BANCO DE PRUEBAS Y MODAL QR
// ==========================================

let activeModalTicket = null;

function renderTestTickets() {
    elements.testTicketsGrid.innerHTML = '';

    // Mostramos los primeros boletos clave para demostración
    const demoList = [
        ticketsDB[0], // Carlos Mendoza (Válido VIP)
        ticketsDB[1], // María José (Válido VIP)
        ticketsDB[2], // Andrés Gancino (Ya usado / Duplicado)
        ticketsDB[3], // Sofía Maldonado (Válido Platea)
        ticketsDB[4], // David Pujota (Válido Platea Alta)
        ticketsDB[5], // Camila Oña (Válido Galería)
        ticketsDB[6], // Jhon Alexander (Ya usado)
        { codigo: "FAKE-9999", titular: "Boleto Falso / Falsificado", zona: "Desconocida", estado: "falso" }
    ];

    demoList.forEach(t => {
        const btn = document.createElement('div');
        btn.className = 'test-card-btn';
        
        let statusBadge = t.estado === 'valido' ? '🟢 Válido' : (t.estado === 'usado' ? '🔴 Ya Usado' : '⚠️ Inválido');

        btn.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.2rem;">
                <strong style="color: var(--color-cyan);">${t.codigo}</strong>
                <span style="font-size: 0.7rem; font-weight:bold;">${statusBadge}</span>
            </div>
            <strong>${t.titular}</strong>
            <span>${t.zona}</span>
        `;

        btn.addEventListener('click', () => {
            openQrModal(t);
        });

        elements.testTicketsGrid.appendChild(btn);
    });
}

function openQrModal(ticket) {
    activeModalTicket = ticket;
    elements.modalTicketTitle.textContent = `${ticket.titular} (${ticket.codigo})`;
    elements.modalTicketSubtitle.textContent = `Zona: ${ticket.zona}`;
    elements.modalTicketCode.textContent = ticket.codigo;

    // Generar código QR en el contenedor del modal
    elements.modalQrContainer.innerHTML = '';
    new QRCode(elements.modalQrContainer, {
        text: ticket.codigo,
        width: 180,
        height: 180,
        colorDark: "#0b0f19",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });

    elements.qrModal.classList.add('active');
}

function closeQrModal() {
    elements.qrModal.classList.remove('active');
    activeModalTicket = null;
}

// ==========================================
// 7. EVENT LISTENERS
// ==========================================

function setupEventListeners() {
    // Botones de Cámara
    elements.btnStartScan.addEventListener('click', startCameraScanner);
    elements.btnStopScan.addEventListener('click', stopCameraScanner);
    elements.btnSwitchCamera.addEventListener('click', switchCamera);

    // Entrada Manual
    elements.formManual.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = elements.inputManual.value;
        if (val) {
            processTicketCode(val);
            elements.inputManual.value = '';
        }
    });

    // Limpiar Bitácora
    elements.btnClearLog.addEventListener('click', () => {
        if (confirm('¿Desea vaciar la bitácora de accesos en pantalla?')) {
            logsHistory = [];
            renderLogs();
            updateStats();
        }
    });

    // Reiniciar Base de Datos a valores iniciales
    elements.btnResetDb.addEventListener('click', () => {
        if (confirm('¿Reiniciar todos los boletos a su estado inicial?')) {
            initDatabase();
            renderTestTickets();
            updateStats();
            showResult({
                type: 'idle',
                icon: '🔄',
                status: 'BASE DE DATOS REINICIADA',
                message: 'Los boletos han vuelto a su estado original de prueba.',
                ticket: null
            });
        }
    });

    // Conmutador de Modo Servidor Jhon / Modo Local
    elements.btnToggleSource.addEventListener('click', () => {
        isServerMode = !isServerMode;
        if (isServerMode) {
            elements.modeText.textContent = "Modo: API Servidor (Jhon)";
            elements.btnToggleSource.textContent = "🔄 Cambiar a Modo Local";
            elements.btnToggleSource.classList.add('btn-secondary');
        } else {
            elements.modeText.textContent = "Modo: Simulación Local";
            elements.btnToggleSource.textContent = "🔄 Cambiar a API de Jhon";
        }
    });

    // Modal QR
    elements.modalBtnClose.addEventListener('click', closeQrModal);
    elements.qrModal.addEventListener('click', (e) => {
        if (e.target === elements.qrModal) closeQrModal();
    });

    elements.modalBtnScanDirectly.addEventListener('click', () => {
        if (activeModalTicket) {
            const code = activeModalTicket.codigo;
            closeQrModal();
            processTicketCode(code);
        }
    });
}
