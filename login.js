// Manejo del formulario de login
document.addEventListener('DOMContentLoaded', () => {
    // Verificar si ya hay sesión activa
    if (authSystem.isAuthenticated()) {
        window.location.href = 'index.html';
        return;
    }

    setupTabs();
    setupForms();
});

// Configurar pestañas
function setupTabs() {
    const tabs = document.querySelectorAll('.tab');
    const forms = document.querySelectorAll('.auth-form');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.dataset.tab;

            // Actualizar pestañas activas
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Mostrar formulario correspondiente
            forms.forEach(form => {
                if (form.id === targetTab + 'Form') {
                    form.classList.add('active');
                } else {
                    form.classList.remove('active');
                }
            });

            // Limpiar alertas
            hideAlert('loginAlert');
            hideAlert('registerAlert');
        });
    });
}

// Configurar formularios
function setupForms() {
    // Formulario de login
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        handleLogin();
    });

    // Formulario de registro
    document.getElementById('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        handleRegister();
    });
}

// Manejar login
function handleLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const remember = document.getElementById('rememberMe').checked;

    if (!username || !password) {
        showAlert('loginAlert', 'Por favor complete todos los campos', 'error');
        return;
    }

    const result = authSystem.login(username, password, remember);

    if (result.success) {
        showAlert('loginAlert', result.message, 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    } else {
        showAlert('loginAlert', result.message, 'error');
    }
}

// Manejar registro
function handleRegister() {
    const username = document.getElementById('registerUsername').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    const role = document.getElementById('registerRole').value;

    // Validaciones
    if (!username || !email || !password || !confirmPassword || !role) {
        showAlert('registerAlert', 'Por favor complete todos los campos', 'error');
        return;
    }

    if (username.length < 3) {
        showAlert('registerAlert', 'El usuario debe tener al menos 3 caracteres', 'error');
        return;
    }

    if (password.length < 6) {
        showAlert('registerAlert', 'La contraseña debe tener al menos 6 caracteres', 'error');
        return;
    }

    if (password !== confirmPassword) {
        showAlert('registerAlert', 'Las contraseñas no coinciden', 'error');
        return;
    }

    const result = authSystem.register(username, email, password, role);

    if (result.success) {
        showAlert('registerAlert', result.message, 'success');
        
        // Limpiar formulario
        document.getElementById('registerForm').reset();
        
        // Cambiar a pestaña de login después de 2 segundos
        setTimeout(() => {
            document.querySelector('.tab[data-tab="login"]').click();
        }, 2000);
    } else {
        showAlert('registerAlert', result.message, 'error');
    }
}

// Mostrar alerta
function showAlert(elementId, message, type) {
    const alert = document.getElementById(elementId);
    alert.textContent = message;
    alert.className = `alert ${type}`;
    alert.style.display = 'block';
}

// Ocultar alerta
function hideAlert(elementId) {
    const alert = document.getElementById(elementId);
    alert.style.display = 'none';
}