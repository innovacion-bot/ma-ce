/* APP - INICIALIZACIÓN Y CONTROL PRINCIPAL */

var ESTADO = {
    rolActual: null,
    vistaActual: 'panel',
    busqueda: '',
    filtroEstatus: '',
    ultimoIdGuardado: null,
    clienteSeleccionado: null,
    modoEdicion: false,
    clienteEditando: null,
    invBusqueda: '',
    invFiltro: 'todo',
    invColorFiltro: 'todos' // NUEVO: filtro por color
};

window.ESTADO = ESTADO;

/* NAVEGACIÓN */
function cambiarVista(nombreVista) {
    if (nombreVista === 'configuracion') {
        if (!hasPermission(currentUser, 'verConfiguracion')) {
            mostrarToast('No tienes permiso para acceder a Configuración');
            return;
        }
    }

    document.querySelectorAll('.view').forEach(function(v) { v.classList.remove('active'); });
    document.getElementById('view-inicio').classList.remove('active');

    if (nombreVista === 'inicio') {
        document.getElementById('view-inicio').classList.add('active');
    } else {
        var viewEl = document.getElementById('view-' + nombreVista);
        if (viewEl) viewEl.classList.add('active');
    }

    document.querySelectorAll('.sidebar-nav .nav-item[data-view]').forEach(function(item) {
        item.classList.toggle('active', item.dataset.view === nombreVista);
    });

    var nombres = { inicio: 'Portal MA&CE', panel: 'Dashboard', clientes: 'Clientes', nuevo: 'Nuevo cliente', campo: 'Kanban', finanzas: 'Finanzas y contabilidad', inventario: 'Inventario', programacion: 'Programación', configuracion: 'Configuración', ventas: 'Ventas' };
    document.getElementById('breadcrumbCurrent').textContent = nombres[nombreVista] || nombreVista;

    var toolbar = document.getElementById('toolbar');
    var toolbarInventario = document.getElementById('toolbarInventario');
    var toolbarVentas = document.getElementById('toolbarVentas');
    var modulosClientes = ['panel', 'clientes', 'nuevo', 'campo', 'finanzas'];

    if (toolbar) toolbar.style.display = 'none';
    if (toolbarInventario) toolbarInventario.style.display = 'none';
    if (toolbarVentas) toolbarVentas.style.display = 'none';

    if (nombreVista === 'inventario') {
        if (!hasPermission(currentUser, 'verInventario')) {
            mostrarToast('No tienes permiso para acceder al Inventario');
            return;
        }
        if (toolbarInventario) {
            toolbarInventario.style.display = 'flex';
            var invSearch = document.getElementById('inventarioSearchInput');
            if (invSearch) invSearch.value = ESTADO.invBusqueda;
            var invFilter = document.getElementById('inventarioFilterSelect');
            if (invFilter) invFilter.value = ESTADO.invFiltro;
            var invColorFilter = document.getElementById('inventarioColorFilter');
            if (invColorFilter) invColorFilter.value = ESTADO.invColorFiltro;
        }
        if (typeof pintarInventario === 'function') pintarInventario();
    } else if (nombreVista === 'programacion') {
        if (!hasPermission(currentUser, 'verProgramacion')) {
            mostrarToast('No tienes permiso para acceder a Programación');
            return;
        }
        if (typeof pintarProgramacion === 'function') pintarProgramacion();
    } else if (nombreVista === 'ventas') {
        if (!hasPermission(currentUser, 'verVentas')) {
            mostrarToast('No tienes permiso para acceder a Ventas');
            return;
        }
        if (toolbarVentas) toolbarVentas.style.display = 'flex';
        if (typeof renderVentas === 'function') renderVentas();
    } else if (modulosClientes.indexOf(nombreVista) !== -1) {
        if (nombreVista === 'campo' || nombreVista === 'finanzas') {
            if (nombreVista === 'campo' && typeof initPipelineView === 'function') {
                initPipelineView();
            }
            if (nombreVista === 'finanzas' && typeof pintarFinanzas === 'function') {
                pintarFinanzas();
            }
        } else {
            if (toolbar) toolbar.style.display = 'flex';
            if (ESTADO.busqueda) {
                document.getElementById('searchInput').value = ESTADO.busqueda;
            }
            actualizarBotonesPermisos();
        }
    } else {
        // Otras vistas sin toolbar
    }

    if (nombreVista !== 'nuevo') {
        resetearFormularioEdicion();
    }

    ESTADO.vistaActual = nombreVista;
    cerrarDetalle();
}

function irAInicio() {
    cambiarVista('inicio');
}

function resetearFormularioEdicion() {
    ESTADO.modoEdicion = false;
    ESTADO.clienteEditando = null;
    document.getElementById('editId').value = '';
    document.getElementById('formSubtitle').textContent = 'Campos obligatorios marcados con *';
    document.getElementById('saveClientBtn').textContent = 'Guardar cliente';
    document.getElementById('autoClientId').textContent = 'Se genera automáticamente al guardar';
    
    var historial = document.getElementById('historialContainer');
    if (historial) historial.style.display = 'none';
    
    limpiarDatosFiscales();
    actualizarEstadoBotonFiscal();
}

// ============================
// ACTUALIZAR SESIÓN Y PERMISOS 
// ============================
function actualizarSesion() {
    aplicarPermisosSidebar();
}

function aplicarPermisosSidebar() {
    var items = document.querySelectorAll('.sidebar-nav .nav-item[data-perm]');
    items.forEach(function(item) {
        var perm = item.dataset.perm;
        if (perm) {
            var tienePermiso = hasPermission(currentUser, perm);
            item.style.display = tienePermiso ? 'flex' : 'none';
        }
    });
    
    // Árbol de clientes
    var treeToggleClientes = document.getElementById('treeToggleClientes');
    var childrenClientes = document.querySelectorAll('#treeChildrenClientes .nav-item[data-perm]');
    var algunVisibleClientes = false;
    childrenClientes.forEach(function(child) {
        var perm = child.dataset.perm;
        if (perm && hasPermission(currentUser, perm)) {
            algunVisibleClientes = true;
        }
    });
    if (treeToggleClientes) {
        treeToggleClientes.style.display = algunVisibleClientes ? 'flex' : 'none';
    }
    var treeChildrenClientes = document.getElementById('treeChildrenClientes');
    if (treeChildrenClientes) {
        var visiblesClientes = treeChildrenClientes.querySelectorAll('.nav-item[data-perm]');
        var hayAlgunoClientes = false;
        visiblesClientes.forEach(function(child) {
            if (child.style.display !== 'none') hayAlgunoClientes = true;
        });
        if (!hayAlgunoClientes) {
            treeChildrenClientes.classList.remove('open');
            var arrowClientes = treeToggleClientes.querySelector('.arrow');
            if (arrowClientes) arrowClientes.classList.remove('open');
        } else {
            treeChildrenClientes.classList.add('open');
            var arrowClientes = treeToggleClientes.querySelector('.arrow');
            if (arrowClientes) arrowClientes.classList.add('open');
        }
    }

    // Árbol de inventario
    var treeToggleInventario = document.getElementById('treeToggleInventario');
    var childrenInventario = document.querySelectorAll('#treeChildrenInventario .nav-item[data-perm]');
    var algunVisibleInventario = false;
    childrenInventario.forEach(function(child) {
        var perm = child.dataset.perm;
        if (perm && hasPermission(currentUser, perm)) {
            algunVisibleInventario = true;
        }
    });
    if (treeToggleInventario) {
        treeToggleInventario.style.display = algunVisibleInventario ? 'flex' : 'none';
    }
    var treeChildrenInventario = document.getElementById('treeChildrenInventario');
    if (treeChildrenInventario) {
        var visiblesInventario = treeChildrenInventario.querySelectorAll('.nav-item[data-perm]');
        var hayAlgunoInventario = false;
        visiblesInventario.forEach(function(child) {
            if (child.style.display !== 'none') hayAlgunoInventario = true;
        });
        if (!hayAlgunoInventario) {
            treeChildrenInventario.classList.remove('open');
            var arrowInventario = treeToggleInventario.querySelector('.arrow');
            if (arrowInventario) arrowInventario.classList.remove('open');
        } else {
            treeChildrenInventario.classList.add('open');
            var arrowInventario = treeToggleInventario.querySelector('.arrow');
            if (arrowInventario) arrowInventario.classList.add('open');
        }
    }

    var configItem = document.querySelector('.sidebar-nav .nav-item[data-view="configuracion"]');
    if (configItem) {
        configItem.style.display = hasPermission(currentUser, 'verConfiguracion') ? 'flex' : 'none';
    }
}

function actualizarBotonesPermisos() {
    var user = USERS_DB[currentUser];
    if (!user) return;

    var btnNuevoCliente = document.getElementById('btnNuevoCliente');
    var tienePermisoCrear = hasPermission(currentUser, 'crearClientes');
    if (btnNuevoCliente) {
        btnNuevoCliente.style.display = tienePermisoCrear ? 'inline-flex' : 'none';
    }

    var btnExport = document.getElementById('btnExport');
    var tienePermisoExport = user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador';
    if (btnExport) {
        btnExport.style.display = tienePermisoExport ? 'inline-flex' : 'none';
    }
}

// ============================================================
// FUNCIONES DE NAVEGACIÓN DEL SUBMENÚ DE CONFIGURACIÓN
// ============================================================
function mostrarMenuConfig() {
    document.getElementById('configMenuWrapper').style.display = 'block';
    document.querySelectorAll('.config-subview').forEach(function(el) {
        el.style.display = 'none';
    });
    document.querySelectorAll('.config-card').forEach(function(card) {
        card.classList.remove('active');
    });
    document.getElementById('configTitle').textContent = 'Configuración del sistema';
    document.getElementById('configSubtitle').textContent = 'Selecciona una categoría para gestionar';
    document.getElementById('breadcrumbCurrent').textContent = 'Configuración';
}

function mostrarSubVista(targetId) {
    document.getElementById('configMenuWrapper').style.display = 'none';
    document.querySelectorAll('.config-subview').forEach(function(el) {
        el.style.display = 'none';
    });
    var target = document.getElementById(targetId);
    if (target) {
        target.style.display = 'block';
    }
    var nombres = {
        'subUsuarios': 'Usuarios',
        'subSistema': 'Sistema',
        'subPersonalizacion': 'Personalización',
        'subSeguridad': 'Seguridad',
        'subLogs': 'Logs',
        'subRespaldos': 'Respaldos',
        'subNotificaciones': 'Notificaciones',
        'subAPI': 'API'
    };
    var title = nombres[targetId] || 'Configuración';
    document.getElementById('configTitle').textContent = title;
    document.getElementById('configSubtitle').textContent = 'Gestionando ' + title.toLowerCase();
    document.getElementById('breadcrumbCurrent').textContent = title;
}

// ============================================================
// FUNCIÓN PARA FORMAR NOMBRE COMPLETO
// ============================================================
function formarNombreCompleto(nombre, apellidoPaterno, apellidoMaterno) {
    var partes = [];
    if (nombre && nombre.trim() !== '') partes.push(nombre.trim());
    if (apellidoPaterno && apellidoPaterno.trim() !== '') partes.push(apellidoPaterno.trim());
    if (apellidoMaterno && apellidoMaterno.trim() !== '') partes.push(apellidoMaterno.trim());
    return partes.join(' ');
}

// ============================================================
// FUNCIÓN EDitar CLIENTE
// ============================================================
function editarCliente(clienteId) {
    if (!clienteId) {
        mostrarToast('ID de cliente no válido');
        return;
    }
    
    var user = USERS_DB[currentUser];
    if (!user) {
        mostrarToast('Usuario no autenticado');
        return;
    }

    var tienePermiso = hasPermission(currentUser, 'editarClientes');
    if (!tienePermiso) {
        mostrarToast('No tienes permiso para editar clientes');
        return;
    }

    var cliente = CLIENTES.find(function(c) { return c.id === clienteId; });
    if (!cliente) {
        mostrarToast('Cliente no encontrado');
        return;
    }

    if (!canViewClient(currentUser, cliente.vendedor)) {
        mostrarToast('No tienes acceso a este cliente');
        return;
    }

    ESTADO.modoEdicion = true;
    ESTADO.clienteEditando = clienteId;
    
    var form = document.getElementById('clientForm');
    document.getElementById('editId').value = clienteId;
    document.getElementById('autoClientId').textContent = cliente.id;
    document.getElementById('formSubtitle').textContent = 'Editando cliente - Modifica los campos necesarios';
    document.getElementById('saveClientBtn').textContent = 'Actualizar cliente';
    
    var nombreCompleto = cliente.nombre || '';
    var partesNombre = nombreCompleto.split(' ');
    
    var nombre = '';
    var apellidoPaterno = '';
    var apellidoMaterno = '';
    
    if (partesNombre.length === 1) {
        nombre = partesNombre[0];
    } else if (partesNombre.length === 2) {
        nombre = partesNombre[0];
        apellidoPaterno = partesNombre[1];
    } else if (partesNombre.length >= 3) {
        nombre = partesNombre[0];
        apellidoPaterno = partesNombre.slice(1, partesNombre.length - 1).join(' ');
        apellidoMaterno = partesNombre[partesNombre.length - 1];
    }
    
    form.prefijo.value = cliente.prefijo || '';
    document.getElementById('nombreInput').value = nombre;
    document.getElementById('apellidoPaternoInput').value = apellidoPaterno;
    document.getElementById('apellidoMaternoInput').value = apellidoMaterno;
    form.nombreComercial.value = cliente.nombreComercial || '';
    form.giro.value = cliente.giro || '';
    form.nivelPrecio.value = cliente.nivelPrecio || '';
    form.estatus.value = cliente.estatus || '';
    form.comportamiento.value = cliente.comportamiento || '';
    form.origen.value = cliente.origen || '';
    form.comentarios.value = cliente.comentarios || '';
    form.vendedor.value = cliente.vendedor || '';
    form.seguimiento.value = cliente.seguimiento || '';
    form.nivelCompra.value = cliente.nivelCompra || '';
    form.condicionesPago.value = cliente.condicionesPago || '';
    form.lineaCredito.value = cliente.lineaCredito || '';
    form.noTiendas.value = cliente.noTiendas || '';
    form.paqueteriaPreferencia.value = cliente.paqueteriaPreferencia || '';
    form.factura.value = cliente.factura || '';
    form.celular.value = cliente.celular || '';
    form.correo.value = cliente.correo || '';
    form.oficina.value = cliente.oficina || '';
    
    var historial = document.getElementById('historialContainer');
    if (historial) {
        historial.style.display = 'block';
        document.getElementById('ultimaCompraDisplay').textContent = cliente.ultimaActualizacion || cliente.fechaVinculacion || 'Sin compras';
        document.getElementById('montoTotalDisplay').textContent = '$' + (cliente.volumenCompras || 0).toLocaleString();
        document.getElementById('numPedidosDisplay').textContent = cliente.numPedidos || 0;
        document.getElementById('saldoPendienteDisplay').textContent = '$' + (cliente.saldoPendiente || 0).toLocaleString();
    }
    
    if (cliente.factura === 'Sí') {
        datosFiscales.rfc = cliente.rfc || '';
        datosFiscales.cp = cliente.domicilioFiscal?.cp || '';
        datosFiscales.razonSocial = cliente.razonSocial || '';
        datosFiscales.regimenFiscal = cliente.regimenFiscal || '';
        datosFiscales.correo = cliente.correo || '';
        datosFiscales.usoCFDI = cliente.usoCFDI || '';
        datosFiscales.constanciaNombre = cliente.constanciaFiscal || '';
        datosFiscales.constanciaBase64 = cliente.constanciaBase64 || '';
        
        if (cliente.constanciaFiscal) {
            document.getElementById('constanciaPreview').style.display = 'flex';
            document.getElementById('constanciaFileName').textContent = cliente.constanciaFiscal;
        }
        
        document.getElementById('rfcModalInput').value = datosFiscales.rfc;
        document.getElementById('cpModalInput').value = datosFiscales.cp;
        document.getElementById('razonSocialModalInput').value = datosFiscales.razonSocial;
        document.getElementById('regimenFiscalModalSelect').value = datosFiscales.regimenFiscal;
        document.getElementById('correoModalInput').value = datosFiscales.correo;
        document.getElementById('usoCFDIModalSelect').value = datosFiscales.usoCFDI;
        
        actualizarRequeridosFiscales();
        actualizarEstadoBotonFiscal();
    }
    
    form.domTipo.value = cliente.domicilio.tipo || '';
    form.domCP.value = cliente.domicilio.cp || '';
    form.domCalle.value = cliente.domicilio.calle || '';
    form.domNoExt.value = cliente.domicilio.noExt || '';
    form.domNoInt.value = cliente.domicilio.noInt || '';
    form.domColonia.value = cliente.domicilio.colonia || '';
    form.domCiudad.value = cliente.domicilio.ciudadMunicipio || '';
    form.domEstado.value = cliente.domicilio.estado || '';
    form.domPais.value = cliente.domicilio.pais || 'México';
    form.domReferencias.value = cliente.domicilio.referencias || '';
    

    toggleDatosFiscales();
    
    cambiarVista('nuevo');
    pintarPermisosFormulario();
    mostrarToast('Cliente cargado para edición');
}

function eliminarCliente(clienteId) {
    if (!clienteId) return;
    
    var user = USERS_DB[currentUser];
    var tienePermiso = hasPermission(currentUser, 'eliminarClientes');
    if (!tienePermiso) {
        mostrarToast('No tienes permiso para eliminar clientes');
        return;
    }

    var cliente = CLIENTES.find(function(c) { return c.id === clienteId; });
    if (!cliente) {
        mostrarToast('Cliente no encontrado');
        return;
    }

    if (!canViewClient(currentUser, cliente.vendedor)) {
        mostrarToast('No tienes acceso a este cliente');
        return;
    }

    if (confirm('¿Estás seguro de eliminar al cliente "' + cliente.nombre + '" (' + cliente.id + ')? Esta acción no se puede deshacer.')) {
        var index = CLIENTES.indexOf(cliente);
        if (index !== -1) {
            CLIENTES.splice(index, 1);
            guardarClientesEnStorage();
            mostrarToast('Cliente ' + cliente.id + ' eliminado correctamente');
            refrescarTodo();
            cerrarDetalle();
        }
    }
}

window.editarCliente = editarCliente;
window.eliminarCliente = eliminarCliente;

// ===========================
// FUNCIONES DE DATOS FISCALES
// ===========================
var datosFiscales = {
    constancia: null,
    constanciaNombre: '',
    constanciaBase64: '',
    rfc: '',
    cp: '',
    razonSocial: '',
    regimenFiscal: '',
    correo: '',
    usoCFDI: ''
};

function toggleDatosFiscales() {
    var facturaSelect = document.getElementById('facturaSelect');
    var container = document.getElementById('btnDatosFiscalesContainer');
    
    if (!container) return;
    
    if (facturaSelect && facturaSelect.value === 'Sí') {
        container.style.display = 'block';
    } else {
        container.style.display = 'none';
        limpiarDatosFiscales();
    }
}

function limpiarDatosFiscales() {
    datosFiscales = {
        constancia: null,
        constanciaNombre: '',
        constanciaBase64: '',
        rfc: '',
        cp: '',
        razonSocial: '',
        regimenFiscal: '',
        correo: '',
        usoCFDI: ''
    };
    
    var constanciaInput = document.getElementById('constanciaFiscalModalInput');
    if (constanciaInput) constanciaInput.value = '';
    var rfcInput = document.getElementById('rfcModalInput');
    if (rfcInput) rfcInput.value = '';
    var cpInput = document.getElementById('cpModalInput');
    if (cpInput) cpInput.value = '';
    var razonInput = document.getElementById('razonSocialModalInput');
    if (razonInput) razonInput.value = '';
    var regimenSelect = document.getElementById('regimenFiscalModalSelect');
    if (regimenSelect) regimenSelect.value = '';
    var correoInput = document.getElementById('correoModalInput');
    if (correoInput) correoInput.value = '';
    var usoSelect = document.getElementById('usoCFDIModalSelect');
    if (usoSelect) usoSelect.value = '';
    
    var preview = document.getElementById('constanciaPreview');
    if (preview) preview.style.display = 'none';
    var fileName = document.getElementById('constanciaFileName');
    if (fileName) fileName.textContent = '';
    
    document.querySelectorAll('#fiscalModal .field.invalid').forEach(function(el) {
        el.classList.remove('invalid');
    });
    
    actualizarRequeridosFiscales();
    actualizarEstadoBotonFiscal();
}

function actualizarRequeridosFiscales() {
    var tieneConstancia = datosFiscales.constanciaNombre && datosFiscales.constanciaNombre !== '';
    var campos = ['rfcModalInput', 'cpModalInput', 'razonSocialModalInput', 'regimenFiscalModalSelect', 'correoModalInput', 'usoCFDIModalSelect'];
    
    campos.forEach(function(id) {
        var el = document.getElementById(id);
        if (el) {
            var field = el.closest('.field');
            var label = field ? field.querySelector('label') : null;
            if (tieneConstancia) {
                el.removeAttribute('required');
                if (label) {
                    var requiredSpan = label.querySelector('.required');
                    if (requiredSpan) requiredSpan.style.display = 'none';
                }
            } else {
                el.setAttribute('required', 'required');
                if (label) {
                    var requiredSpan = label.querySelector('.required');
                    if (requiredSpan) requiredSpan.style.display = 'inline';
                }
            }
        }
    });
    
    var constanciaInput = document.getElementById('constanciaFiscalModalInput');
    if (constanciaInput) {
        var field = constanciaInput.closest('.field');
        var label = field ? field.querySelector('label') : null;
        var tieneDatosFiscales = datosFiscales.rfc && datosFiscales.razonSocial && datosFiscales.regimenFiscal;
        
        if (tieneDatosFiscales) {
            constanciaInput.removeAttribute('required');
            if (label) {
                var requiredSpan = label.querySelector('.required');
                if (requiredSpan) requiredSpan.style.display = 'none';
            }
        } else {
            constanciaInput.setAttribute('required', 'required');
            if (label) {
                var requiredSpan = label.querySelector('.required');
                if (requiredSpan) requiredSpan.style.display = 'inline';
            }
        }
    }
    
    var reglaText = document.getElementById('reglaFiscalText');
    if (reglaText) {
        if (tieneConstancia) {
            reglaText.textContent = '✅ Tienes constancia cargada. Los datos fiscales son opcionales.';
            reglaText.style.color = '#2a7a5a';
        } else {
            reglaText.textContent = '⚠️ No tienes constancia. Todos los campos fiscales son obligatorios.';
            reglaText.style.color = '#b84a3a';
        }
    }
}

function abrirModalFiscal() {
    document.getElementById('fiscalModal').classList.add('open');
    
    if (datosFiscales.constanciaNombre) {
        document.getElementById('constanciaPreview').style.display = 'flex';
        document.getElementById('constanciaFileName').textContent = datosFiscales.constanciaNombre;
    }
    document.getElementById('rfcModalInput').value = datosFiscales.rfc;
    document.getElementById('cpModalInput').value = datosFiscales.cp;
    document.getElementById('razonSocialModalInput').value = datosFiscales.razonSocial;
    document.getElementById('regimenFiscalModalSelect').value = datosFiscales.regimenFiscal;
    document.getElementById('correoModalInput').value = datosFiscales.correo;
    document.getElementById('usoCFDIModalSelect').value = datosFiscales.usoCFDI;
    
    actualizarRequeridosFiscales();
}

function cerrarModalFiscal() {
    document.getElementById('fiscalModal').classList.remove('open');
}

function cerrarModalConstancia() {
    document.getElementById('constanciaModal').classList.remove('open');
    document.getElementById('constanciaPreviewContainer').innerHTML = '<p style="color:var(--text-muted);">No hay constancia cargada</p>';
    if (typeof currentConstanciaDescarga !== 'undefined') {
        currentConstanciaDescarga.base64 = null;
        currentConstanciaDescarga.nombre = null;
    }
}

function guardarDatosFiscales() {
    var valido = true;
    var tieneConstancia = datosFiscales.constanciaNombre && datosFiscales.constanciaNombre !== '';
    var constanciaInput = document.getElementById('constanciaFiscalModalInput');
    var tieneArchivo = constanciaInput && constanciaInput.files && constanciaInput.files.length > 0;
    
    var rfcVal = document.getElementById('rfcModalInput').value.trim();
    var cpVal = document.getElementById('cpModalInput').value.trim();
    var razonVal = document.getElementById('razonSocialModalInput').value.trim();
    var regimenVal = document.getElementById('regimenFiscalModalSelect').value;
    var correoVal = document.getElementById('correoModalInput').value.trim();
    var usoVal = document.getElementById('usoCFDIModalSelect').value;
    
    var tieneDatosFiscales = rfcVal && cpVal && razonVal && regimenVal && correoVal && usoVal;
    
    if (tieneConstancia || tieneArchivo) {
        if (rfcVal || cpVal || razonVal || regimenVal || correoVal || usoVal) {
            if (rfcVal && !validarRFC(rfcVal)) {
                document.getElementById('rfcModalInput').closest('.field').classList.add('invalid');
                valido = false;
            }
            if (cpVal && cpVal.replace(/\D/g, '').length !== 5) {
                document.getElementById('cpModalInput').closest('.field').classList.add('invalid');
                valido = false;
            }
            if (correoVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoVal)) {
                document.getElementById('correoModalInput').closest('.field').classList.add('invalid');
                valido = false;
            }
        }
    } else {
        var campos = [
            { id: 'rfcModalInput', msg: 'RFC requerido' },
            { id: 'cpModalInput', msg: 'CP requerido' },
            { id: 'razonSocialModalInput', msg: 'Razón social requerida' },
            { id: 'regimenFiscalModalSelect', msg: 'Régimen fiscal requerido' },
            { id: 'correoModalInput', msg: 'Correo electrónico requerido' },
            { id: 'usoCFDIModalSelect', msg: 'Uso de CFDI requerido' }
        ];
        
        campos.forEach(function(campo) {
            var el = document.getElementById(campo.id);
            var wrap = el.closest('.field');
            if (!el.value || el.value.trim() === '') {
                wrap.classList.add('invalid');
                valido = false;
            } else {
                wrap.classList.remove('invalid');
            }
        });
        
        var rfcInput = document.getElementById('rfcModalInput');
        var rfcWrap = rfcInput.closest('.field');
        if (!validarRFC(rfcInput.value)) {
            rfcWrap.classList.add('invalid');
            valido = false;
        } else {
            rfcWrap.classList.remove('invalid');
        }
        
        var cpInput = document.getElementById('cpModalInput');
        var cpWrap = cpInput.closest('.field');
        var cpLimpio = cpInput.value.replace(/\D/g, '');
        if (cpLimpio.length !== 5) {
            cpWrap.classList.add('invalid');
            valido = false;
        } else {
            cpWrap.classList.remove('invalid');
        }
        
        var correoInput = document.getElementById('correoModalInput');
        var correoWrap = correoInput.closest('.field');
        var correoValor = correoInput.value.trim();
        if (!correoValor || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoValor)) {
            correoWrap.classList.add('invalid');
            valido = false;
        } else {
            correoWrap.classList.remove('invalid');
        }
    }
    
    if (tieneArchivo) {
        var file = constanciaInput.files[0];
        if (file.size > 5 * 1024 * 1024) {
            mostrarToast('El archivo excede 5MB');
            return;
        }
        var reader = new FileReader();
        reader.onloadend = function() {
            datosFiscales.constanciaBase64 = reader.result;
            datosFiscales.constancia = file;
            datosFiscales.constanciaNombre = file.name;
            document.getElementById('constanciaPreview').style.display = 'flex';
            document.getElementById('constanciaFileName').textContent = file.name;
            var wrap = constanciaInput.closest('.field');
            if (wrap) wrap.classList.remove('invalid');
            
            datosFiscales.rfc = document.getElementById('rfcModalInput').value.trim().toUpperCase() || '';
            datosFiscales.cp = document.getElementById('cpModalInput').value.trim() || '';
            datosFiscales.razonSocial = document.getElementById('razonSocialModalInput').value.trim() || '';
            datosFiscales.regimenFiscal = document.getElementById('regimenFiscalModalSelect').value || '';
            datosFiscales.correo = document.getElementById('correoModalInput').value.trim() || '';
            datosFiscales.usoCFDI = document.getElementById('usoCFDIModalSelect').value || '';
            
            actualizarRequeridosFiscales();
            actualizarEstadoBotonFiscal();
            cerrarModalFiscal();
            mostrarToast('✅ Datos fiscales guardados (con constancia)');
        };
        reader.readAsDataURL(file);
        return;
    }
    
    datosFiscales.rfc = document.getElementById('rfcModalInput').value.trim().toUpperCase() || '';
    datosFiscales.cp = document.getElementById('cpModalInput').value.trim() || '';
    datosFiscales.razonSocial = document.getElementById('razonSocialModalInput').value.trim() || '';
    datosFiscales.regimenFiscal = document.getElementById('regimenFiscalModalSelect').value || '';
    datosFiscales.correo = document.getElementById('correoModalInput').value.trim() || '';
    datosFiscales.usoCFDI = document.getElementById('usoCFDIModalSelect').value || '';
    
    actualizarRequeridosFiscales();
    actualizarEstadoBotonFiscal();
    cerrarModalFiscal();
    mostrarToast('✅ Datos fiscales guardados');
}

function actualizarEstadoBotonFiscal() {
    var btn = document.getElementById('btnAbrirFiscal');
    if (!btn) return;
    
    var tieneConstancia = datosFiscales.constanciaNombre && datosFiscales.constanciaNombre !== '';
    var tieneDatos = datosFiscales.rfc && datosFiscales.razonSocial && datosFiscales.regimenFiscal;
    
    if (tieneConstancia) {
        btn.innerHTML = '<span class="ic">📎</span> Constancia cargada' + (tieneDatos ? ' + datos' : '');
        btn.style.background = '#2a7a5a';
        btn.style.borderColor = '#2a7a5a';
    } else if (tieneDatos) {
        btn.innerHTML = '<span class="ic">✅</span> Datos fiscales completos';
        btn.style.background = '#2a7a5a';
        btn.style.borderColor = '#2a7a5a';
    } else {
        btn.innerHTML = '<span class="ic">📄</span> Completar datos fiscales';
        btn.style.background = 'var(--accent)';
        btn.style.borderColor = 'var(--accent)';
    }
}

function verConstancia() {
    var modal = document.getElementById('constanciaModal');
    var container = document.getElementById('constanciaPreviewContainer');

    if (typeof currentConstanciaDescarga !== 'undefined') {
        currentConstanciaDescarga.base64 = datosFiscales.constanciaBase64 || null;
        currentConstanciaDescarga.nombre = datosFiscales.constanciaNombre || null;
    }

    if (datosFiscales.constanciaBase64) {
        var base64 = datosFiscales.constanciaBase64;
        var fileName = datosFiscales.constanciaNombre.toLowerCase();
        var isPDF = fileName.endsWith('.pdf');
        var isImage = fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png') || fileName.endsWith('.gif');

        if (isPDF) {
            container.innerHTML = '<iframe src="' + base64 + '" style="width:100%;height:70vh;border:none;"></iframe>';
        } else if (isImage) {
            container.innerHTML = '<img src="' + base64 + '" alt="Constancia fiscal" style="max-width:100%;max-height:70vh;object-fit:contain;">';
        } else {
            container.innerHTML = '<div style="padding:20px;background:#f8f9fa;border:1px solid var(--border-light);">' +
                '<p style="font-size:14px;color:var(--text-primary);">📎 <strong>' + datosFiscales.constanciaNombre + '</strong></p>' +
                '<p style="font-size:12px;color:var(--text-muted);">Archivo de constancia fiscal disponible.</p>' +
                '</div>';
        }
    } else if (datosFiscales.constancia) {
        container.innerHTML = '<div style="padding:20px;background:#f8f9fa;border:1px solid var(--border-light);">' +
            '<p style="font-size:14px;color:var(--text-primary);">📎 <strong>' + datosFiscales.constanciaNombre + '</strong></p>' +
            '<p style="font-size:12px;color:var(--text-muted);">El archivo no está disponible para visualización.</p>' +
            '</div>';
    } else {
        container.innerHTML = '<p style="color:var(--text-muted);">No hay constancia cargada</p>';
    }
    modal.classList.add('open');
}

function eliminarConstancia() {
    if (confirm('¿Eliminar la constancia fiscal seleccionada?')) {
        datosFiscales.constancia = null;
        datosFiscales.constanciaNombre = '';
        datosFiscales.constanciaBase64 = '';
        document.getElementById('constanciaFiscalModalInput').value = '';
        document.getElementById('constanciaPreview').style.display = 'none';
        document.getElementById('constanciaFileName').textContent = '';
        actualizarRequeridosFiscales();
        actualizarEstadoBotonFiscal();
        mostrarToast('Constancia eliminada');
    }
}

function validarRFC(rfc) {
    var rfcLimpio = rfc.toUpperCase().trim();
    var regex = /^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/;
    return regex.test(rfcLimpio) && rfcLimpio.length >= 12 && rfcLimpio.length <= 13;
}

function inicializarCatalogosFiscalesModal() {
    var regimenSelect = document.getElementById('regimenFiscalModalSelect');
    var usoSelect = document.getElementById('usoCFDIModalSelect');
    
    if (regimenSelect) {
        regimenSelect.innerHTML = '<option value="">Seleccionar régimen</option>' +
            CATALOGOS.regimenFiscal.map(function(op) { 
                return '<option value="' + op + '">' + op + '</option>'; 
            }).join('');
    } 
    
    if (usoSelect) {
        usoSelect.innerHTML = '<option value="">Seleccionar uso</option>' +
            CATALOGOS.usoCFDI.map(function(op) { 
                return '<option value="' + op + '">' + op + '</option>'; 
            }).join('');
    }
}

function inicializarModalFiscal() {
    document.getElementById('btnAbrirFiscal').addEventListener('click', abrirModalFiscal);
    document.getElementById('closeFiscalModal').addEventListener('click', cerrarModalFiscal);
    document.getElementById('cancelFiscalModal').addEventListener('click', cerrarModalFiscal);
    document.getElementById('fiscalModal').addEventListener('click', function(e) {
        if (e.target === this) cerrarModalFiscal();
    });
    
    document.getElementById('closeConstanciaModal').addEventListener('click', cerrarModalConstancia);
    document.getElementById('closeConstanciaModalBtn').addEventListener('click', cerrarModalConstancia);
    document.getElementById('constanciaModal').addEventListener('click', function(e) {
        if (e.target === this) cerrarModalConstancia();
    });
    
    document.getElementById('btnVerConstancia').addEventListener('click', verConstancia);
    document.getElementById('btnEliminarConstancia').addEventListener('click', eliminarConstancia);
    document.getElementById('saveFiscalData').addEventListener('click', guardarDatosFiscales);

    var btnDescargarModal = document.getElementById('btnDescargarConstanciaModal');
    if (btnDescargarModal) {
        btnDescargarModal.addEventListener('click', descargarConstanciaActual);
    }
    
    inicializarCatalogosFiscalesModal();
    
    document.getElementById('constanciaFiscalModalInput').addEventListener('change', function(e) {
        var file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                mostrarToast('El archivo excede 5MB');
                this.value = '';
                return;
            }
            datosFiscales.constancia = file;
            datosFiscales.constanciaNombre = file.name;
            document.getElementById('constanciaPreview').style.display = 'flex';
            document.getElementById('constanciaFileName').textContent = file.name;
            var wrap = this.closest('.field');
            if (wrap) wrap.classList.remove('invalid');
            actualizarRequeridosFiscales();
            actualizarEstadoBotonFiscal();
        }
    });
    
    document.getElementById('cpModalInput').addEventListener('input', function(e) {
        var cp = e.target.value.replace(/\D/g, '').slice(0, 5);
        e.target.value = cp;
        var wrap = this.closest('.field');
        if (cp.length === 5) wrap.classList.remove('invalid');
    });
    
    document.getElementById('rfcModalInput').addEventListener('input', function(e) {
        var val = e.target.value.toUpperCase();
        e.target.value = val;
        var wrap = this.closest('.field');
        if (validarRFC(val)) wrap.classList.remove('invalid');
    });
}

// ===============================================
// FUNCIONES DE USUARIOS - PERSISTENCIA Y PERMISOS
// ===============================================
function actualizarSelectVendedores() {
    var vendedorSelect = document.getElementById('vendedorSelect');
    if (!vendedorSelect) return;
    
    var valorActual = vendedorSelect.value;
    var usuarios = [];
    for (var key in USERS_DB) {
        if (USERS_DB.hasOwnProperty(key) && USERS_DB[key].estado === 'Activo') {
            usuarios.push(key);
        }
    }
    usuarios.sort();
    
    vendedorSelect.innerHTML = '<option value="">Seleccionar vendedor</option>';
    usuarios.forEach(function(u) {
        var option = document.createElement('option');
        option.value = u;
        option.textContent = USERS_DB[u].nombre || u;
        vendedorSelect.appendChild(option);
    });
    
    if (valorActual && usuarios.indexOf(valorActual) !== -1) {
        vendedorSelect.value = valorActual;
    } else if (currentUser && usuarios.indexOf(currentUser) !== -1) {
        vendedorSelect.value = currentUser;
    }
}

function agregarNuevoUsuario() {
    var newUser = prompt('Ingresa el nombre del nuevo usuario:');
    if (!newUser) return;
    
    newUser = newUser.trim();
    if (!newUser) {
        mostrarToast('El nombre no puede estar vacío');
        return;
    }
    
    if (USERS_DB[newUser]) {
        mostrarToast('⚠️ El usuario "' + newUser + '" ya existe');
        return;
    }
    
    var newEmail = prompt('Ingresa el correo del nuevo usuario:');
    if (!newEmail) return;
    
    newEmail = newEmail.trim();
    if (!newEmail) {
        mostrarToast('El correo no puede estar vacío');
        return;
    }
    
    if (!newEmail.includes('@') || !newEmail.includes('.')) {
        mostrarToast('Correo inválido. Debe contener @ y .');
        return;
    }
    
    USERS_DB[newUser] = {
        nombre: newUser,
        email: newEmail,
        rol: 'Vendedor',
        estado: 'Activo',
        permisos: {
            verDashboard: true,
            verClientes: true,
            verNuevoCliente: true,
            verRutaCampo: true,
            verFinanzas: false,
            verServiciosCampo: false,
            verTransporte: false,
            verCalidad: false,
            verDocumental: false,
            verInformes: false,
            verEcommerce: false,
            verVentas: true,
            cancelarVentas: false,
            verCompras: false,
            verCadenaSuministro: false,
            verProduccion: false,
            verAlmacen: false,
            verInventario: false,
            verProgramacion: false,
            verProyectos: false,
            verCRM: false,
            verRRHH: false,
            verConfiguracion: false,
            crearClientes: true,
            editarClientes: true,
            eliminarClientes: false,
            verTodosClientes: false
        }
    };
    
    USER_CREDENTIALS[newUser] = { 
        email: newEmail, 
        password: '1234' 
    };
    
    guardarUsuariosEnStorage();
    actualizarSelectVendedores();
    pintarUsuarios();
    mostrarToast('✅ Usuario "' + newUser + '" creado correctamente. Correo: ' + newEmail + ', Contraseña: 1234');
}

// ========================
// FUNCIONES DEL FORMULARIO
// ========================
function inicializarCatalogosFormulario() {
    var form = document.getElementById('clientForm');

    llenarSelect(form.prefijo, CATALOGOS.prefijo, true);
    llenarSelect(form.giro, CATALOGOS.giro);
    llenarSelect(form.nivelPrecio, CATALOGOS.nivelPrecio);
    llenarSelect(form.estatus, CATALOGOS.estatus);
    llenarSelect(form.comportamiento, CATALOGOS.comportamiento);

    var vendedores = [];
    for (var key in USERS_DB) {
        if (USERS_DB.hasOwnProperty(key) && USERS_DB[key].estado === 'Activo') {
            vendedores.push(key);
        }
    }
    vendedores.sort();
    
    if (vendedores.length === 0) {
        vendedores = CATALOGOS.vendedor.slice();
    }
    
    llenarSelect(form.vendedor, vendedores);
    llenarSelect(form.seguimiento, vendedores);

    llenarSelect(form.nivelCompra, CATALOGOS.nivelCompra);
    llenarSelect(form.condicionesPago, CATALOGOS.condicionesPago);
    llenarSelect(form.paqueteriaPreferencia, CATALOGOS.paqueterias);
    llenarSelect(form.factura, CATALOGOS.factura, false);
    llenarSelect(form.domTipo, CATALOGOS.domTipo);
    llenarSelect(form.origen, CATALOGOS.origen);

    var opcionesEstatus = document.getElementById('statusFilter');
    opcionesEstatus.innerHTML = '<option value="">Todos los estatus</option>' +
        CATALOGOS.estatus.map(function(op) { return '<option value="' + op + '">' + op + '</option>'; }).join('');
    
    inicializarModalFiscal();
    autoAsignarVendedor();
}

function llenarSelect(select, opciones, incluirVacio) {
    if (incluirVacio === undefined) incluirVacio = true;
    select.innerHTML = (incluirVacio ? '<option value="">Seleccionar</option>' : '') +
        opciones.map(function(op) { return '<option value="' + op + '">' + op + '</option>'; }).join('');
}

function manejarBusquedaCP(e) {
    var cp = e.target.value.replace(/\D/g, '').slice(0, 5);
    e.target.value = cp;

    var feedback = document.getElementById('cpFeedback');
    var form = document.getElementById('clientForm');

    if (cp.length < 5) {
        feedback.className = 'cp-feedback';
        feedback.textContent = '';
        return;
    }

    var resultado = buscarCodigoPostal(cp);

    if (resultado) {
        form.domCiudad.value = resultado.municipio;
        form.domEstado.value = resultado.estado;
        feedback.className = 'cp-feedback show found';
        feedback.textContent = resultado.municipio + ', ' + resultado.estado;
        mostrarError('domCiudad', false);
        mostrarError('domEstado', false);
    } else {
        feedback.className = 'cp-feedback show notfound';
        feedback.textContent = 'CP no encontrado, capturar manualmente';
    }
}

function mostrarError(nombreCampo, mostrar) {
    var wrap = document.querySelector('.field[data-field="' + nombreCampo + '"]');
    if (!wrap) return;
    wrap.classList.toggle('invalid', mostrar);
}

function validarFormulario(form) {
    var valido = true;
    
    var obligatorios = [
        { campo: 'nombre', valor: document.getElementById('nombreInput')?.value?.trim() || '' },
        { campo: 'apellidoPaterno', valor: document.getElementById('apellidoPaternoInput')?.value?.trim() || '' },
        { campo: 'giro', valor: form.giro.value },
        { campo: 'estatus', valor: form.estatus.value },
        { campo: 'vendedor', valor: form.vendedor.value },
        { campo: 'condicionesPago', valor: form.condicionesPago.value },
        { campo: 'domCalle', valor: form.domCalle.value.trim() },
        { campo: 'domColonia', valor: form.domColonia.value.trim() },
        { campo: 'domCiudad', valor: form.domCiudad.value.trim() },
        { campo: 'domEstado', valor: form.domEstado.value.trim() }
    ];

    obligatorios.forEach(function(o) {
        var ok = !!o.valor;
        mostrarError(o.campo, !ok);
        if (!ok) valido = false;
    });

    var celularLimpio = form.celular.value.replace(/\D/g, '');
    var celularOk = celularLimpio.length === 10;
    mostrarError('celular', !celularOk);
    if (!celularOk) valido = false;

    var correoValor = form.correo.value.trim();
    var correoOk = correoValor === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoValor);
    mostrarError('correo', !correoOk);
    if (!correoOk) valido = false;

    var facturaSelect = document.getElementById('facturaSelect');
    if (facturaSelect && facturaSelect.value === 'Sí') {
        var tieneConstancia = datosFiscales.constanciaNombre && datosFiscales.constanciaNombre !== '';
        var tieneDatos = datosFiscales.rfc && datosFiscales.razonSocial && 
                         datosFiscales.regimenFiscal && datosFiscales.usoCFDI &&
                         datosFiscales.cp && datosFiscales.correo;
        
        if (!tieneConstancia && !tieneDatos) {
            mostrarToast('⚠️ Debes completar los datos fiscales (clic en "Completar datos fiscales")');
            valido = false;
        }
    }

    return valido;
}

function capturarDatosFormulario(form) {
    var hoy = new Date().toISOString().slice(0, 10);
    var editId = document.getElementById('editId').value;

    var clienteId = editId || 'NC-' + String(contadorClientes + 1).padStart(4, '0');
    
    if (!editId) {
        contadorClientes += 1;
        clienteId = 'NC-' + String(contadorClientes).padStart(4, '0');
    }

    var clienteExistente = editId ? CLIENTES.find(function(c) { return c.id === editId; }) : null;

    var nombre = document.getElementById('nombreInput')?.value?.trim() || '';
    var apellidoPaterno = document.getElementById('apellidoPaternoInput')?.value?.trim() || '';
    var apellidoMaterno = document.getElementById('apellidoMaternoInput')?.value?.trim() || '';
    var nombreCompleto = formarNombreCompleto(nombre, apellidoPaterno, apellidoMaterno);

    var cliente = {
        id: clienteId,
        prefijo: form.prefijo.value,
        nombre: nombreCompleto,
        nombreComercial: form.nombreComercial.value.trim(),
        giro: form.giro.value,
        nivelPrecio: form.nivelPrecio.value,
        estatus: form.estatus.value,
        comportamiento: form.comportamiento.value,
        comentarios: form.comentarios.value.trim(),
        vendedor: form.vendedor.value,
        seguimiento: form.seguimiento.value,
        nivelCompra: form.nivelCompra.value,
        noTiendas: Number(form.noTiendas.value || 0),
        condicionesPago: form.condicionesPago.value,
        lineaCredito: Number(form.lineaCredito.value || 0),
        paqueteriaPreferencia: form.paqueteriaPreferencia.value || '',
        factura: form.factura.value,
        celular: form.celular.value.replace(/\D/g, ''),
        correo: datosFiscales.correo || form.correo.value.trim(),
        oficina: form.oficina.value.trim(),
        domicilio: {
            tipo: form.domTipo.value,
            calle: form.domCalle.value.trim(),
            noExt: form.domNoExt.value.trim(),
            noInt: form.domNoInt.value.trim(),
            colonia: form.domColonia.value.trim(),
            ciudadMunicipio: form.domCiudad.value.trim(),
            cp: form.domCP.value.trim(),
            estado: form.domEstado.value.trim(),
            pais: form.domPais.value.trim() || 'México',
            referencias: form.domReferencias.value.trim()
        },
        rfc: datosFiscales.rfc || '',
        razonSocial: datosFiscales.razonSocial || '',
        regimenFiscal: datosFiscales.regimenFiscal || '',
        usoCFDI: datosFiscales.usoCFDI || '',
        constanciaFiscal: datosFiscales.constanciaNombre || clienteExistente?.constanciaFiscal || '',
        constanciaBase64: datosFiscales.constanciaBase64 || clienteExistente?.constanciaBase64 || '',
        domicilioFiscal: {
            calle: '',
            numero: '',
            colonia: '',
            cp: datosFiscales.cp || '',
            ciudad: '',
            estado: ''
        },
        fechaVinculacion: editId ? (clienteExistente?.fechaVinculacion || hoy) : hoy,
        ultimaActualizacion: hoy,
        origen: form.origen.value,
        volumenCompras: clienteExistente?.volumenCompras || 0,
        saldoPendiente: clienteExistente?.saldoPendiente || 0,
        numPedidos: clienteExistente?.numPedidos || 0
    };
    
    return cliente;
}

function mostrarToast(mensaje) {
    var toast = document.getElementById('toast');
    toast.textContent = mensaje;
    toast.classList.add('show');
    setTimeout(function() { toast.classList.remove('show'); }, 2600);
}

// ===========================
// MANEJAR ENVÍO DE FORMULARIO
// ===========================
function manejarEnvioFormulario(e) {
    e.preventDefault();
    var form = e.target;
    var user = USERS_DB[currentUser];
    var editId = document.getElementById('editId').value;
    var esEdicion = !!editId;

    if (esEdicion) {
        if (!hasPermission(currentUser, 'editarClientes')) {
            mostrarToast('Sin permiso para editar clientes');
            return;
        }
    } else {
        if (!hasPermission(currentUser, 'crearClientes')) {
            mostrarToast('Sin permiso para dar de alta clientes');
            return;
        }
    }

    if (!validarFormulario(form)) {
        mostrarToast('Revisa los campos marcados en rojo');
        var primerError = document.querySelector('.field.invalid input, .field.invalid select');
        if (primerError) primerError.focus();
        return;
    }

    var btnGuardar = document.getElementById('saveClientBtn');
    btnGuardar.disabled = true;
    btnGuardar.textContent = esEdicion ? 'Actualizando...' : 'Guardando...';

    var nuevoCliente = capturarDatosFormulario(form);
    
    if (esEdicion) {
        var index = CLIENTES.findIndex(function(c) { return c.id === editId; });
        if (index !== -1) {
            CLIENTES[index] = nuevoCliente;
            ESTADO.ultimoIdGuardado = editId;
            mostrarToast('Cliente ' + editId + ' actualizado correctamente');
        } else {
            mostrarToast('Error: Cliente no encontrado');
            btnGuardar.disabled = false;
            btnGuardar.textContent = esEdicion ? 'Actualizar cliente' : 'Guardar cliente';
            return;
        }
    } else {
        CLIENTES.push(nuevoCliente);
        ESTADO.ultimoIdGuardado = nuevoCliente.id;
        mostrarToast('Cliente ' + nuevoCliente.id + ' guardado correctamente');
    }

    guardarClientesEnStorage();

    form.reset();
    form.domPais.value = 'México';
    document.getElementById('cpFeedback').className = 'cp-feedback';
    document.querySelectorAll('.field.invalid').forEach(function(f) { f.classList.remove('invalid'); });
    
    resetearFormularioEdicion();
    autoAsignarVendedor();

    btnGuardar.disabled = false;
    btnGuardar.textContent = 'Guardar cliente';

    refrescarTodo();
    cambiarVista('clientes');
    setTimeout(function() { ESTADO.ultimoIdGuardado = null; }, 2000);
}

// ==========================================
// USUARIOS CONFIGURACIÓN - MODAL DE PERMISOS
// ==========================================
var editingUser = null;

function abrirEditarUsuario(username) {
    var user = USERS_DB[username];
    if (!user) return;

    editingUser = username;
    document.getElementById('modalTitle').textContent = 'Editar usuario: ' + user.nombre;
    document.getElementById('editUsername').value = user.nombre;
    document.getElementById('editEmail').value = user.email || '';
    document.getElementById('editPassword').value = '';
    document.getElementById('editRole').value = user.rol;
    document.getElementById('editStatus').value = user.estado;

    var container = document.getElementById('editPermissions');
    container.innerHTML = '';
    for (var permKey in PERMISOS_DISPONIBLES) {
        var permLabel = PERMISOS_DISPONIBLES[permKey];
        var checked = user.permisos[permKey] ? 'checked' : '';
        var disabled = (user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador') ? 'disabled' : '';
        var div = document.createElement('div');
        div.className = 'perm-checkbox';
        div.innerHTML = '<input type="checkbox" id="perm_' + permKey + '" ' + checked + ' ' + disabled + '>' +
                        '<label for="perm_' + permKey + '">' + permLabel + '</label>';
        container.appendChild(div);
    }

    document.getElementById('userModal').classList.add('open');
}

function cerrarModal() {
    document.getElementById('userModal').classList.remove('open');
    editingUser = null;
}

function guardarUsuario() {
    if (!editingUser) return;

    var user = USERS_DB[editingUser];
    if (!user) return;

    var newEmail = document.getElementById('editEmail').value.trim();
    if (newEmail && newEmail !== user.email) {
        user.email = newEmail;
        if (USER_CREDENTIALS[editingUser]) {
            USER_CREDENTIALS[editingUser].email = newEmail;
        }
    }

    var newPassword = document.getElementById('editPassword').value.trim();
    if (newPassword && USER_CREDENTIALS[editingUser]) {
        USER_CREDENTIALS[editingUser].password = newPassword;
        mostrarToast('Contraseña de ' + user.nombre + ' actualizada');
    }

    var newRol = document.getElementById('editRole').value;
    var newEstado = document.getElementById('editStatus').value;
    user.rol = newRol;
    user.estado = newEstado;

    if (newRol === 'CEO' || newRol === 'Director Comercial' || newRol === 'Administrador') {
        for (var key in PERMISOS_DISPONIBLES) {
            user.permisos[key] = true;
        }
    } else {
        for (var permKey in PERMISOS_DISPONIBLES) {
            var checkbox = document.getElementById('perm_' + permKey);
            if (checkbox) {
                user.permisos[permKey] = checkbox.checked;
            }
        }
    }

    guardarUsuariosEnStorage();
    pintarUsuarios();
    cerrarModal();
    mostrarToast('Usuario ' + user.nombre + ' actualizado correctamente');

    if (editingUser === currentUser) {
        actualizarSesion();
    }
}

function eliminarUsuario(username) {
    if (username === currentUser) {
        mostrarToast('No puedes eliminar tu propio usuario');
        return;
    }

    if (USERS_DB[username].rol === 'CEO' || USERS_DB[username].rol === 'Director Comercial') {
        mostrarToast('No puedes eliminar un usuario CEO o Director Comercial');
        return;
    }

    if (confirm('¿Estás seguro de eliminar al usuario "' + username + '"?')) {
        delete USERS_DB[username];
        delete USER_CREDENTIALS[username];
        guardarUsuariosEnStorage();
        pintarUsuarios();
        actualizarSelectVendedores();
        mostrarToast('Usuario ' + username + ' eliminado');
    }
}

window.abrirEditarUsuario = abrirEditarUsuario;
window.eliminarUsuario = eliminarUsuario;
window.agregarNuevoUsuario = agregarNuevoUsuario;

// ============================================================
// INICIALIZACIÓN DEL MENÚ DE USUARIO (DROP DOWN)
// ============================================================
function initUserDropdown() {
    var dropdown = document.getElementById('userDropdown');
    var btn = document.getElementById('userDropdownBtn');
    var menu = document.getElementById('userDropdownMenu');

    if (!dropdown || !btn || !menu) return;

    btn.addEventListener('click', function(e) {
        e.stopPropagation();
        dropdown.classList.toggle('open');
    });

    document.addEventListener('click', function(e) {
        if (!dropdown.contains(e.target)) {
            dropdown.classList.remove('open');
        }
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && dropdown.classList.contains('open')) {
            dropdown.classList.remove('open');
        }
    });

    document.getElementById('dropdownLogout').addEventListener('click', function() {
        if (confirm('¿Estás seguro de que deseas cerrar sesión?')) {
            limpiarSesion();
            window.location.href = 'login.html';
        }
    });
}

// ============================================================
// INICIALIZACIÓN PRINCIPAL
// ============================================================
function inicializar() {
    var savedSession = obtenerSesion();
    
    if (!savedSession || !USERS_DB[savedSession]) {
        window.location.href = 'login.html';
        return;
    }

    if (USERS_DB[savedSession].estado === 'Inactivo') {
        limpiarSesion();
        window.location.href = 'login.html';
        return;
    }

    currentUser = savedSession;
    window.currentUser = currentUser;

    cargarUsuariosDesdeStorage();
    cargarClientesDesdeStorage();
    if (typeof cargarProductosDesdeStorage === 'function') cargarProductosDesdeStorage();
    if (typeof cargarTareasDesdeStorage === 'function') cargarTareasDesdeStorage();
    if (typeof cargarVentasDesdeStorage === 'function') cargarVentasDesdeStorage();
    if (typeof cargarRemisionesDesdeStorage === 'function') cargarRemisionesDesdeStorage();
    if (typeof cargarCancelacionesDesdeStorage === 'function') cargarCancelacionesDesdeStorage();

    inicializarCatalogosFormulario();

    document.getElementById('appContainer').classList.add('visible');

    ESTADO.rolActual = currentUser;
    refrescarTodo();
    autoAsignarVendedor();
    actualizarBotonesPermisos();
    aplicarPermisosSidebar();

    initUserDropdown();

    if (document.getElementById('configMenuWrapper')) {
        mostrarMenuConfig();
        document.querySelectorAll('.config-card').forEach(function(card) {
            card.addEventListener('click', function() {
                var target = this.getAttribute('data-target');
                if (target) {
                    mostrarSubVista(target);
                }
            });
        });
    }

    var user = USERS_DB[currentUser];
    if (hasPermission(currentUser, 'verConfiguracion') || user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador') {
        cambiarVista('configuracion');
    } else {
        cambiarVista('panel');
    }

    configurarEventos();
}

function configurarEventos() {
    var toggleClientes = document.getElementById('treeToggleClientes');
    var childrenClientes = document.getElementById('treeChildrenClientes');
    var arrowClientes = toggleClientes.querySelector('.arrow');

    toggleClientes.addEventListener('click', function(e) {
        e.stopPropagation();
        childrenClientes.classList.toggle('open');
        arrowClientes.classList.toggle('open');
    });

    var toggleInventario = document.getElementById('treeToggleInventario');
    var childrenInventario = document.getElementById('treeChildrenInventario');
    var arrowInventario = toggleInventario.querySelector('.arrow');

    toggleInventario.addEventListener('click', function(e) {
        e.stopPropagation();
        childrenInventario.classList.toggle('open');
        arrowInventario.classList.toggle('open');
    });

    document.querySelectorAll('.sidebar-nav .nav-item[data-view]').forEach(function(item) {
        item.addEventListener('click', function() {
            var vista = this.dataset.view;
            if (vista === 'configuracion' && !hasPermission(currentUser, 'verConfiguracion')) {
                mostrarToast('No tienes permiso para acceder a Configuración');
                return;
            }
            cambiarVista(vista);
        });
    });

    document.getElementById('breadcrumbCurrent').addEventListener('click', function() {
        if (document.getElementById('view-inicio').classList.contains('active')) return;
        irAInicio();
    });

    document.getElementById('btnNuevoCliente').addEventListener('click', function() {
        if (!hasPermission(currentUser, 'crearClientes')) {
            mostrarToast('No tienes permiso para crear clientes');
            return;
        }
        resetearFormularioEdicion();
        autoAsignarVendedor();
        pintarPermisosFormulario();
        var container = document.getElementById('datosFiscalesContainer');
        if (container) container.style.display = 'none';
        cambiarVista('nuevo');
    });

    document.getElementById('btnRefresh').addEventListener('click', function() {
        refrescarTodo();
        mostrarToast('Datos actualizados');
    });

    document.getElementById('btnExport').addEventListener('click', function() {
        var data = JSON.stringify(CLIENTES, null, 2);
        var blob = new Blob([data], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'clientes_' + new Date().toISOString().slice(0, 10) + '.json';
        a.click();
        URL.revokeObjectURL(url);
        mostrarToast('Exportación completada');
    });

    document.getElementById('closeDetailPanel').addEventListener('click', cerrarDetalle);

    document.getElementById('searchInput').addEventListener('input', function(e) {
        ESTADO.busqueda = e.target.value;
        pintarClientes();
    });

    document.getElementById('statusFilter').addEventListener('change', function(e) {
        ESTADO.filtroEstatus = e.target.value;
        pintarClientes();
    });

    document.getElementById('clientForm').domCP.addEventListener('input', manejarBusquedaCP);
    document.getElementById('clientForm').addEventListener('submit', manejarEnvioFormulario);

    document.getElementById('resetFormBtn').addEventListener('click', function() {
        var form = document.getElementById('clientForm');
        form.reset();
        form.domPais.value = 'México';
        document.getElementById('cpFeedback').className = 'cp-feedback';
        document.querySelectorAll('.field.invalid').forEach(function(f) { f.classList.remove('invalid'); });
        resetearFormularioEdicion();
        autoAsignarVendedor();
        pintarPermisosFormulario();
        var container = document.getElementById('datosFiscalesContainer');
        if (container) container.style.display = 'none';
        mostrarToast('Formulario limpiado');
    });

    document.getElementById('closeModal').addEventListener('click', cerrarModal);
    document.getElementById('cancelModal').addEventListener('click', cerrarModal);
    document.getElementById('saveUser').addEventListener('click', guardarUsuario);

    document.getElementById('userModal').addEventListener('click', function(e) {
        if (e.target === this) cerrarModal();
    });

    document.getElementById('btnAddUser').addEventListener('click', agregarNuevoUsuario);

    document.getElementById('btnRefreshUsers').addEventListener('click', function() {
        pintarUsuarios();
        mostrarToast('Usuarios actualizados');
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            cerrarDetalle();
            cerrarModal();
            closePipelineModal();
            cerrarModalConstancia();
            if (typeof cerrarModalProducto === 'function') cerrarModalProducto();
            if (typeof cerrarAjusteStock === 'function') cerrarAjusteStock();
            if (typeof cerrarHistorial === 'function') cerrarHistorial();
            cerrarDetalleInventario();
        }
    });

    configurarEventosInventario();
    configurarEventosVentas();
}

// ============================================================
// EVENTOS DEL MÓDULO DE INVENTARIO (NUEVO FILTRO POR COLOR)
// ============================================================
function configurarEventosInventario() {
    var btnNuevoProducto = document.getElementById('btnNuevoProducto');
    if (btnNuevoProducto) {
        btnNuevoProducto.addEventListener('click', function() {
            abrirModalProducto(null);
        });
    }

    var invSearch = document.getElementById('inventarioSearchInput');
    if (invSearch) {
        invSearch.addEventListener('input', function(e) {
            ESTADO.invBusqueda = e.target.value;
            pintarInventario();
        });
    }

    var invFilter = document.getElementById('inventarioFilterSelect');
    if (invFilter) {
        invFilter.addEventListener('change', function(e) {
            ESTADO.invFiltro = e.target.value;
            pintarInventario();
        });
    }

    // NUEVO: Evento para el filtro de color
    var invColorFilter = document.getElementById('inventarioColorFilter');
    if (invColorFilter) {
        invColorFilter.addEventListener('change', function(e) {
            ESTADO.invColorFiltro = e.target.value;
            pintarInventario();
        });
    }

    var btnExportInv = document.getElementById('btnExportInventario');
    if (btnExportInv) {
        btnExportInv.addEventListener('click', exportarInventarioCSV);
    }

    var btnImportInv = document.getElementById('btnImportInventario');
    var inputImportInv = document.getElementById('inputImportInventario');
    if (btnImportInv && inputImportInv) {
        btnImportInv.addEventListener('click', function() { inputImportInv.click(); });
        inputImportInv.addEventListener('change', function(e) {
            var file = e.target.files[0];
            if (file) importarInventarioCSV(file);
            inputImportInv.value = '';
        });
    }

    var btnAddVariante = document.getElementById('btnAddVariante');
    if (btnAddVariante) {
        btnAddVariante.addEventListener('click', function() { agregarFilaVariante(null); });
    }

    var closeProductModal = document.getElementById('closeProductModal');
    if (closeProductModal) closeProductModal.addEventListener('click', cerrarModalProducto);

    var cancelProductModal = document.getElementById('cancelProductModal');
    if (cancelProductModal) cancelProductModal.addEventListener('click', cerrarModalProducto);

    var saveProductBtn = document.getElementById('saveProductBtn');
    if (saveProductBtn) saveProductBtn.addEventListener('click', guardarProducto);

    var productModal = document.getElementById('productModal');
    if (productModal) {
        productModal.addEventListener('click', function(e) {
            if (e.target === this) cerrarModalProducto();
        });
    }

    var closeStockAdjust = document.getElementById('closeStockAdjustModal');
    if (closeStockAdjust) closeStockAdjust.addEventListener('click', cerrarAjusteStock);

    var cancelStockAdjust = document.getElementById('cancelStockAdjustModal');
    if (cancelStockAdjust) cancelStockAdjust.addEventListener('click', cerrarAjusteStock);

    var saveStockAdjust = document.getElementById('saveStockAdjustModal');
    if (saveStockAdjust) saveStockAdjust.addEventListener('click', guardarAjusteStock);

    var stockAdjustModal = document.getElementById('stockAdjustModal');
    if (stockAdjustModal) {
        stockAdjustModal.addEventListener('click', function(e) {
            if (e.target === this) cerrarAjusteStock();
        });
    }

    var closeHistorial = document.getElementById('closeHistorialModal');
    if (closeHistorial) closeHistorial.addEventListener('click', cerrarHistorial);

    var closeHistorialFooter = document.getElementById('closeHistorialModalFooter');
    if (closeHistorialFooter) closeHistorialFooter.addEventListener('click', cerrarHistorial);

    var historialModal = document.getElementById('historialModal');
    if (historialModal) {
        historialModal.addEventListener('click', function(e) {
            if (e.target === this) cerrarHistorial();
        });
    }

    var selectAllInv = document.getElementById('inventarioSelectAll');
    if (selectAllInv) {
        selectAllInv.addEventListener('change', function(e) {
            document.querySelectorAll('.inv-row-check').forEach(function(cb) { cb.checked = e.target.checked; });
        });
    }
}

// ============================================================
// EVENTOS DEL MÓDULO DE VENTAS
// ============================================================
function configurarEventosVentas() {
    var btnBuscar = document.getElementById('ventasBtnBuscar');
    if (btnBuscar) {
        btnBuscar.addEventListener('click', function() {
            if (typeof buscarProductosVentas === 'function') buscarProductosVentas();
        });
    }

    var inputBusqueda = document.getElementById('ventasProductoBusqueda');
    if (inputBusqueda) {
        inputBusqueda.addEventListener('keyup', function(e) {
            if (e.key === 'Enter') {
                if (typeof buscarProductosVentas === 'function') buscarProductosVentas();
            }
        });
    }

    var btnLimpiarBusqueda = document.getElementById('ventasBtnLimpiarBusqueda');
    if (btnLimpiarBusqueda) {
        btnLimpiarBusqueda.addEventListener('click', function() {
            document.getElementById('ventasProductoBusqueda').value = '';
            document.getElementById('ventasProductosResultados').style.display = 'none';
        });
    }

    var btnLimpiarCliente = document.getElementById('ventasBtnLimpiarCliente');
    if (btnLimpiarCliente) {
        btnLimpiarCliente.addEventListener('click', function() {
            document.getElementById('ventasClienteSelect').value = '';
            document.getElementById('ventasClienteInfo').style.display = 'none';
            if (typeof actualizarPreciosVentas === 'function') actualizarPreciosVentas();
        });
    }

    var btnLimpiarCarrito = document.getElementById('ventasBtnLimpiarCarrito');
    if (btnLimpiarCarrito) {
        btnLimpiarCarrito.addEventListener('click', function() {
            if (typeof limpiarCarritoVentas === 'function') limpiarCarritoVentas();
        });
    }

    var btnRealizarVenta = document.getElementById('ventasBtnRealizarVenta');
    if (btnRealizarVenta) {
        btnRealizarVenta.addEventListener('click', function() {
            if (typeof realizarVenta === 'function') realizarVenta();
        });
    }

    document.getElementById('ventasClienteSelect').addEventListener('change', function() {
        if (typeof actualizarPreciosVentas === 'function') actualizarPreciosVentas();
        if (typeof cargarHistorialVentas === 'function') cargarHistorialVentas();
    });

    document.getElementById('ventasBtnNuevaVenta').addEventListener('click', function() {
        if (typeof limpiarCarritoVentas === 'function') limpiarCarritoVentas();
        document.getElementById('ventasClienteSelect').value = '';
        document.getElementById('ventasClienteInfo').style.display = 'none';
        document.getElementById('ventasProductoBusqueda').value = '';
        document.getElementById('ventasProductosResultados').style.display = 'none';
        document.getElementById('ventasMetodoPago').value = '';
        if (typeof renderVentas === 'function') renderVentas();
    });

    document.getElementById('ventasBtnRefresh').addEventListener('click', function() {
        if (typeof renderVentas === 'function') renderVentas();
        mostrarToast('Datos actualizados');
    });
}

// ============================================================
// INICIALIZACIÓN AL CARGAR LA PÁGINA
// ============================================================
document.addEventListener('DOMContentLoaded', function() {
    cargarUsuariosDesdeStorage();
    
    var savedSession = obtenerSesion();
    
    if (savedSession && USERS_DB[savedSession] && USERS_DB[savedSession].estado === 'Activo') {
        currentUser = savedSession;
        window.currentUser = currentUser;
        if (typeof inicializar === 'function') {
            inicializar();
        }
    }
});