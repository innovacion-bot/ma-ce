/* =====================================================
   STORAGE - PERSISTENCIA DE DATOS (VERSIÓN LOCALSTORAGE)
   ===================================================== */

var STORAGE_KEY = 'mace_clientes';
var USERS_STORAGE_KEY = 'mace_users_db';
var CREDENTIALS_STORAGE_KEY = 'mace_credentials_db';
var SESSION_KEY = 'mace_session';
var COUNTER_KEY = 'mace_contador';
var TAREAS_STORAGE_KEY = 'mace_tareas';
var PRODUCTOS_STORAGE_KEY = 'mace_productos';
var PRODUCTOS_COUNTER_KEY = 'mace_contador_productos';
var PRODUCTOS_VERSION_KEY = 'mace_productos_version';
var PRODUCTOS_VERSION_ACTUAL = 'textiles-2026-v1';
var VENTAS_STORAGE_KEY = 'mace_ventas';
var VENTAS_COUNTER_KEY = 'mace_contador_ventas';
var REMISIONES_STORAGE_KEY = 'mace_remisiones';
var REMISIONES_COUNTER_KEY = 'mace_contador_remisiones';
var CANCELACIONES_STORAGE_KEY = 'mace_cancelaciones';

// ======================================
// FUNCIONES DE CARGA/GUARDADO - USUARIOS
// ======================================

function cargarUsuariosDesdeStorage() {
    try {
        var usersData = localStorage.getItem(USERS_STORAGE_KEY);
        if (usersData) {
            var parsed = JSON.parse(usersData);
            for (var key in parsed) {
                if (parsed.hasOwnProperty(key)) {
                    USERS_DB[key] = parsed[key];
                }
            }
        }
        
        var credsData = localStorage.getItem(CREDENTIALS_STORAGE_KEY);
        if (credsData) {
            var parsedCreds = JSON.parse(credsData);
            for (var key in parsedCreds) {
                if (parsedCreds.hasOwnProperty(key)) {
                    USER_CREDENTIALS[key] = parsedCreds[key];
                }
            }
        }
        
        if (Object.keys(USERS_DB).length === 0) {
            initDefaultUsers();
            guardarUsuariosEnStorage();
        }
        
        return true;
    } catch (e) {
        console.error('Error al cargar usuarios:', e);
        initDefaultUsers();
        guardarUsuariosEnStorage();
        return false;
    }
}

function guardarUsuariosEnStorage() {
    try {
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(USERS_DB));
        localStorage.setItem(CREDENTIALS_STORAGE_KEY, JSON.stringify(USER_CREDENTIALS));
        return true;
    } catch (e) {
        console.error('Error al guardar usuarios:', e);
        return false;
    }
}

// ============================================================
// FUNCIONES DE CARGA/GUARDADO - CLIENTES
// ============================================================
function cargarClientesDesdeStorage() {
    try {
        var data = localStorage.getItem(STORAGE_KEY);
        if (data) {
            CLIENTES = JSON.parse(data);
        } else {
            CLIENTES = getDefaultClientes();
            guardarClientesEnStorage();
        }
        
        var counter = localStorage.getItem(COUNTER_KEY);
        if (counter) {
            contadorClientes = parseInt(counter, 10);
        } else {
            var maxNum = 0;
            for (var i = 0; i < CLIENTES.length; i++) {
                var c = CLIENTES[i];
                var n = parseInt(String(c.id).replace('NC-', ''), 10);
                if (!isNaN(n) && n > maxNum) maxNum = n;
            }
            contadorClientes = maxNum;
            localStorage.setItem(COUNTER_KEY, String(contadorClientes));
        }
        
        window.CLIENTES = CLIENTES;
        return true;
    } catch (error) {
        console.error('Error al cargar clientes:', error);
        CLIENTES = getDefaultClientes();
        guardarClientesEnStorage();
        return false;
    }
}

function guardarClientesEnStorage() {
    marcarGuardando('guardando');
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(CLIENTES));
        localStorage.setItem(COUNTER_KEY, String(contadorClientes));
        marcarGuardando('ok');
        return true;
    } catch (error) {
        marcarGuardando('error');
        console.error('Error al guardar clientes:', error);
        return false;
    }
}

// ============================================================
// FUNCIONES DE CARGA/GUARDADO - TAREAS
// ============================================================
function cargarTareasDesdeStorage() {
    try {
        var data = localStorage.getItem(TAREAS_STORAGE_KEY);
        if (data) {
            TAREAS = JSON.parse(data);
        } else {
            TAREAS = [];
            initDefaultTareas();
            guardarTareasEnStorage();
        }
        window.TAREAS = TAREAS;
        return true;
    } catch (e) {
        console.error('Error al cargar tareas:', e);
        TAREAS = [];
        initDefaultTareas();
        guardarTareasEnStorage();
        return false;
    }
}

function guardarTareasEnStorage() {
    try {
        localStorage.setItem(TAREAS_STORAGE_KEY, JSON.stringify(TAREAS));
        return true;
    } catch (e) {
        console.error('Error al guardar tareas:', e);
        return false;
    }
}

// ============================================================
// FUNCIONES DE CARGA/GUARDADO - PRODUCTOS (INVENTARIO)
// ============================================================
function cargarProductosDesdeStorage() {
    try {
        var versionGuardada = localStorage.getItem(PRODUCTOS_VERSION_KEY);
        var data = localStorage.getItem(PRODUCTOS_STORAGE_KEY);

        if (data && versionGuardada === PRODUCTOS_VERSION_ACTUAL) {
            PRODUCTOS = JSON.parse(data);
        } else {
            PRODUCTOS = getDefaultProductos();
            localStorage.setItem(PRODUCTOS_VERSION_KEY, PRODUCTOS_VERSION_ACTUAL);
            guardarProductosEnStorage();
        }

        var counter = localStorage.getItem(PRODUCTOS_COUNTER_KEY);
        if (counter) {
            contadorProductos = parseInt(counter, 10);
        } else {
            var maxNum = 0;
            for (var i = 0; i < PRODUCTOS.length; i++) {
                var n = parseInt(String(PRODUCTOS[i].id).replace('PROD-', ''), 10);
                if (!isNaN(n) && n > maxNum) maxNum = n;
            }
            contadorProductos = maxNum;
            localStorage.setItem(PRODUCTOS_COUNTER_KEY, String(contadorProductos));
        }

        window.PRODUCTOS = PRODUCTOS;
        return true;
    } catch (e) {
        console.error('Error al cargar productos:', e);
        PRODUCTOS = getDefaultProductos();
        guardarProductosEnStorage();
        return false;
    }
}

function guardarProductosEnStorage() {
    marcarGuardando('guardando');
    try {
        localStorage.setItem(PRODUCTOS_STORAGE_KEY, JSON.stringify(PRODUCTOS));
        localStorage.setItem(PRODUCTOS_COUNTER_KEY, String(contadorProductos));
        marcarGuardando('ok');
        return true;
    } catch (e) {
        marcarGuardando('error');
        console.error('Error al guardar productos:', e);
        return false;
    }
}

// ============================================================
// FUNCIONES DE CARGA/GUARDADO - VENTAS
// ============================================================
function cargarVentasDesdeStorage() {
    try {
        var data = localStorage.getItem(VENTAS_STORAGE_KEY);
        if (data) {
            VENTAS = JSON.parse(data);
        } else {
            VENTAS = [];
            guardarVentasEnStorage();
        }
        var counter = localStorage.getItem(VENTAS_COUNTER_KEY);
        if (counter) {
            contadorVentas = parseInt(counter, 10);
        } else {
            contadorVentas = 0;
            localStorage.setItem(VENTAS_COUNTER_KEY, String(contadorVentas));
        }
        window.VENTAS = VENTAS;
        return true;
    } catch (e) {
        console.error('Error al cargar ventas:', e);
        VENTAS = [];
        contadorVentas = 0;
        guardarVentasEnStorage();
        return false;
    }
}

function guardarVentasEnStorage() {
    try {
        localStorage.setItem(VENTAS_STORAGE_KEY, JSON.stringify(VENTAS));
        localStorage.setItem(VENTAS_COUNTER_KEY, String(contadorVentas));
        return true;
    } catch (e) {
        console.error('Error al guardar ventas:', e);
        return false;
    }
}

// ============================================================
// FUNCIONES DE CARGA/GUARDADO - NOTAS DE REMISIÓN
// ============================================================
function cargarRemisionesDesdeStorage() {
    try {
        var data = localStorage.getItem(REMISIONES_STORAGE_KEY);
        if (data) {
            REMISIONES = JSON.parse(data);
        } else {
            REMISIONES = [];
            guardarRemisionesEnStorage();
        }
        var counter = localStorage.getItem(REMISIONES_COUNTER_KEY);
        if (counter) {
            contadorRemisiones = parseInt(counter, 10);
        } else {
            contadorRemisiones = 0;
            localStorage.setItem(REMISIONES_COUNTER_KEY, String(contadorRemisiones));
        }
        window.REMISIONES = REMISIONES;
        return true;
    } catch (e) {
        console.error('Error al cargar remisiones:', e);
        REMISIONES = [];
        contadorRemisiones = 0;
        guardarRemisionesEnStorage();
        return false;
    }
}

function guardarRemisionesEnStorage() {
    try {
        localStorage.setItem(REMISIONES_STORAGE_KEY, JSON.stringify(REMISIONES));
        localStorage.setItem(REMISIONES_COUNTER_KEY, String(contadorRemisiones));
        return true;
    } catch (e) {
        console.error('Error al guardar remisiones:', e);
        return false;
    }
}

// ===========================================
// FUNCIONES DE CARGA/GUARDADO - CANCELACIONES 
// ===========================================
function cargarCancelacionesDesdeStorage() {
    try {
        var data = localStorage.getItem(CANCELACIONES_STORAGE_KEY);
        if (data) {
            CANCELACIONES = JSON.parse(data);
        } else {
            CANCELACIONES = [];
            guardarCancelacionesEnStorage();
        }
        window.CANCELACIONES = CANCELACIONES;
        return true;
    } catch (e) {
        console.error('Error al cargar cancelaciones:', e);
        CANCELACIONES = [];
        guardarCancelacionesEnStorage();
        return false;
    }
}

function guardarCancelacionesEnStorage() {
    try {
        localStorage.setItem(CANCELACIONES_STORAGE_KEY, JSON.stringify(CANCELACIONES));
        return true;
    } catch (e) {
        console.error('Error al guardar cancelaciones:', e);
        return false;
    }
}

// ============================================================
// FUNCIONES DE SESIÓN
// ============================================================
function guardarSesion(username) {
    localStorage.setItem(SESSION_KEY, username);
}

function obtenerSesion() {
    return localStorage.getItem(SESSION_KEY);
}

function limpiarSesion() {
    localStorage.removeItem(SESSION_KEY);
}

// ============================================================
// FUNCIONES DE SINCRONIZACIÓN (ACTUALIZADO)
// ============================================================
function marcarGuardando(estado) {
    var dot = document.getElementById('syncDot');
    var label = document.getElementById('syncLabel');
    if (!dot || !label) return;
    if (estado === 'guardando') {
        dot.classList.add('saving');
        label.textContent = 'Guardando...';
    } else if (estado === 'error') {
        dot.classList.remove('saving');
        label.textContent = 'Error';
    } else {
        dot.classList.remove('saving');
        label.textContent = 'Guardado';
    }
}

function sincronizarTodo() {
    guardarUsuariosEnStorage();
    guardarClientesEnStorage();
    guardarTareasEnStorage();
    guardarProductosEnStorage();
    guardarVentasEnStorage();
    guardarRemisionesEnStorage();
    guardarCancelacionesEnStorage();
}

// ==========================
// EXPOSER PARA ACCESO GLOBAL
// ==========================
window.cargarUsuariosDesdeStorage = cargarUsuariosDesdeStorage;
window.guardarUsuariosEnStorage = guardarUsuariosEnStorage;
window.cargarClientesDesdeStorage = cargarClientesDesdeStorage;
window.guardarClientesEnStorage = guardarClientesEnStorage;
window.cargarTareasDesdeStorage = cargarTareasDesdeStorage;
window.guardarTareasEnStorage = guardarTareasEnStorage;
window.cargarProductosDesdeStorage = cargarProductosDesdeStorage;
window.guardarProductosEnStorage = guardarProductosEnStorage;
window.cargarVentasDesdeStorage = cargarVentasDesdeStorage;
window.guardarVentasEnStorage = guardarVentasEnStorage;
window.cargarRemisionesDesdeStorage = cargarRemisionesDesdeStorage;
window.guardarRemisionesEnStorage = guardarRemisionesEnStorage;
window.cargarCancelacionesDesdeStorage = cargarCancelacionesDesdeStorage;
window.guardarCancelacionesEnStorage = guardarCancelacionesEnStorage;
window.guardarSesion = guardarSesion;
window.obtenerSesion = obtenerSesion;
window.limpiarSesion = limpiarSesion;
window.sincronizarTodo = sincronizarTodo;

