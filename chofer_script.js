let map = null;
let markers = {};
let currentUser = null;
let rutaActual = null;
let simulacionActiva = false;
let intervaloSimulacion = null;

// ===== INICIALIZAR AL CARGAR LA PÁGINA =====
window.addEventListener('load', () => {
    console.log('Página de chofer cargada');
    
    const userGuardado = localStorage.getItem('currentUser');
    
    if (!userGuardado) {
        console.log('No hay usuario en sesión');
        alert('❌ Debes iniciar sesión primero');
        window.location.href = 'login.html';
        return;
    }
    
    currentUser = JSON.parse(userGuardado);
    console.log('Usuario actual:', currentUser);
    
    // Cargar datos del localStorage
    cargarDatos();
    
    // Mostrar información del chofer
    mostrarInfoChofer();
    
    // Obtener ruta asignada
    obtenerRutaAsignada();
    
    // Inicializar mapa
    inicializarMapa();
});

// ===== CARGAR DATOS =====
function cargarDatos() {
    const choferes = localStorage.getItem('choferes');
    const rutas = localStorage.getItem('rutas');
    
    if (choferes) {
        window.choferes = JSON.parse(choferes);
        console.log('Choferes cargados:', window.choferes.length);
    } else {
        window.choferes = [];
    }
    
    if (rutas) {
        window.rutas = JSON.parse(rutas);
        console.log('Rutas cargadas:', window.rutas.length);
    } else {
        window.rutas = [];
    }
}

// ===== MOSTRAR INFORMACIÓN DEL CHOFER =====
function mostrarInfoChofer() {
    if (currentUser.nombre) {
        document.getElementById('choferInfo').textContent = 
            `${currentUser.nombre} - ${currentUser.placa}`;
    }
}

// ===== OBTENER RUTA ASIGNADA =====
function obtenerRutaAsignada() {
    if (!window.rutas || window.rutas.length === 0) {
        console.log('No hay rutas cargadas');
        mostrarSinRuta();
        return;
    }
    
    rutaActual = window.rutas.find(r => 
        r.choferId === currentUser.choferId && 
        r.estado !== 'completada'
    );
    
    console.log('Ruta actual:', rutaActual);
    
    if (!rutaActual) {
        console.log('No hay ruta asignada para este chofer');
        mostrarSinRuta();
        return;
    }
    
    mostrarRuta();
}

// ===== MOSTRAR CUANDO NO HAY RUTA =====
function mostrarSinRuta() {
    document.getElementById('rutaInfo').innerHTML = 
        '<div class="empty-state"><p>📭 No tienes ruta asignada en este momento</p></div>';
    document.getElementById('horariosContainer').innerHTML = 
        '<div class="empty-state"><p>Sin horarios</p></div>';
    document.getElementById('gpsStatus').innerHTML = 
        '<div class="empty-state"><p>Sin datos GPS</p></div>';
    document.getElementById('gpsControls').innerHTML = '';
    document.getElementById('paradasContainer').innerHTML = 
        '<div class="empty-state"><p>Sin paradas</p></div>';
    document.getElementById('gpsDetails').innerHTML = 
        '<div class="empty-state"><p>Sin información de ubicación</p></div>';
}

// ===== MOSTRAR RUTA ASIGNADA =====
function mostrarRuta() {
    console.log('Mostrando ruta:', rutaActual);
    
    // Información de ruta
    document.getElementById('rutaInfo').innerHTML = `
        <div class="info-item">
            <div class="info-label">📍 Origen</div>
            <div class="info-value">${rutaActual.origen}</div>
        </div>
        <div class="info-item">
            <div class="info-label">🎯 Destino</div>
            <div class="info-value">${rutaActual.destino}</div>
        </div>
        <div class="info-item">
            <div class="info-label">📅 Fecha</div>
            <div class="info-value">${new Date().toLocaleDateString('es-ES')}</div>
        </div>
        <div class="info-item">
            <div class="info-label">Estado</div>
            <div class="info-value" style="
                text-transform: uppercase;
                color: ${rutaActual.estado === 'enprogreso' ? '#28a745' : '#ffc107'};
                font-weight: 600;
            ">
                ${rutaActual.estado === 'pendiente' ? '⏳ Pendiente' : 
                  rutaActual.estado === 'enprogreso' ? '🚀 En Progreso' : 
                  '✅ Completada'}
            </div>
        </div>
    `;
    
    // Mostrar horarios
    mostrarHorarios();
    
    // Mostrar paradas
    mostrarParadas();
    
    // Mostrar estado GPS
    mostrarEstadoGPS();
    
    // Mostrar ruta en mapa
    mostrarRutaEnMapa();
}

// ===== MOSTRAR HORARIOS =====
function mostrarHorarios() {
    document.getElementById('horariosContainer').innerHTML = `
        <div class="horarios">
            <div class="horario-box">
                <div class="horario-label">🚀 Salida</div>
                <div class="horario-hora">${rutaActual.horaSalida}</div>
            </div>
            <div class="horario-box">
                <div class="horario-label">🎯 Llegada Est.</div>
                <div class="horario-hora">${rutaActual.horaLlegada}</div>
            </div>
        </div>
    `;
}

// ===== MOSTRAR PARADAS =====
function mostrarParadas() {
    if (!rutaActual.paradas || rutaActual.paradas.length === 0) {
        document.getElementById('paradasContainer').innerHTML = 
            '<div class="empty-state"><p>Sin paradas programadas</p></div>';
        return;
    }
    
    const paradasHTML = rutaActual.paradas.map((parada, index) => `
        <div class="parada-item ${parada.completada ? 'completada' : ''}">
            <div class="parada-header">
                <div class="parada-numero">${index + 1}</div>
                <div class="parada-nombre">${parada.nombre}</div>
            </div>
            <div class="parada-info">
                🕐 Hora: ${parada.horaProgramada || 'No especificada'}
            </div>
            <div class="parada-estado ${parada.completada ? 'estado-completada' : 'estado-pendiente'}">
                ${parada.completada ? '✅ Completada' : '⏳ Pendiente'}
            </div>
            ${!parada.completada && rutaActual.estado === 'enprogreso' ? `
                <button class="parada-btn btn-success" onclick="marcarParadaCompleta(${index})">
                    ✓ Marcar como Completada
                </button>
            ` : ''}
        </div>
    `).join('');
    
    document.getElementById('paradasContainer').innerHTML = 
        `<div class="paradas-list">${paradasHTML}</div>`;
}

// ===== MARCAR PARADA COMO COMPLETADA =====
function marcarParadaCompleta(indiceParada) {
    if (rutaActual.paradas[indiceParada]) {
        rutaActual.paradas[indiceParada].completada = true;
        rutaActual.paradas[indiceParada].horaCompletada = new Date().toLocaleTimeString('es-ES');
        guardarDatos();
        mostrarParadas();
        alert('✅ Parada marcada como completada');
    }
}

// ===== MOSTRAR ESTADO GPS =====
function mostrarEstadoGPS() {
    const statusHTML = `
        <div>
            <div class="gps-status ${rutaActual.gpsActivo ? 'gps-active' : 'gps-inactive'}">
                ${rutaActual.gpsActivo ? '🟢 GPS Activo' : '🔴 GPS Inactivo'}
            </div>
        </div>
    `;
    
    const controlsHTML = getControlesGPS();
    
    document.getElementById('gpsStatus').innerHTML = statusHTML;
    document.getElementById('gpsControls').innerHTML = controlsHTML;
}

// ===== OBTENER CONTROLES GPS =====
function getControlesGPS() {
    if (rutaActual.estado === 'pendiente') {
        return `<button class="btn-primary" onclick="iniciarRuta()" style="width: 100%;">🚀 Iniciar Ruta</button>`;
    }
    
    if (rutaActual.estado === 'enprogreso') {
        if (rutaActual.gpsActivo) {
            return `
                <button class="btn-warning" onclick="pausarGPS()">⏸️ Pausar GPS</button>
                <button class="btn-success" onclick="completarRuta()">✅ Finalizar Ruta</button>
            `;
        } else {
            return `
                <button class="btn-info" onclick="reanudarGPS()" style="width: 100%;">▶️ Reanudar GPS</button>
            `;
        }
    }
    
    if (rutaActual.estado === 'completada') {
        return `<button disabled style="width: 100%; background: #ccc; cursor: not-allowed;">✅ Ruta Completada</button>`;
    }
    
    return '';
}

// ===== INICIAR RUTA =====
function iniciarRuta() {
    if (!confirm('¿Iniciar la ruta y activar GPS?')) return;
    
    rutaActual.estado = 'enprogreso';
    rutaActual.gpsActivo = true;
    rutaActual.horaInicio = new Date().toISOString();
    
    // Simulación de ubicación inicial (La Paz, Bolivia)
    rutaActual.ubicacionActual = {
        lat: -16.5000 + (Math.random() - 0.5) * 0.05,
        lng: -68.1500 + (Math.random() - 0.5) * 0.05,
        timestamp: new Date().toISOString(),
        velocidad: 0
    };
    
    if (!rutaActual.historialGPS) {
        rutaActual.historialGPS = [];
    }
    rutaActual.historialGPS.push(rutaActual.ubicacionActual);
    
    guardarDatos();
    mostrarRuta();
    iniciarSimulacionGPS();
    alert('✅ Ruta iniciada. GPS activo');
}

// ===== INICIAR SIMULACIÓN GPS =====
function iniciarSimulacionGPS() {
    if (simulacionActiva) return;
    
    console.log('Iniciando simulación GPS');
    simulacionActiva = true;
    
    intervaloSimulacion = setInterval(() => {
        if (!rutaActual.gpsActivo || !simulacionActiva) {
            clearInterval(intervaloSimulacion);
            simulacionActiva = false;
            console.log('Simulación GPS detenida');
            return;
        }
        
        // Simular movimiento GPS
        const variacionLat = (Math.random() - 0.5) * 0.003;
        const variacionLng = (Math.random() - 0.5) * 0.003;
        const velocidad = Math.floor(Math.random() * 60) + 20; // 20-80 km/h
        
        rutaActual.ubicacionActual = {
            lat: rutaActual.ubicacionActual.lat + variacionLat,
            lng: rutaActual.ubicacionActual.lng + variacionLng,
            timestamp: new Date().toISOString(),
            velocidad: velocidad
        };
        
        rutaActual.historialGPS.push(rutaActual.ubicacionActual);
        
        guardarDatos();
        actualizarMapaEnTiempoReal();
        actualizarDetallesGPS();
    }, 3000); // Actualizar cada 3 segundos
}

// ===== PAUSAR GPS =====
function pausarGPS() {
    rutaActual.gpsActivo = false;
    guardarDatos();
    mostrarEstadoGPS();
    alert('⏸️ GPS pausado');
}

// ===== REANUDAR GPS =====
function reanudarGPS() {
    rutaActual.gpsActivo = true;
    guardarDatos();
    mostrarEstadoGPS();
    iniciarSimulacionGPS();
    alert('▶️ GPS reanudado');
}

// ===== COMPLETAR RUTA =====
function completarRuta() {
    const paradasCompletadas = rutaActual.paradas.filter(p => p.completada).length;
    const totalParadas = rutaActual.paradas.length;
    
    if (paradasCompletadas < totalParadas) {
        const faltantes = totalParadas - paradasCompletadas;
        if (!confirm(`⚠️ Faltan ${faltantes} parada(s) por completar. ¿Deseas continuar?`)) {
            return;
        }
    }
    
    if (!confirm('¿Completar la ruta?')) return;
    
    rutaActual.estado = 'completada';
    rutaActual.gpsActivo = false;
    rutaActual.fechaCompletada = new Date().toISOString();
    
    guardarDatos();
    mostrarRuta();
    alert('✅ ¡Ruta completada exitosamente!');
}

// ===== INICIALIZAR MAPA =====
function inicializarMapa() {
    if (map) return;
    
    console.log('Inicializando mapa');
    
    map = L.map('map').setView([-16.5000, -68.1500], 12);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19
    }).addTo(map);
}

// ===== MOSTRAR RUTA EN MAPA =====
function mostrarRutaEnMapa() {
    if (!map) return;
    
    if (rutaActual.ubicacionActual) {
        actualizarMapaEnTiempoReal();
    }
}

// ===== ACTUALIZAR MAPA EN TIEMPO REAL =====
function actualizarMapaEnTiempoReal() {
    if (!map || !rutaActual.ubicacionActual) return;
    
    // Limpiar marcadores anteriores
    Object.values(markers).forEach(marker => {
        if (marker && map.hasLayer(marker)) {
            map.removeLayer(marker);
        }
    });
    markers = {};
    
    // Crear icono personalizado
    const iconoChofer = L.divIcon({
        className: 'custom-icon',
        html: `<div style="
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 8px 15px;
            border-radius: 20px;
            font-weight: bold;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            gap: 5px;
        ">
            🚛 ${currentUser.placa}
        </div>`,
        iconSize: [150, 40]
    });
    
    // Crear marcador actual
    const marker = L.marker(
        [rutaActual.ubicacionActual.lat, rutaActual.ubicacionActual.lng],
        { icon: iconoChofer }
    ).addTo(map);
    
    marker.bindPopup(`
        <strong>${currentUser.nombre}</strong><br>
        Placa: ${currentUser.placa}<br>
        Velocidad: ${rutaActual.ubicacionActual.velocidad} km/h
    `);
    
    markers['actual'] = marker;
    
    // Centrar mapa en posición actual
    map.setView([rutaActual.ubicacionActual.lat, rutaActual.ubicacionActual.lng], 15);
    
    // Dibujar trayectoria
    if (rutaActual.historialGPS && rutaActual.historialGPS.length > 1) {
        const puntos = rutaActual.historialGPS.map(gps => [gps.lat, gps.lng]);
        
        // Eliminar línea anterior si existe
        if (markers['polyline'] && map.hasLayer(markers['polyline'])) {
            map.removeLayer(markers['polyline']);
        }
        
        markers['polyline'] = L.polyline(puntos, {
            color: '#667eea',
            weight: 3,
            opacity: 0.7,
            dashArray: '5, 5'
        }).addTo(map);
    }
}

// ===== ACTUALIZAR DETALLES GPS =====
function actualizarDetallesGPS() {
    if (!rutaActual.ubicacionActual) return;
    
    const ubicacion = rutaActual.ubicacionActual;
    const fechaHora = new Date(ubicacion.timestamp);
    
    document.getElementById('gpsDetails').innerHTML = `
        <div class="gps-item">
            <div class="gps-item-label">📍 Latitud</div>
            <div class="gps-item-value">${ubicacion.lat.toFixed(6)}</div>
        </div>
        <div class="gps-item">
            <div class="gps-item-label">📍 Longitud</div>
            <div class="gps-item-value">${ubicacion.lng.toFixed(6)}</div>
        </div>
        <div class="gps-item">
            <div class="gps-item-label">🚀 Velocidad</div>
            <div class="gps-item-value">${ubicacion.velocidad} km/h</div>
        </div>
        <div class="gps-item">
            <div class="gps-item-label">📡 Satélites</div>
            <div class="gps-item-value">${Math.floor(Math.random() * 8) + 4}</div>
        </div>
        <div class="gps-item">
            <div class="gps-item-label">🕐 Última Actualización</div>
            <div class="gps-item-value">${fechaHora.toLocaleTimeString('es-ES')}</div>
        </div>
        <div class="gps-item">
            <div class="gps-item-label">📊 Puntos Registrados</div>
            <div class="gps-item-value">${rutaActual.historialGPS.length}</div>
        </div>
    `;
}

// ===== GUARDAR DATOS =====
function guardarDatos() {
    if (!rutaActual) return;
    
    const rutas = JSON.parse(localStorage.getItem('rutas') || '[]');
    const indice = rutas.findIndex(r => r.id === rutaActual.id);
    
    if (indice !== -1) {
        rutas[indice] = rutaActual;
        localStorage.setItem('rutas', JSON.stringify(rutas));
        console.log('Datos guardados');
    }
}

// ===== CERRAR SESIÓN =====
function logout() {
    if (confirm('¿Deseas cerrar sesión?')) {
        // Pausar GPS si está activo
        if (rutaActual && rutaActual.gpsActivo) {
            rutaActual.gpsActivo = false;
            guardarDatos();
        }
        
        // Limpiar datos de sesión
        localStorage.removeItem('currentUser');
        
        // Redirigir a login
        window.location.href = 'login.html';
    }
}