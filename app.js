// Verificar autenticación al cargar la página
if (!authSystem.isAuthenticated()) {
    window.location.href = 'login.html';
}

// Mostrar información del usuario
function displayUserInfo() {
    const user = authSystem.getCurrentUser();
    if (!user) return;

    const roleNames = {
        'admin': 'Administrador',
        'supervisor': 'Supervisor',
        'driver': 'Chofer'
    };

    document.getElementById('userRole').textContent = roleNames[user.role] || user.role;
    document.getElementById('userName').textContent = user.fullName || user.username;
}

// Variables globales
let map;
let currentMarker;
let routeLine;
let trackingInterval;
let durationInterval;

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', () => {
    displayUserInfo();
    initializeMap();
    updateCurrentDate();
    loadDrivers();
    loadRecords();
    setupEventListeners();
});

// Inicializar el mapa
function initializeMap() {
    map = L.map('map').setView([-16.5000, -68.1500], 13); // La Paz, Bolivia

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(map);
}

// Actualizar fecha actual
function updateCurrentDate() {
    const dateElement = document.getElementById('currentDate');
    const today = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateElement.textContent = today.toLocaleDateString('es-ES', options);
}

// Configurar event listeners
function setupEventListeners() {
    // Formulario de choferes
    document.getElementById('driverForm').addEventListener('submit', handleAddDriver);

    // Controles de tracking
    document.getElementById('startTracking').addEventListener('click', startTracking);
    document.getElementById('stopTracking').addEventListener('click', stopTracking);

    // Filtros de registros
    document.getElementById('applyFilter').addEventListener('click', applyFilters);

    // Botón de logout
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
}

// Gestión de Choferes
function handleAddDriver(e) {
    e.preventDefault();
    
    const name = document.getElementById('driverName').value.trim();
    const plate = document.getElementById('vehiclePlate').value.trim();

    if (name && plate) {
        db.addDriver(name, plate);
        loadDrivers();
        e.target.reset();
        showNotification('Chofer agregado exitosamente', 'success');
    }
}

function loadDrivers() {
    const drivers = db.getDrivers();
    const driversList = document.getElementById('driversList');
    const selectDriver = document.getElementById('selectDriver');
    const filterDriver = document.getElementById('filterDriver');

    // Actualizar lista de choferes
    if (drivers.length === 0) {
        driversList.innerHTML = '<div class="empty-state">No hay choferes registrados</div>';
    } else {
        driversList.innerHTML = drivers.map(driver => `
            <div class="driver-item">
                <div class="driver-info">
                    <span>👤 ${driver.name}</span>
                    <span>🚗 ${driver.plate}</span>
                </div>
                <button class="btn-delete" onclick="deleteDriver(${driver.id})">Eliminar</button>
            </div>
        `).join('');
    }

    // Actualizar selectores
    const options = drivers.map(driver => 
        `<option value="${driver.id}">${driver.name} - ${driver.plate}</option>`
    ).join('');

    selectDriver.innerHTML = '<option value="">Seleccionar Chofer</option>' + options;
    filterDriver.innerHTML = '<option value="">Todos los Choferes</option>' + options;
}

function deleteDriver(id) {
    if (confirm('¿Está seguro de eliminar este chofer?')) {
        db.deleteDriver(id);
        loadDrivers();
        showNotification('Chofer eliminado', 'info');
    }
}

// Tracking en tiempo real
function startTracking() {
    const driverId = parseInt(document.getElementById('selectDriver').value);
    
    if (!driverId) {
        alert('Por favor seleccione un chofer');
        return;
    }

    // Iniciar ruta en la base de datos
    db.startRoute(driverId);

    // Limpiar ruta anterior
    if (routeLine) {
        map.removeLayer(routeLine);
    }

    // Obtener ubicación actual
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            // Agregar coordenada inicial
            db.addCoordinate(lat, lng);

            // Centrar mapa
            map.setView([lat, lng], 15);

            // Agregar marcador
            if (currentMarker) {
                map.removeLayer(currentMarker);
            }

            const driver = db.getDriverById(driverId);
            currentMarker = L.marker([lat, lng]).addTo(map)
                .bindPopup(`<b>${driver.name}</b><br>${driver.plate}`)
                .openPopup();

            // Iniciar línea de ruta
            routeLine = L.polyline([[lat, lng]], {
                color: '#667eea',
                weight: 4
            }).addTo(map);

            // Mostrar información de tracking
            document.getElementById('trackingInfo').style.display = 'grid';

            // Actualizar controles
            document.getElementById('startTracking').disabled = true;
            document.getElementById('stopTracking').disabled = false;
            document.getElementById('selectDriver').disabled = true;

            // Iniciar actualización periódica
            startTrackingUpdates();

            showNotification('Tracking iniciado', 'success');
        }, (error) => {
            alert('Error al obtener ubicación: ' + error.message);
        });
    } else {
        alert('Geolocalización no soportada por el navegador');
    }
}

function startTrackingUpdates() {
    let startTime = Date.now();

    // Actualizar posición cada 5 segundos
    trackingInterval = setInterval(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;

                // Agregar coordenada
                db.addCoordinate(lat, lng);

                // Actualizar marcador
                if (currentMarker) {
                    currentMarker.setLatLng([lat, lng]);
                }

                // Actualizar línea de ruta
                const tracking = db.getActiveTracking();
                if (tracking && routeLine) {
                    const latlngs = tracking.coordinates.map(c => [c.lat, c.lng]);
                    routeLine.setLatLngs(latlngs);
                }

                // Actualizar información
                updateTrackingInfo();
            });
        }
    }, 5000);

    // Actualizar duración cada segundo
    durationInterval = setInterval(() => {
        updateTrackingInfo();
    }, 1000);
}

function updateTrackingInfo() {
    const tracking = db.getActiveTracking();
    if (!tracking) return;

    const duration = Math.floor((Date.now() - tracking.startTime.getTime()) / 1000);
    
    document.getElementById('distance').textContent = tracking.distance.toFixed(2) + ' km';
    document.getElementById('duration').textContent = formatDuration(duration);
    
    // Calcular velocidad promedio
    const speed = duration > 0 ? (tracking.distance / (duration / 3600)).toFixed(1) : 0;
    document.getElementById('speed').textContent = speed + ' km/h';
}

function stopTracking() {
    // Detener intervalos
    if (trackingInterval) clearInterval(trackingInterval);
    if (durationInterval) clearInterval(durationInterval);

    // Guardar ruta
    const completedRoute = db.stopRoute();

    // Ocultar información
    document.getElementById('trackingInfo').style.display = 'none';

    // Restaurar controles
    document.getElementById('startTracking').disabled = false;
    document.getElementById('stopTracking').disabled = true;
    document.getElementById('selectDriver').disabled = false;

    // Recargar registros
    loadRecords();

    showNotification('Tracking finalizado y guardado', 'success');
}

// Registros Diarios
function loadRecords() {
    const routes = db.getRoutes();
    const recordsList = document.getElementById('recordsList');

    if (routes.length === 0) {
        recordsList.innerHTML = '<div class="empty-state">No hay registros disponibles</div>';
        return;
    }

    recordsList.innerHTML = routes.map(route => `
        <div class="record-item">
            <div class="record-header">
                <div class="record-driver">👤 ${route.driverName}</div>
                <div class="record-date">📅 ${new Date(route.startTime).toLocaleString('es-ES')}</div>
            </div>
            <div class="record-stats">
                <div class="stat-item">
                    <span class="stat-label">Distancia</span>
                    <span class="stat-value">${route.distance.toFixed(2)} km</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Duración</span>
                    <span class="stat-value">${formatDuration(route.duration)}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Velocidad Promedio</span>
                    <span class="stat-value">${(route.distance / (route.duration / 3600)).toFixed(1)} km/h</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Puntos</span>
                    <span class="stat-value">${route.coordinates.length}</span>
                </div>
            </div>
        </div>
    `).join('');
}

function applyFilters() {
    const date = document.getElementById('filterDate').value;
    const driverId = document.getElementById('filterDriver').value;

    const filters = {};
    if (date) filters.date = date;
    if (driverId) filters.driverId = parseInt(driverId);

    const routes = db.getRoutes(filters);
    displayFilteredRecords(routes);
}

function displayFilteredRecords(routes) {
    const recordsList = document.getElementById('recordsList');

    if (routes.length === 0) {
        recordsList.innerHTML = '<div class="empty-state">No se encontraron registros con los filtros seleccionados</div>';
        return;
    }

    recordsList.innerHTML = routes.map(route => `
        <div class="record-item">
            <div class="record-header">
                <div class="record-driver">👤 ${route.driverName}</div>
                <div class="record-date">📅 ${new Date(route.startTime).toLocaleString('es-ES')}</div>
            </div>
            <div class="record-stats">
                <div class="stat-item">
                    <span class="stat-label">Distancia</span>
                    <span class="stat-value">${route.distance.toFixed(2)} km</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Duración</span>
                    <span class="stat-value">${formatDuration(route.duration)}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Velocidad Promedio</span>
                    <span class="stat-value">${(route.distance / (route.duration / 3600)).toFixed(1)} km/h</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Puntos</span>
                    <span class="stat-value">${route.coordinates.length}</span>
                </div>
            </div>
        </div>
    `).join('');
}

// Manejar cierre de sesión
function handleLogout() {
    if (confirm('¿Está seguro de cerrar sesión?')) {
        authSystem.logout();
        window.location.href = 'login.html';
    }
}

// Utilidades
function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
}

function pad(num) {
    return num.toString().padStart(2, '0');
}

function showNotification(message, type) {
    // Notificación simple (puedes mejorarla)
    console.log(`[${type.toUpperCase()}] ${message}`);
}