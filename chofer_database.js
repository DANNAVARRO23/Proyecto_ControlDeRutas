// Extensión de la base de datos para gestión de rutas de choferes
class DriverRouteManager {
    constructor() {
        this.routes = this.loadRoutes();
        this.stops = this.loadStops();
        this.schedules = this.loadSchedules();
        this.initializeDefaultData();
    }

    initializeDefaultData() {
        if (this.routes.length === 0) {
            this.createDefaultRoutes();
        }
        if (this.schedules.length === 0) {
            this.createDefaultSchedules();
        }
    }

    createDefaultRoutes() {
        const defaultRoutes = [
            {
                id: 1,
                name: 'Ruta Centro-Norte',
                description: 'Recorrido por el centro de la ciudad hacia zona norte',
                color: '#667eea',
                distance: 25.5,
                estimatedTime: 90,
                vehicle: 'BUS-001'
            },
            {
                id: 2,
                name: 'Ruta Sur-Este',
                description: 'Recorrido por zona sur y este de la ciudad',
                color: '#10b981',
                distance: 32.8,
                estimatedTime: 120,
                vehicle: 'BUS-002'
            },
            {
                id: 3,
                name: 'Ruta Express Centro',
                description: 'Ruta rápida por el centro',
                color: '#f59e0b',
                distance: 15.2,
                estimatedTime: 45,
                vehicle: 'BUS-003'
            }
        ];

        this.routes = defaultRoutes;
        this.saveRoutes();

        // Crear paradas para cada ruta
        this.createStopsForRoute(1, [
            { name: 'Plaza Murillo', address: 'Av. Mariscal Santa Cruz', lat: -16.4955, lng: -68.1336, order: 1, time: '07:00' },
            { name: 'San Francisco', address: 'Calle Sagárnaga', lat: -16.4965, lng: -68.1345, order: 2, time: '07:15' },
            { name: 'Parque Urbano', address: 'Av. Arce', lat: -16.5050, lng: -68.1300, order: 3, time: '07:30' },
            { name: 'Sopocachi', address: 'Av. 20 de Octubre', lat: -16.5100, lng: -68.1250, order: 4, time: '07:45' },
            { name: 'Zona Norte', address: 'Final Av. Buenos Aires', lat: -16.4800, lng: -68.1200, order: 5, time: '08:00' }
        ]);

        this.createStopsForRoute(2, [
            { name: 'Terminal Sur', address: 'Av. Costanera', lat: -16.5300, lng: -68.0800, order: 1, time: '06:30' },
            { name: 'Villa Fátima', address: 'Av. Juan Pablo II', lat: -16.5200, lng: -68.0900, order: 2, time: '06:50' },
            { name: 'Mercado Lanza', address: 'Calle Lanza', lat: -16.5100, lng: -68.1100, order: 3, time: '07:10' },
            { name: 'Miraflores', address: 'Av. Saavedra', lat: -16.5250, lng: -68.1150, order: 4, time: '07:30' }
        ]);

        this.createStopsForRoute(3, [
            { name: 'Estación Central', address: 'Plaza del Estudiante', lat: -16.5000, lng: -68.1350, order: 1, time: '08:00' },
            { name: 'Prado', address: 'Av. 16 de Julio', lat: -16.5020, lng: -68.1340, order: 2, time: '08:15' },
            { name: 'San Jorge', address: 'Av. Arce', lat: -16.5080, lng: -68.1280, order: 3, time: '08:30' }
        ]);
    }

    createStopsForRoute(routeId, stopsData) {
        stopsData.forEach(stopData => {
            this.stops.push({
                id: Date.now() + Math.random(),
                routeId: routeId,
                ...stopData,
                completed: false,
                completedAt: null
            });
        });
        this.saveStops();
    }

    createDefaultSchedules() {
        const days = [
            { name: 'Lunes', value: 'monday', active: true },
            { name: 'Martes', value: 'tuesday', active: true },
            { name: 'Miércoles', value: 'wednesday', active: true },
            { name: 'Jueves', value: 'thursday', active: true },
            { name: 'Viernes', value: 'friday', active: true },
            { name: 'Sábado', value: 'saturday', active: false },
            { name: 'Domingo', value: 'sunday', active: false }
        ];

        // Asignar rutas a usuarios (choferes)
        const assignments = [
            { userId: 3, routeId: 1, startTime: '07:00', endTime: '15:00' }, // Chofer demo
        ];

        days.forEach(day => {
            assignments.forEach(assignment => {
                this.schedules.push({
                    id: Date.now() + Math.random(),
                    ...assignment,
                    day: day.value,
                    dayName: day.name,
                    active: day.active
                });
            });
        });

        this.saveSchedules();
    }

    // Métodos de carga y guardado
    loadRoutes() {
        const stored = localStorage.getItem('gps_routes');
        return stored ? JSON.parse(stored) : [];
    }

    saveRoutes() {
        localStorage.setItem('gps_routes', JSON.stringify(this.routes));
    }

    loadStops() {
        const stored = localStorage.getItem('gps_stops');
        return stored ? JSON.parse(stored) : [];
    }

    saveStops() {
        localStorage.setItem('gps_stops', JSON.stringify(this.stops));
    }

    loadSchedules() {
        const stored = localStorage.getItem('gps_schedules');
        return stored ? JSON.parse(stored) : [];
    }

    saveSchedules() {
        localStorage.setItem('gps_schedules', JSON.stringify(this.schedules));
    }

    // Obtener ruta asignada a un usuario
    getAssignedRoute(userId) {
        const schedule = this.schedules.find(s => s.userId === userId);
        if (!schedule) return null;

        const route = this.routes.find(r => r.id === schedule.routeId);
        return {
            ...route,
            schedule: schedule
        };
    }

    // Obtener paradas de una ruta
    getRouteStops(routeId) {
        return this.stops
            .filter(s => s.routeId === routeId)
            .sort((a, b) => a.order - b.order);
    }

    // Obtener paradas del día actual
    getTodayStops(userId) {
        const route = this.getAssignedRoute(userId);
        if (!route) return [];

        const today = new Date().toISOString().split('T')[0];
        return this.getRouteStops(route.id).map(stop => ({
            ...stop,
            date: today
        }));
    }

    // Marcar parada como completada
    completeStop(stopId) {
        const stop = this.stops.find(s => s.id === stopId);
        if (stop) {
            stop.completed = true;
            stop.completedAt = new Date();
            this.saveStops();
        }
    }

    // Obtener horarios de un usuario
    getUserSchedule(userId) {
        return this.schedules.filter(s => s.userId === userId);
    }

    // Obtener estadísticas del día
    getTodayStats(userId) {
        const stops = this.getTodayStops(userId);
        const completed = stops.filter(s => s.completed).length;
        const pending = stops.length - completed;

        return {
            total: stops.length,
            completed: completed,
            pending: pending,
            progress: stops.length > 0 ? (completed / stops.length * 100).toFixed(0) : 0
        };
    }
}

// Crear instancia global
const driverRouteManager = new DriverRouteManager();