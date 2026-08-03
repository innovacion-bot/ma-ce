/* ============================================================
   SISTEMA DE AUTENTICACIÓN
   ============================================================ */

function handleLogin(e) {
    e.preventDefault();

    var email = document.getElementById('loginEmail').value.trim();
    var password = document.getElementById('loginPass').value.trim();
    var errorDiv = document.getElementById('loginError');
    var loginBtn = document.getElementById('loginBtn');

    if (!email || !password) {
        errorDiv.textContent = 'Por favor ingresa correo y contraseña';
        errorDiv.classList.add('show');
        return;
    }

    cargarUsuariosDesdeStorage();

    var username = getUserByEmail(email);

    if (username && USER_CREDENTIALS[username] && USER_CREDENTIALS[username].password === password) {
        if (!USERS_DB[username]) {
            errorDiv.textContent = 'Usuario no encontrado en el sistema';
            errorDiv.classList.add('show');
            return;
        }

        if (USERS_DB[username].estado === 'Inactivo') {
            errorDiv.textContent = 'Usuario inactivo. Contacta al administrador.';
            errorDiv.classList.add('show');
            return;
        }

        errorDiv.classList.remove('show');
        loginBtn.disabled = true;
        loginBtn.textContent = 'Ingresando...';

        guardarSesion(username);

        setTimeout(function() {
            window.location.href = 'index.html';
        }, 500);

    } else {
        errorDiv.textContent = 'Correo o contraseña incorrectos';
        errorDiv.classList.add('show');
        document.getElementById('loginPass').value = '';
        document.getElementById('loginPass').focus();
    }
}

// ============================================================
// INICIALIZAR LOGIN
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
    cargarUsuariosDesdeStorage();
    
    var loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    var session = obtenerSesion();
    if (session && USERS_DB[session] && USERS_DB[session].estado === 'Activo') {
        window.location.href = 'index.html';
    }
});