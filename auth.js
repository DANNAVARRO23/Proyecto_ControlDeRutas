// Sistema de autenticación
class AuthSystem {
    constructor() {
        this.users = this.loadUsers();
        this.currentUser = this.loadCurrentUser();
        this.initializeDefaultUsers();
    }

    // Inicializar usuarios por defecto
    initializeDefaultUsers() {
        const defaultUsers = [
            {
                id: 1,
                username: 'admin',
                email: 'admin@rutas.com',
                password: 'admin123',
                role: 'admin',
                fullName: 'Administrador',
                createdAt: new Date()
            },
            {
                id: 2,
                username: 'supervisor',
                email: 'supervisor@rutas.com',
                password: 'super123',
                role: 'supervisor',
                fullName: 'Supervisor',
                createdAt: new Date()
            },
            {
                id: 3,
                username: 'chofer',
                email: 'chofer@rutas.com',
                password: 'chofer123',
                role: 'driver',
                fullName: 'Chofer Demo',
                createdAt: new Date()
            }
        ];

        // Solo agregar usuarios por defecto si no existen
        if (this.users.length === 0) {
            this.users = defaultUsers;
            this.saveUsers();
        }
    }

    // Cargar usuarios desde memoria
    loadUsers() {
        const stored = localStorage.getItem('gps_users');
        return stored ? JSON.parse(stored) : [];
    }

    // Guardar usuarios en memoria
    saveUsers() {
        localStorage.setItem('gps_users', JSON.stringify(this.users));
    }

    // Cargar usuario actual
    loadCurrentUser() {
        const stored = localStorage.getItem('gps_current_user');
        return stored ? JSON.parse(stored) : null;
    }

    // Guardar usuario actual
    saveCurrentUser(user) {
        localStorage.setItem('gps_current_user', JSON.stringify(user));
        this.currentUser = user;
    }

    // Registrar nuevo usuario
    register(username, email, password, role) {
        // Validar que el usuario no exista
        if (this.users.find(u => u.username === username)) {
            return {
                success: false,
                message: 'El nombre de usuario ya está en uso'
            };
        }

        if (this.users.find(u => u.email === email)) {
            return {
                success: false,
                message: 'El email ya está registrado'
            };
        }

        // Crear nuevo usuario
        const newUser = {
            id: Date.now(),
            username: username,
            email: email,
            password: password, // En producción, esto debería estar encriptado
            role: role,
            fullName: username,
            createdAt: new Date()
        };

        this.users.push(newUser);
        this.saveUsers();

        return {
            success: true,
            message: 'Usuario registrado exitosamente',
            user: newUser
        };
    }

    // Iniciar sesión
    login(username, password, remember = false) {
        const user = this.users.find(u => 
            u.username === username && u.password === password
        );

        if (!user) {
            return {
                success: false,
                message: 'Usuario o contraseña incorrectos'
            };
        }

        // Guardar sesión
        this.saveCurrentUser(user);

        if (remember) {
            localStorage.setItem('gps_remember', 'true');
        }

        return {
            success: true,
            message: 'Inicio de sesión exitoso',
            user: user
        };
    }

    // Cerrar sesión
    logout() {
        localStorage.removeItem('gps_current_user');
        localStorage.removeItem('gps_remember');
        this.currentUser = null;
    }

    // Verificar si hay sesión activa
    isAuthenticated() {
        return this.currentUser !== null;
    }

    // Obtener usuario actual
    getCurrentUser() {
        return this.currentUser;
    }

    // Verificar permisos por rol
    hasPermission(requiredRole) {
        if (!this.currentUser) return false;

        const roles = {
            'admin': 3,
            'supervisor': 2,
            'driver': 1
        };

        return roles[this.currentUser.role] >= roles[requiredRole];
    }
}

// Crear instancia global del sistema de autenticación
const authSystem = new AuthSystem();