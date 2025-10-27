// Simulación de base de datos usando el almacenamiento en memoria
class Database {
    constructor() {
        this.drivers = [];
        this.routes = [];
        this.activeTracking = null;
    }

    // Gestión de Choferes
    addDriver(name, plate) {
        const driver = {
            id: Date.now(),
            name: name,
            plate: plate,
            createdAt: new Date()
        };
        this.drivers.push(driver);
        return driver;
    }

    getDrivers() {
        return this.drivers;
    }

    deleteDriver(id) {
        this.drivers = this.drivers.filter(driver => driver.id !== id);
    }

    getDriverById(id) {
        return this.drivers.find(driver => driver.id === id);
    }

    // Gestión de Rutas
    startRoute(driverId) {
        const driver = this.getDriverById(driverId);
        if (!driver) return null;

        this.activeTracking = {
            id: Date.now(),
            driverId: driverId,
            driverName: driver.name,
            vehiclePlate: driver.plate,
            startTime: new Date(),
            endTime: null,
            coordinates: [],
            distance: 0,
            duration: 0
        };
        return this.activeTracking;
    }

    addCoordinate(lat, lng) {
        if (!this.activeTracking) return;
        
        const coord = {
            lat: lat,
            lng: lng,
            timestamp: new Date()
        };
        
        this.activeTracking.coordinates.push(coord);

        // Calcular distancia si hay coordenadas previas
        if (this.activeTracking.coordinates.length > 1) {
            const prevCoord = this.activeTracking.coordinates[this.activeTracking.coordinates.length - 2];
            const distance = this.calculateDistance(
                prevCoord.lat, prevCoord.lng,
                coord.lat, coord.lng
            );
            this.activeTracking.distance += distance;
        }
    }

    stopRoute() {
        if (!this.activeTracking) return null;

        this.activeTracking.endTime = new Date();
        this.activeTracking.duration = Math.floor(
            (this.activeTracking.endTime - this.activeTracking.startTime) / 1000
        );

        this.routes.push({...this.activeTracking});
        const completedRoute = {...this.activeTracking};
        this.activeTracking = null;
        
        return completedRoute;
    }

    getActiveTracking() {
        return this.activeTracking;
    }

    getRoutes(filters = {}) {
        let filtered = [...this.routes];

        if (filters.date) {
            filtered = filtered.filter(route => {
                const routeDate = new Date(route.startTime).toDateString();
                const filterDate = new Date(filters.date).toDateString();
                return routeDate === filterDate;
            });
        }

        if (filters.driverId) {
            filtered = filtered.filter(route => route.driverId === filters.driverId);
        }

        return filtered.sort((a, b) => b.startTime - a.startTime);
    }

    // Calcular distancia entre dos coordenadas (fórmula de Haversine)
    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371; // Radio de la Tierra en km
        const dLat = this.toRad(lat2 - lat1);
        const dLon = this.toRad(lon2 - lon1);
        
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
                  Math.sin(dLon / 2) * Math.sin(dLon / 2);
        
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    toRad(degrees) {
        return degrees * (Math.PI / 180);
    }
}

// Crear instancia global de la base de datos
const db = new Database();