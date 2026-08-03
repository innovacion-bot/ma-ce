/* ============================================================
   RENDER - FUNCIONES DE RENDERIZADO (VERSIÓN ULTRA PROFESIONAL)
   ============================================================ */

function pillClase(estatus) {
    var mapa = { 'Vigente': 'pill-active', 'No vigente': 'pill-inactive', 'Desconocido': 'pill-inactive', 'Prospecto': 'pill-prospect', 'Seguimiento': 'pill-vip', 'No contactar': 'pill-delinquent' };
    return mapa[estatus] || 'pill-inactive';
}

function direccionCorta(dom) {
    return dom.calle + ' ' + (dom.noExt || '') + ', ' + dom.colonia + ', ' + dom.ciudadMunicipio + ', ' + dom.estado;
}

function urlMapa(dom) {
    var q = encodeURIComponent(dom.calle + ' ' + (dom.noExt || '') + ', ' + dom.colonia + ', ' + dom.ciudadMunicipio + ', ' + dom.estado + ', ' + dom.pais);
    return 'https://www.google.com/maps/search/?api=1&query=' + q;
}

function clientesVisibles() {
    var user = USERS_DB[currentUser];
    var lista = CLIENTES;

    if (user && (user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador' || user.permisos.verTodosClientes)) {
        // Ve todos los clientes
    } else {
        lista = CLIENTES.filter(function(c) { return c.vendedor === currentUser; });
    }

    if (window.ESTADO && window.ESTADO.busqueda) {
        var q = window.ESTADO.busqueda.toLowerCase();
        lista = lista.filter(function(c) {
            return c.nombre.toLowerCase().includes(q) ||
                (c.nombreComercial || '').toLowerCase().includes(q) ||
                c.celular.includes(q);
        });
    }
    if (window.ESTADO && window.ESTADO.filtroEstatus) {
        lista = lista.filter(function(c) { return c.estatus === window.ESTADO.filtroEstatus; });
    }
    return lista;
}

function pintarRol() {
    var user = USERS_DB[currentUser];
    if (!user) return;
    var iniciales = user.nombre.substring(0, 2).toUpperCase();

    document.getElementById('headerAvatar').textContent = iniciales;
    document.getElementById('headerUserName').textContent = user.nombre;
    document.getElementById('dropdownAvatar').textContent = iniciales;
    document.getElementById('dropdownName').textContent = user.nombre;
    document.getElementById('dropdownEmail').textContent = user.email || 'correo@ejemplo.com';
    document.getElementById('dropdownRole').textContent = user.rol;
}

// ============================================================
// DASHBOARD COMPLETO
// ============================================================
function pintarDashboardCompleto() {
    var listaClientes = clientesVisibles();
    var listaVentas = (VENTAS || []).filter(function(v) { return v.estado !== 'cancelada'; });
    var listaTareas = TAREAS || [];

    var totalClientes = listaClientes.length;
    var totalVentas = listaVentas.reduce(function(sum, v) { return sum + (v.total || 0); }, 0);
    var totalPedidos = listaVentas.length;
    var totalSaldo = listaClientes.reduce(function(sum, c) { return sum + (c.saldoPendiente || 0); }, 0);
    var promedioVenta = totalClientes > 0 ? totalVentas / totalClientes : 0;
    var vigentes = listaClientes.filter(function(c) { return c.estatus === 'Vigente'; }).length;
    var totalVolumenCompras = listaClientes.reduce(function(sum, c) { return sum + (c.volumenCompras || 0); }, 0);

    document.getElementById('kpiTotalClientes').textContent = totalClientes;
    document.getElementById('kpiTotalVentas').textContent = '$' + totalVolumenCompras.toLocaleString();
    document.getElementById('kpiTotalPedidos').textContent = totalPedidos;
    document.getElementById('kpiPromedioVenta').textContent = '$' + promedioVenta.toFixed(0).toLocaleString();
    document.getElementById('kpiSaldoPendiente').textContent = '$' + totalSaldo.toLocaleString();
    document.getElementById('kpiVigentes').textContent = vigentes;

    document.getElementById('sidebarBadgePanel').textContent = totalClientes;
    document.getElementById('sidebarBadgeClientes').textContent = totalClientes;
    document.getElementById('sidebarBadgeCampo').textContent = totalClientes;

    renderizarGraficosCompletos(listaClientes, listaVentas);
    renderizarRankingCompleto(listaClientes);
}

var charts = {};

function renderizarGraficosCompletos(clientes, ventas) {
    var estatusCount = {};
    clientes.forEach(function(c) {
        estatusCount[c.estatus] = (estatusCount[c.estatus] || 0) + 1;
    });
    var estatusLabels = Object.keys(estatusCount);
    var estatusData = Object.values(estatusCount);
    var coloresEstatus = ['#2a7a5a', '#8a8a8a', '#b8863b', '#b84a3a', '#5a4a7a', '#8a7a5a'];

    if (charts.estatus) { charts.estatus.destroy(); }
    charts.estatus = new Chart(document.getElementById('chartEstatus'), {
        type: 'doughnut',
        data: {
            labels: estatusLabels,
            datasets: [{
                data: estatusData,
                backgroundColor: coloresEstatus.slice(0, estatusLabels.length),
                borderWidth: 1,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { boxWidth: 10, padding: 8, font: { size: 10 } }
                }
            }
        }
    });

    var ventasVendedor = {};
    ventas.forEach(function(v) {
        var vendedor = v.vendedor || 'Sin asignar';
        ventasVendedor[vendedor] = (ventasVendedor[vendedor] || 0) + (v.total || 0);
    });
    var vendedorLabels = Object.keys(ventasVendedor);
    var vendedorData = Object.values(ventasVendedor);
    var coloresVendedor = ['#1a3a5c', '#2a5a7a', '#3a7a9a', '#4a8aaa', '#5a9aba', '#6aaaca', '#7abada', '#8acaea', '#9adafa', '#aaeaff'];

    if (charts.vendedores) { charts.vendedores.destroy(); }
    charts.vendedores = new Chart(document.getElementById('chartVendedores'), {
        type: 'bar',
        data: {
            labels: vendedorLabels,
            datasets: [{
                label: 'Volumen de ventas',
                data: vendedorData,
                backgroundColor: coloresVendedor.slice(0, vendedorLabels.length),
                borderColor: '#1a3a5c',
                borderWidth: 1,
                borderRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { font: { size: 9 }, callback: function(value) { return '$' + value.toLocaleString(); } }
                },
                x: {
                    ticks: { font: { size: 9 } }
                }
            }
        }
    });

    var topVolumen = clientes.slice().sort(function(a, b) { return (b.volumenCompras || 0) - (a.volumenCompras || 0); }).slice(0, 10);
    var volLabels = topVolumen.map(function(c) { return c.nombre.length > 15 ? c.nombre.substring(0, 15) + '...' : c.nombre; });
    var volData = topVolumen.map(function(c) { return c.volumenCompras || 0; });

    if (charts.topVolumen) { charts.topVolumen.destroy(); }
    charts.topVolumen = new Chart(document.getElementById('chartTopVolumen'), {
        type: 'bar',
        data: {
            labels: volLabels,
            datasets: [{
                label: 'Volumen de compras',
                data: volData,
                backgroundColor: '#1a3a5c',
                borderColor: '#0d2a4a',
                borderWidth: 1,
                borderRadius: 0
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: { font: { size: 9 }, callback: function(value) { return '$' + value.toLocaleString(); } }
                },
                y: {
                    ticks: { font: { size: 9 } }
                }
            }
        }
    });

    var topSaldo = clientes.slice().sort(function(a, b) { return (b.saldoPendiente || 0) - (a.saldoPendiente || 0); }).slice(0, 10);
    var saldoLabels = topSaldo.map(function(c) { return c.nombre.length > 15 ? c.nombre.substring(0, 15) + '...' : c.nombre; });
    var saldoData = topSaldo.map(function(c) { return c.saldoPendiente || 0; });

    if (charts.topSaldo) { charts.topSaldo.destroy(); }
    charts.topSaldo = new Chart(document.getElementById('chartTopSaldo'), {
        type: 'bar',
        data: {
            labels: saldoLabels,
            datasets: [{
                label: 'Saldo pendiente',
                data: saldoData,
                backgroundColor: '#b84a3a',
                borderColor: '#8a3a2a',
                borderWidth: 1,
                borderRadius: 0
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: { font: { size: 9 }, callback: function(value) { return '$' + value.toLocaleString(); } }
                },
                y: {
                    ticks: { font: { size: 9 } }
                }
            }
        }
    });

    var topPedidos = clientes.slice().sort(function(a, b) { return (b.numPedidos || 0) - (a.numPedidos || 0); }).slice(0, 10);
    var pedLabels = topPedidos.map(function(c) { return c.nombre.length > 15 ? c.nombre.substring(0, 15) + '...' : c.nombre; });
    var pedData = topPedidos.map(function(c) { return c.numPedidos || 0; });

    if (charts.topPedidos) { charts.topPedidos.destroy(); }
    charts.topPedidos = new Chart(document.getElementById('chartTopPedidos'), {
        type: 'bar',
        data: {
            labels: pedLabels,
            datasets: [{
                label: 'Número de pedidos',
                data: pedData,
                backgroundColor: '#2a7a5a',
                borderColor: '#1a5a3a',
                borderWidth: 1,
                borderRadius: 0
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: { font: { size: 9 }, stepSize: 1 }
                },
                y: {
                    ticks: { font: { size: 9 } }
                }
            }
        }
    });

    var compCount = {};
    clientes.forEach(function(c) {
        compCount[c.comportamiento] = (compCount[c.comportamiento] || 0) + 1;
    });
    var compLabels = Object.keys(compCount);
    var compData = Object.values(compCount);
    var coloresComp = ['#2a7a5a', '#b8863b', '#b84a3a', '#5a4a7a'];

    if (charts.comportamiento) { charts.comportamiento.destroy(); }
    charts.comportamiento = new Chart(document.getElementById('chartComportamiento'), {
        type: 'pie',
        data: {
            labels: compLabels,
            datasets: [{
                data: compData,
                backgroundColor: coloresComp.slice(0, compLabels.length),
                borderWidth: 1,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { boxWidth: 10, padding: 8, font: { size: 10 } }
                }
            }
        }
    });
}

function renderizarRankingCompleto(lista) {
    var ranking = lista.slice().sort(function(a, b) {
        var scoreA = (a.volumenCompras || 0) + (a.numPedidos || 0) * 5000;
        var scoreB = (b.volumenCompras || 0) + (b.numPedidos || 0) * 5000;
        return scoreB - scoreA;
    }).slice(0, 10);

    var html = '<table class="ranking-table"><thead><tr>' +
        '<th>#</th><th>Cliente</th><th>Volumen</th><th>Pedidos</th><th>Saldo</th><th>Estatus</th><th>Vendedor</th>' +
        '</tr></thead><tbody>';

    ranking.forEach(function(c, i) {
        var rankClass = '';
        if (i === 0) rankClass = 'top1';
        else if (i === 1) rankClass = 'top2';
        else if (i === 2) rankClass = 'top3';

        html += '<tr>' +
            '<td><span class="rank-num ' + rankClass + '">' + (i + 1) + '</span></td>' +
            '<td><strong>' + (c.prefijo ? c.prefijo + ' ' : '') + c.nombre + '</strong></td>' +
            '<td>$' + (c.volumenCompras || 0).toLocaleString() + '</td>' +
            '<td>' + (c.numPedidos || 0) + '</td>' +
            '<td>$' + (c.saldoPendiente || 0).toLocaleString() + '</td>' +
            '<td><span class="pill ' + pillClase(c.estatus) + '">' + c.estatus + '</span></td>' +
            '<td>' + c.vendedor + '</td>' +
            '</tr>';
    });

    html += '</tbody></table>';
    document.getElementById('rankingList').innerHTML = html || '<div style="font-size:12px;color:var(--text-muted);">No hay datos suficientes</div>';
}

function pintarPanelInicio() {
    var lista = clientesVisibles();
    var user = USERS_DB[currentUser];

    document.getElementById('panelSubtitle').textContent = 'Bienvenido ' + (user ? user.nombre : currentUser) + ' - ' + lista.length + ' clientes asignados';

    var vigentes = lista.filter(function(c) { return c.estatus === 'Vigente'; }).length;
    var prospectos = lista.filter(function(c) { return c.estatus === 'Prospecto'; }).length;
    var seguimiento = lista.filter(function(c) { return c.estatus === 'Seguimiento'; }).length;
    var totalSaldo = lista.reduce(function(sum, c) { return sum + (c.saldoPendiente || 0); }, 0);

    document.getElementById('statClientes').textContent = lista.length;
    document.getElementById('statVigentes').textContent = vigentes;
    document.getElementById('statProspectos').textContent = prospectos;
    document.getElementById('statSeguimiento').textContent = seguimiento;

    document.getElementById('sidebarBadgePanel').textContent = lista.length;
    document.getElementById('sidebarBadgeClientes').textContent = lista.length;
    document.getElementById('sidebarBadgeCampo').textContent = lista.length;
}

function pintarDashboard() {
    var user = USERS_DB[currentUser];
    var esCEOODirector = user && (user.rol === 'CEO' || user.rol === 'Director Comercial');
    
    var chartsRows = document.querySelectorAll('.charts-row');
    var rankingCard = document.getElementById('rankingCard');
    var statsGrid = document.getElementById('statsGrid');
    var kpiGrid = document.getElementById('kpiGrid');
    
    if (esCEOODirector) {
        chartsRows.forEach(function(el) { el.style.display = 'grid'; });
        if (rankingCard) rankingCard.style.display = 'block';
        if (statsGrid) statsGrid.style.display = 'none';
        if (kpiGrid) kpiGrid.style.display = 'grid';
        pintarDashboardCompleto();
    } else {
        chartsRows.forEach(function(el) { el.style.display = 'none'; });
        if (rankingCard) rankingCard.style.display = 'none';
        if (statsGrid) statsGrid.style.display = 'grid';
        if (kpiGrid) kpiGrid.style.display = 'none';
        pintarPanelInicio();
    }
}

// ============================================================
// FUNCIONES EXISTENTES (CLIENTES, ETC.)
// ============================================================
function pintarClientes() {
    var lista = clientesVisibles();
    var user = USERS_DB[currentUser];

    document.getElementById('filterNote').innerHTML = user && (user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador' || user.permisos.verTodosClientes) ?
        'Mostrando ' + lista.length + ' clientes de toda la cartera' :
        'Mostrando ' + lista.length + ' clientes asignados a ' + (user ? user.nombre : currentUser);

    var puedeEditar = hasPermission(currentUser, 'editarClientes');
    var puedeEliminar = hasPermission(currentUser, 'eliminarClientes');

    document.getElementById('tableBody').innerHTML = lista.map(function(c) {
        var rowClass = (c.id === window.ESTADO?.ultimoIdGuardado ? 'row-new' : '') + ' ' + (window.ESTADO?.clienteSeleccionado && window.ESTADO.clienteSeleccionado.id === c.id ? 'selected' : '');
        
        var acciones = '';
        if (puedeEditar) {
            acciones += '<button class="btn-icon" onclick="editarCliente(\'' + c.id + '\')" title="Editar">✎</button> ';
        }
        if (puedeEliminar) {
            acciones += '<button class="btn-icon danger" onclick="eliminarCliente(\'' + c.id + '\')" title="Eliminar">✕</button>';
        }
        if (!acciones) {
            acciones = '<span style="color:var(--text-muted);font-size:10px;">Sin permisos</span>';
        }

        return '<tr class="' + rowClass + '" data-id="' + c.id + '">' +
            '<td><strong>' + c.id + '</strong></td>' +
            '<td><strong>' + (c.prefijo ? c.prefijo + ' ' : '') + c.nombre + '</strong></td>' +
            '<td>' + (c.nombreComercial || '—') + '</td>' +
            '<td>' + c.giro + '</td>' +
            '<td><span class="pill ' + pillClase(c.estatus) + '">' + c.estatus + '</span></td>' +
            '<td>' + c.vendedor + '</td>' +
            '<td>' + c.celular + '</td>' +
            '<td style="white-space:nowrap;">' + acciones + '</td>' +
            '</tr>';
    }).join('') || '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:16px;">No hay clientes</td></tr>';

    document.querySelectorAll('#tableBody tr[data-id]').forEach(function(row) {
        row.addEventListener('dblclick', function() {
            var id = this.dataset.id;
            var cliente = CLIENTES.find(function(c) { return c.id === id; });
            if (cliente) mostrarDetalleCliente(cliente);
        });
        row.addEventListener('click', function(e) {
            if (e.target.tagName === 'BUTTON') return;
            var id = this.dataset.id;
            var cliente = CLIENTES.find(function(c) { return c.id === id; });
            if (cliente) mostrarDetalleCliente(cliente);
        });
    });

    document.getElementById('cardsList').innerHTML = lista.map(function(c) {
        var cardClass = (c.id === window.ESTADO?.ultimoIdGuardado ? 'card-new' : '') + ' ' + (window.ESTADO?.clienteSeleccionado && window.ESTADO.clienteSeleccionado.id === c.id ? 'selected' : '');
        
        var acciones = '';
        if (puedeEditar) {
            acciones += '<button class="btn-icon" onclick="event.stopPropagation(); editarCliente(\'' + c.id + '\')" title="Editar">✎</button> ';
        }
        if (puedeEliminar) {
            acciones += '<button class="btn-icon danger" onclick="event.stopPropagation(); eliminarCliente(\'' + c.id + '\')" title="Eliminar">✕</button>';
        }
        if (!acciones) {
            acciones = '<span style="color:var(--text-muted);font-size:10px;">Sin permisos</span>';
        }

        return '<div class="client-card ' + cardClass + '" data-id="' + c.id + '">' +
            '<div class="client-card-top">' +
            '<div><h3>' + (c.prefijo ? c.prefijo + ' ' : '') + c.nombre + '</h3><div class="comercial">' + (c.nombreComercial || 'Sin nombre comercial') + '</div></div>' +
            '<span class="client-card-id">' + c.id + '</span>' +
            '</div>' +
            '<div class="client-card-info">' +
            '<div><span class="k">Estatus</span><span class="pill ' + pillClase(c.estatus) + '">' + c.estatus + '</span></div>' +
            '<div><span class="k">Giro</span><span class="v">' + c.giro + '</span></div>' +
            '<div><span class="k">Vendedor</span><span class="v">' + c.vendedor + '</span></div>' +
            '<div><span class="k">Celular</span><a class="tel" href="tel:' + c.celular + '" onclick="event.stopPropagation();">' + c.celular + '</a></div>' +
            '</div>' +
            '<div style="display:flex; gap:6px; margin-top:6px; flex-wrap:wrap;">' +
            '<button class="btn-map" style="flex:1;" onclick="event.stopPropagation(); window.open(\'' + urlMapa(c.domicilio) + '\',\'_blank\')">📍 Ver mapa</button>' +
            '<div style="display:flex; gap:4px; align-items:center;">' + acciones + '</div>' +
            '</div>' +
            '</div>';
    }).join('') || '<div class="client-card" style="padding:16px;text-align:center;color:var(--text-muted);">No hay clientes</div>';

    document.querySelectorAll('.client-card[data-id]').forEach(function(card) {
        card.addEventListener('click', function(e) {
            if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
            var id = this.dataset.id;
            var cliente = CLIENTES.find(function(c) { return c.id === id; });
            if (cliente) mostrarDetalleCliente(cliente);
        });
    });
}

function pintarPermisosFormulario() {
    var user = USERS_DB[currentUser];
    var btnGuardar = document.getElementById('saveClientBtn');
    var editId = document.getElementById('editId').value;
    var esEdicion = !!editId;

    var tienePermiso = false;
    if (esEdicion) {
        tienePermiso = hasPermission(currentUser, 'editarClientes');
    } else {
        tienePermiso = hasPermission(currentUser, 'crearClientes');
    }

    if (!user || !tienePermiso) {
        if (btnGuardar) {
            btnGuardar.disabled = true;
            btnGuardar.textContent = 'Sin permisos';
        }
    } else {
        if (btnGuardar) {
            btnGuardar.disabled = false;
            btnGuardar.textContent = esEdicion ? 'Actualizar cliente' : 'Guardar cliente';
        }
    }
}

// ============================================================
// PINTAR USUARIOS
// ============================================================
function pintarUsuarios() {
    var users = getUsuarios();
    var tbody = document.getElementById('usersTableBody');

    tbody.innerHTML = '';
    users.forEach(function(u) {
        var isCEO = u.rol === 'CEO' || u.rol === 'Director Comercial' || u.rol === 'Administrador';
        var statusClass = u.estado === 'Activo' ? 'status-active' : 'status-inactive';
        var isCurrentUser = u.id === currentUser;
        var rolIcon = '';
        if (u.rol === 'CEO') rolIcon = '⭐';
        else if (u.rol === 'Director Comercial') rolIcon = '👔';

        var actions = '<button class="btn-icon" onclick="window.abrirEditarUsuario && window.abrirEditarUsuario(\'' + u.id + '\')" title="Editar usuario (modal)">✎</button>';
        if (u.id !== currentUser) {
            actions += '<button class="btn-icon danger" onclick="window.eliminarUsuario && window.eliminarUsuario(\'' + u.id + '\')" title="Eliminar">✕</button>';
        }

        var tr = document.createElement('tr');
        tr.className = 'toggle-row';
        tr.setAttribute('data-user', u.id);
        tr.innerHTML = '<td><span class="arrow">▶</span></td>' +
            '<td><strong>' + u.nombre + '</strong> ' + rolIcon + (isCurrentUser ? ' 👤' : '') + '</td>' +
            '<td>' + (u.email || '—') + '</td>' +
            '<td><span class="pill ' + (isCEO ? 'pill-vip' : 'pill-active') + '">' + u.rol + '</span></td>' +
            '<td><span class="status-badge ' + statusClass + '">' + u.estado + '</span></td>' +
            '<td style="text-align:center;">' + actions + '</td>';
        tbody.appendChild(tr);

        var detailTr = document.createElement('tr');
        detailTr.className = 'perm-detail-row';
        detailTr.setAttribute('data-user-detail', u.id);
        var td = document.createElement('td');
        td.setAttribute('colspan', '6');

        var permsHtml = '';
        var perms = u.permisos || {};

        for (var cat in CATEGORIAS_PERMISOS) {
            var permKeys = CATEGORIAS_PERMISOS[cat];
            var itemsHtml = '';
            var hasPerm = false;
            permKeys.forEach(function(key) {
                var allowed = perms[key] ? true : false;
                if (allowed) hasPerm = true;
                var label = PERMISOS_DISPONIBLES[key] || key;
                var disabled = isCEO ? 'disabled' : '';
                var checked = allowed ? 'checked' : '';
                itemsHtml += '<label class="perm-checkbox-item">' +
                    '<input type="checkbox" data-perm="' + key + '" ' + checked + ' ' + disabled + '>' +
                    '<span>' + label + '</span>' +
                    '</label>';
            });
            if (permKeys.some(function(k) { return perms[k] !== undefined; })) {
                permsHtml += '<div class="perm-category">' +
                    '<div class="perm-category-title">' + cat + '</div>' +
                    '<div class="perm-items">' + itemsHtml + '</div>' +
                    '</div>';
            }
        }

        if (!permsHtml) {
            permsHtml = '<div style="font-size:12px;color:var(--text-muted);">Sin permisos asignados</div>';
        }

        var canEditPerms = (currentUser && (USERS_DB[currentUser].rol === 'CEO' || USERS_DB[currentUser].rol === 'Director Comercial' || USERS_DB[currentUser].rol === 'Administrador'));
        var saveBtnHtml = '';
        if (canEditPerms && !isCEO) {
            saveBtnHtml = '<button class="btn btn-sm btn-primary save-perms-btn" data-user="' + u.id + '" style="margin-top:8px;">Guardar permisos</button>';
        } else if (isCEO) {
            saveBtnHtml = '<div style="margin-top:8px;font-size:11px;color:var(--text-muted);">✅ Permisos completos (rol CEO/Director/Admin)</div>';
        }

        td.innerHTML = permsHtml + saveBtnHtml;
        detailTr.appendChild(td);
        tbody.appendChild(detailTr);

        if (canEditPerms && !isCEO) {
            var saveBtn = detailTr.querySelector('.save-perms-btn');
            if (saveBtn) {
                saveBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    var userId = this.getAttribute('data-user');
                    guardarPermisosUsuario(userId);
                });
            }
        }

        tr.addEventListener('click', function(e) {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return;
            var userId = this.getAttribute('data-user');
            var detailRow = document.querySelector('tr.perm-detail-row[data-user-detail="' + userId + '"]');
            var arrowSpan = this.querySelector('.arrow');
            if (detailRow) {
                detailRow.classList.toggle('open');
                arrowSpan.classList.toggle('open');
            }
        });
    });
}

function guardarPermisosUsuario(username) {
    var user = USERS_DB[username];
    if (!user) {
        mostrarToast('Usuario no encontrado');
        return;
    }

    var detailRow = document.querySelector('tr.perm-detail-row[data-user-detail="' + username + '"]');
    if (!detailRow) return;

    var checkboxes = detailRow.querySelectorAll('input[type="checkbox"][data-perm]');
    var cambios = false;
    checkboxes.forEach(function(cb) {
        var permKey = cb.getAttribute('data-perm');
        var nuevoValor = cb.checked;
        if (user.permisos[permKey] !== nuevoValor) {
            user.permisos[permKey] = nuevoValor;
            cambios = true;
        }
    });

    if (!cambios) {
        mostrarToast('No se detectaron cambios');
        return;
    }

    guardarUsuariosEnStorage();
    pintarUsuarios();
    mostrarToast('✅ Permisos de ' + user.nombre + ' actualizados correctamente');
}

// ============================================================
// MOSTRAR DETALLE DEL CLIENTE - CORREGIDO
// ============================================================
function mostrarDetalleCliente(cliente) {
    // Si ya hay un detalle abierto, cerrarlo primero
    if (window.ESTADO && window.ESTADO.clienteSeleccionado) {
        cerrarDetalle();
    }
    
    // Pequeño delay para permitir que el cierre se complete
    setTimeout(function() {
        _mostrarDetalleCliente(cliente);
    }, 50);
}

function _mostrarDetalleCliente(cliente) {
    window.ESTADO.clienteSeleccionado = cliente;
    var panel = document.getElementById('detailPanel');
    var body = document.getElementById('detailBody');
    var title = document.getElementById('detailPanelTitle');

    if (!panel || !body) return;

    // Limpiar cualquier estado previo
    document.querySelectorAll('.selected').forEach(function(el) { el.classList.remove('selected'); });
    document.querySelectorAll('[data-id="' + cliente.id + '"]').forEach(function(el) { el.classList.add('selected'); });

    // Configurar el título
    title.textContent = 'Detalles del cliente';

    var user = USERS_DB[currentUser];
    var puedeEditar = hasPermission(currentUser, 'editarClientes');
    var puedeEliminar = hasPermission(currentUser, 'eliminarClientes');

    var acciones = '';
    if (puedeEditar) {
        acciones += '<button class="btn" onclick="editarCliente(\'' + cliente.id + '\'); cerrarDetalle();">✎ Editar</button>';
    }
    if (puedeEliminar) {
        acciones += '<button class="btn" style="border-color:var(--status-danger);color:var(--status-danger);" onclick="eliminarCliente(\'' + cliente.id + '\'); cerrarDetalle();">🗑 Eliminar</button>';
    }

    // Generar contenido del detalle
    var stageGuidanceHTML = '';
    var reqs = STAGE_REQUIREMENTS[cliente.estatus];
    if (reqs && reqs.items.length > 0) {
        var tareasCliente = getTareasPorCliente(cliente.id);
        var itemsDone = 0;
        var itemsTotal = reqs.items.length;
        var checklistHTML = '';
        reqs.items.forEach(function(item) {
            var count = tareasCliente.filter(t => t.tipo === item.type && t.completado).length;
            var done = count >= item.count;
            if (done) itemsDone++;
            var icon = done ? '✅' : '❌';
            var textClass = done ? 'ci-text done' : 'ci-text';
            checklistHTML += '<div class="check-item"><span class="ci-status ' + (done ? 'done' : 'pending') + '">' + icon + '</span><span class="' + textClass + '">' + item.label + ' (' + count + '/' + item.count + ')</span></div>';
        });
        var progress = itemsTotal > 0 ? (itemsDone / itemsTotal) * 100 : 0;
        var nextStage = reqs.nextStage ? 'Siguiente etapa: <strong>' + nextStage + '</strong>' : 'Etapa final';
        var statusMsg = itemsDone === itemsTotal ? '✅ ¡Listo para avanzar!' : '⚠️ Te faltan ' + (itemsTotal - itemsDone) + ' requisitos.';

        stageGuidanceHTML = '<div class="stage-checklist">' +
            '<div class="check-title">📌 Etapa actual: <strong>' + cliente.estatus + '</strong> · ' + nextStage + '</div>' +
            '<div class="stage-progress"><div class="fill" style="width:' + progress + '%;"></div></div>' +
            '<div style="font-size:11px; color:' + (itemsDone === itemsTotal ? 'var(--status-success)' : 'var(--status-warning)') + '; margin-bottom:6px;">' + statusMsg + '</div>' +
            checklistHTML +
            '</div>';
    } else {
        stageGuidanceHTML = '<div class="stage-checklist" style="background:#f0f5f0; border-color:#8ab8a0;"><div class="check-title">✅ Etapa <strong>' + cliente.estatus + '</strong> completada · No se requieren más acciones para avanzar.</div></div>';
    }

    var bodyHTML = stageGuidanceHTML +

        '<div class="detail-section"><div class="detail-section-title">Identificación</div>' +
        '<div class="detail-row"><span class="label">No. Cliente</span><span class="value"><strong>' + cliente.id + '</strong></span></div>' +
        '<div class="detail-row"><span class="label">Prefijo</span><span class="value">' + (cliente.prefijo || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Nombre</span><span class="value"><strong>' + cliente.nombre + '</strong></span></div>' +
        '<div class="detail-row"><span class="label">Nombre comercial</span><span class="value">' + (cliente.nombreComercial || '—') + '</span></div></div>' +

        '<div class="detail-section"><div class="detail-section-title">Perfil comercial</div>' +
        '<div class="detail-row"><span class="label">Giro</span><span class="value">' + cliente.giro + '</span></div>' +
        '<div class="detail-row"><span class="label">Nivel de precio</span><span class="value">' + (cliente.nivelPrecio || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Estatus</span><span class="value"><span class="pill ' + pillClase(cliente.estatus) + '">' + cliente.estatus + '</span></span></div>' +
        '<div class="detail-row"><span class="label">Comportamiento</span><span class="value">' + (cliente.comportamiento || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Origen</span><span class="value">' + (cliente.origen || '—') + '</span></div></div>' +

        '<div class="detail-section"><div class="detail-section-title">Vendedor y seguimiento</div>' +
        '<div class="detail-row"><span class="label">Vendedor asignado</span><span class="value"><strong>' + cliente.vendedor + '</strong></span></div>' +
        '<div class="detail-row"><span class="label">Responsable seguimiento</span><span class="value">' + (cliente.seguimiento || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Nivel de compra</span><span class="value">' + (cliente.nivelCompra || '—') + '</span></div></div>' +

        '<div class="detail-section"><div class="detail-section-title">Condiciones comerciales</div>' +
        '<div class="detail-row"><span class="label">Condiciones de pago</span><span class="value">' + cliente.condicionesPago + '</span></div>' +
        '<div class="detail-row"><span class="label">Línea de crédito</span><span class="value">$' + (cliente.lineaCredito ? cliente.lineaCredito.toLocaleString() : '0') + '</span></div>' +
        '<div class="detail-row"><span class="label">No. de tiendas</span><span class="value">' + (cliente.noTiendas || '0') + '</span></div>' +
        '<div class="detail-row"><span class="label">Paquetería de preferencia</span><span class="value">' + (cliente.paqueteriaPreferencia || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Requiere factura</span><span class="value">' + (cliente.factura || '—') + '</span></div></div>';

    if (cliente.factura === 'Sí') {
        bodyHTML += '<div class="detail-section" style="border:1px solid var(--accent);padding:10px;background:#f8faff;">' +
            '<div class="detail-section-title" style="color:var(--accent);">Datos fiscales</div>' +
            '<div class="detail-row"><span class="label">RFC</span><span class="value"><strong>' + (cliente.rfc || '—') + '</strong></span></div>' +
            '<div class="detail-row"><span class="label">Razón social</span><span class="value">' + (cliente.razonSocial || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Régimen fiscal</span><span class="value">' + (cliente.regimenFiscal || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Uso de CFDI</span><span class="value">' + (cliente.usoCFDI || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Constancia fiscal</span><span class="value">' + (cliente.constanciaFiscal ? '📎 ' + cliente.constanciaFiscal : '—') + '</span></div>' +
            '<div class="detail-row" style="margin-top:4px;border-top:1px solid var(--border-light);padding-top:4px;"><span class="label" style="font-weight:600;">Domicilio fiscal</span></div>' +
            '<div class="detail-row"><span class="label">Calle</span><span class="value">' + (cliente.domicilioFiscal?.calle || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">No. exterior</span><span class="value">' + (cliente.domicilioFiscal?.numero || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Colonia</span><span class="value">' + (cliente.domicilioFiscal?.colonia || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">CP</span><span class="value">' + (cliente.domicilioFiscal?.cp || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Ciudad</span><span class="value">' + (cliente.domicilioFiscal?.ciudad || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Estado</span><span class="value">' + (cliente.domicilioFiscal?.estado || '—') + '</span></div>' +
            '</div>';
    }

    var ultimaFecha = cliente.ultimaActualizacion || cliente.fechaVinculacion || 'Sin compras';
    bodyHTML += '<div class="detail-section"><div class="detail-section-title">Métricas comerciales</div>' +
        '<div class="detail-row"><span class="label">Última fecha de compra</span><span class="value">' + ultimaFecha + '</span></div>' +
        '<div class="detail-row"><span class="label">Volumen de compras</span><span class="value"><strong>$' + (cliente.volumenCompras || 0).toLocaleString() + '</strong></span></div>' +
        '<div class="detail-row"><span class="label">Saldo pendiente</span><span class="value" style="color:' + ((cliente.saldoPendiente || 0) > 0 ? 'var(--status-danger)' : 'var(--status-success)') + ';"><strong>$' + (cliente.saldoPendiente || 0).toLocaleString() + '</strong></span></div>' +
        '<div class="detail-row"><span class="label">Número de pedidos</span><span class="value"><strong>' + (cliente.numPedidos || 0) + '</strong></span></div></div>' +

        '<div class="detail-section"><div class="detail-section-title">Contacto</div>' +
        '<div class="detail-row"><span class="label">Celular</span><span class="value"><a href="tel:' + cliente.celular + '" style="color:var(--accent);text-decoration:none;">' + cliente.celular + '</a></span></div>' +
        '<div class="detail-row"><span class="label">Correo</span><span class="value">' + (cliente.correo ? '<a href="mailto:' + cliente.correo + '" style="color:var(--accent);text-decoration:none;">' + cliente.correo + '</a>' : '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Oficina</span><span class="value">' + (cliente.oficina || '—') + '</span></div></div>' +

        '<div class="detail-section"><div class="detail-section-title">Domicilio</div>' +
        '<div class="detail-row"><span class="label">Tipo</span><span class="value">' + (cliente.domicilio.tipo || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Calle</span><span class="value">' + cliente.domicilio.calle + '</span></div>' +
        '<div class="detail-row"><span class="label">No. Ext</span><span class="value">' + (cliente.domicilio.noExt || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">No. Int</span><span class="value">' + (cliente.domicilio.noInt || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Colonia</span><span class="value">' + cliente.domicilio.colonia + '</span></div>' +
        '<div class="detail-row"><span class="label">Ciudad</span><span class="value">' + cliente.domicilio.ciudadMunicipio + '</span></div>' +
        '<div class="detail-row"><span class="label">Estado</span><span class="value">' + cliente.domicilio.estado + '</span></div>' +
        '<div class="detail-row"><span class="label">CP</span><span class="value">' + (cliente.domicilio.cp || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">País</span><span class="value">' + cliente.domicilio.pais + '</span></div>' +
        '<div class="detail-row"><span class="label">Referencias</span><span class="value">' + (cliente.domicilio.referencias || '—') + '</span></div></div>' +

        '<div class="detail-section"><div class="detail-section-title">Información adicional</div>' +
        '<div class="detail-row"><span class="label">Fecha vinculación</span><span class="value">' + (cliente.fechaVinculacion || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Última actualización</span><span class="value">' + (cliente.ultimaActualizacion || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Comentarios</span><span class="value">' + (cliente.comentarios || '—') + '</span></div></div>';

    var tareas = getTareasPorCliente(cliente.id);
    var historialHTML = '<div class="detail-section"><div class="detail-section-title">📋 Historial de actividades</div>';
    if (tareas.length === 0) {
        historialHTML += '<div style="font-size:12px;color:var(--text-muted);padding:4px 0;">No hay actividades registradas.</div>';
    } else {
        historialHTML += '<div class="historial-tareas">';
        tareas.forEach(function(t) {
            var icon = '';
            if (t.tipo === 'llamada') icon = '📞';
            else if (t.tipo === 'correo') icon = '✉️';
            else if (t.tipo === 'reunion') icon = '🤝';
            else if (t.tipo === 'seguimiento') icon = '🔔';
            else icon = '📝';
            var completadoStr = t.completado ? '✅' : '⏳';
            var fechaHora = t.fecha || 'Sin fecha';
            if (t.horaLimite) {
                fechaHora += ' ⌛ ' + t.horaLimite;
            }
            historialHTML += '<div class="historial-item">' +
                    '<span class="h-icon">' + icon + '</span>' +
                    '<div class="h-content">' +
                    '<span class="h-type ' + t.tipo + '">' + t.tipo + '</span> ' +
                    t.descripcion +
                    (t.montoEstimado ? ' (💰 $' + t.montoEstimado.toLocaleString() + ')' : '') +
                    (t.etapa ? ' · Etapa: ' + t.etapa : '') +
                    '<div class="h-date">' + fechaHora + ' ' + completadoStr + (t.vendedor ? ' · ' + t.vendedor : '') + '</div>' +
                    '</div></div>';
        });
        historialHTML += '</div>';
    }
    historialHTML += '</div>';
    bodyHTML += historialHTML;

    bodyHTML += '<div class="detail-actions">' +
        '<button class="btn" onclick="window.open(\'' + urlMapa(cliente.domicilio) + '\',\'_blank\')">📍 Ver mapa</button>' +
        '<button class="btn btn-primary" onclick="window.location.href=\'tel:' + cliente.celular + '\'">📞 Llamar</button>' +
        (acciones ? acciones : '') +
        '</div>';

    // FORMULARIO DE CREACIÓN DE TAREA MEJORADO CON FECHA Y HORA LÍMITE
    bodyHTML += '<div class="detail-section" style="border-top:2px solid var(--accent);padding-top:12px;margin-top:8px;">' +
        '<div class="detail-section-title" style="font-size:12px;color:var(--accent);">➕ Agregar nueva tarea</div>' +
        '<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">' +
        '<div class="field" style="margin-bottom:0;">' +
        '<label style="font-size:10px;font-weight:600;color:var(--text-secondary);">Tipo</label>' +
        '<select id="tareaTipoRapida" style="width:100%;padding:4px 6px;border:1px solid var(--border);border-radius:var(--radius);font-size:12px;">' +
        '<option value="llamada">📞 Llamada</option>' +
        '<option value="correo">✉️ Correo</option>' +
        '<option value="reunion">🤝 Reunión</option>' +
        '<option value="seguimiento">🔔 Seguimiento</option>' +
        '<option value="nota">📝 Nota</option>' +
        '</select>' +
        '</div>' +
        '<div class="field" style="margin-bottom:0;">' +
        '<label style="font-size:10px;font-weight:600;color:var(--text-secondary);">Fecha de asignación <span style="color:var(--status-danger);">*</span></label>' +
        '<input type="date" id="tareaFechaRapida" style="width:100%;padding:4px 6px;border:1px solid var(--border);border-radius:var(--radius);font-size:12px;" value="' + new Date().toISOString().slice(0,10) + '">' +
        '</div>' +
        '</div>' +
        '<div style="display:grid; grid-template-columns:2fr 1fr; gap:8px; margin-top:6px;">' +
        '<div class="field" style="margin-bottom:0;">' +
        '<label style="font-size:10px;font-weight:600;color:var(--text-secondary);">Descripción <span style="color:var(--status-danger);">*</span></label>' +
        '<input type="text" id="tareaDescRapida" placeholder="Ej: Llamar para confirmar pedido..." style="width:100%;padding:4px 6px;border:1px solid var(--border);border-radius:var(--radius);font-size:12px;">' +
        '</div>' +
        '<div class="field" style="margin-bottom:0;">' +
        '<label style="font-size:10px;font-weight:600;color:var(--text-secondary);">Hora límite <span style="color:var(--status-danger);">*</span></label>' +
        '<input type="time" id="tareaHoraRapida" style="width:100%;padding:4px 6px;border:1px solid var(--border);border-radius:var(--radius);font-size:12px;" value="17:00">' +
        '</div>' +
        '</div>' +
        '<div style="margin-top:6px;display:flex;gap:6px;">' +
        '<button class="btn btn-primary" id="btnGuardarTareaRapida" style="flex:1;padding:4px 12px;font-size:12px;">➕ Guardar tarea</button>' +
        '<button class="btn" id="btnCancelarTareaRapida" style="padding:4px 12px;font-size:12px;">✕ Cancelar</button>' +
        '</div>' +
        '</div>';

    // Asignar el contenido
    body.innerHTML = bodyHTML;

    // Abrir el panel
    panel.classList.add('open');

    // Eventos del formulario de tarea rápida
    setTimeout(function() {
        document.getElementById('btnGuardarTareaRapida')?.addEventListener('click', function() {
            var tipo = document.getElementById('tareaTipoRapida').value;
            var fecha = document.getElementById('tareaFechaRapida').value;
            var hora = document.getElementById('tareaHoraRapida').value;
            var descripcion = document.getElementById('tareaDescRapida').value.trim();

            if (!fecha) {
                mostrarToast('⚠️ La fecha de asignación es obligatoria');
                document.getElementById('tareaFechaRapida').focus();
                return;
            }
            if (!hora) {
                mostrarToast('⚠️ La hora límite de ejecución es obligatoria');
                document.getElementById('tareaHoraRapida').focus();
                return;
            }
            if (!descripcion) {
                mostrarToast('⚠️ La descripción de la tarea es obligatoria');
                document.getElementById('tareaDescRapida').focus();
                return;
            }

            var vendedor = cliente.vendedor || currentUser || 'Sistema';
            crearTarea({
                clienteId: cliente.id,
                tipo: tipo,
                descripcion: descripcion + ' (Límite: ' + hora + 'h)',
                fecha: fecha,
                horaLimite: hora,
                vendedor: vendedor,
                montoEstimado: cliente.volumenCompras || 0,
                etapa: STAGE_MAP[cliente.estatus] || 'otros'
            });

            refrescarTodo();
            mostrarToast('✅ Tarea creada para ' + cliente.nombre + ' (Fecha: ' + fecha + ' - Límite: ' + hora + 'h)');
            
            document.getElementById('tareaDescRapida').value = '';
            document.getElementById('tareaHoraRapida').value = '17:00';
            
            if (document.getElementById('view-panel').classList.contains('active')) {
                pintarDashboard();
                initCalendar();
            }
            updateNotificationBell();
            renderAlertas();
        });

        document.getElementById('btnCancelarTareaRapida')?.addEventListener('click', function() {
            document.getElementById('tareaDescRapida').value = '';
            document.getElementById('tareaHoraRapida').value = '17:00';
            document.getElementById('tareaFechaRapida').value = new Date().toISOString().slice(0,10);
            mostrarToast('Formulario limpiado');
        });
    }, 100);
}

// ============================================================
// CERRAR DETALLE - CORREGIDO Y ROBUSTO
// ============================================================
function cerrarDetalle() {
    var panel = document.getElementById('detailPanel');
    var body = document.getElementById('detailBody');
    
    // Remover clase open para ocultar el panel
    if (panel) {
        panel.classList.remove('open');
    }
    
    // Limpiar el contenido del body para liberar memoria y eventos
    if (body) {
        // Guardar referencia al contenedor padre
        var parent = body.parentNode;
        // Crear un nuevo elemento body limpio
        var nuevoBody = document.createElement('div');
        nuevoBody.id = 'detailBody';
        nuevoBody.className = 'detail-body';
        nuevoBody.innerHTML = '<div class="detail-empty">Selecciona un cliente para ver sus datos</div>';
        // Reemplazar el body antiguo con el nuevo
        if (parent) {
            parent.replaceChild(nuevoBody, body);
        }
        // Actualizar referencia global
        document.getElementById('detailBody');
    }
    
    // Limpiar estado
    window.ESTADO.clienteSeleccionado = null;
    
    // Remover clases selected de cualquier elemento
    document.querySelectorAll('.selected').forEach(function(el) {
        el.classList.remove('selected');
    });
    
    // Asegurar que el panel de detalles de inventario también se cierre si está abierto
    var invPanel = document.getElementById('inventarioDetailPanel');
    if (invPanel) {
        invPanel.classList.remove('open');
    }
    
    // Remover cualquier modal o overlay que pueda haber quedado abierto
    document.querySelectorAll('.modal-overlay.open').forEach(function(modal) {
        modal.classList.remove('open');
    });
}

function autoAsignarVendedor() {
    if (!currentUser) return;

    var vendedorSelect = document.getElementById('vendedorSelect');
    if (!vendedorSelect) return;

    for (var i = 0; i < vendedorSelect.options.length; i++) {
        if (vendedorSelect.options[i].value === currentUser) {
            vendedorSelect.value = currentUser;
            return;
        }
    }

    var user = USERS_DB[currentUser];
    if (user) {
        var newOption = document.createElement('option');
        newOption.value = currentUser;
        newOption.textContent = user.nombre;
        vendedorSelect.appendChild(newOption);
        vendedorSelect.value = currentUser;
    }
}

function actualizarToolbarDesdeRender() {
    var toolbar = document.getElementById('toolbar');
    var modulosClientes = ['panel', 'clientes', 'nuevo', 'campo', 'finanzas'];
    var vistaActual = window.ESTADO ? window.ESTADO.vistaActual : 'panel';
    
    if (modulosClientes.indexOf(vistaActual) !== -1) {
        if (vistaActual === 'campo' || vistaActual === 'finanzas') {
            toolbar.style.display = 'none';
            return;
        }
        toolbar.style.display = 'flex';
        var user = USERS_DB[currentUser];
        if (user) {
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
    } else {
        toolbar.style.display = 'none';
    }
}

function refrescarTodo() {
    if (!currentUser) return;

    pintarRol();
    pintarDashboard();
    pintarClientes();
    if (document.getElementById('view-campo').classList.contains('active')) {
        if (typeof initPipelineView === 'function') {
            initPipelineView();
        }
    }
    if (document.getElementById('view-finanzas').classList.contains('active')) {
        pintarFinanzas();
    }
    pintarPermisosFormulario();
    pintarUsuarios();
    actualizarSesion();
    actualizarToolbarDesdeRender();

    if (window.ESTADO && window.ESTADO.clienteSeleccionado) {
        var clienteActual = CLIENTES.find(function(c) { return c.id === window.ESTADO.clienteSeleccionado.id; });
        if (clienteActual) {
            mostrarDetalleCliente(clienteActual);
        } else {
            cerrarDetalle();
        }
    }
}

function pintarPanel() {
    pintarDashboard();
}

// ============================================================
// FINANZAS Y CONTABILIDAD
// ============================================================
function pintarFinanzas() {
    var lista = clientesVisibles();
    var tbody = document.getElementById('finanzasTableBody');
    document.getElementById('finanzasSubtitle').textContent = 'Mostrando ' + lista.length + ' clientes con datos fiscales';

    tbody.innerHTML = '';
    lista.forEach(function(c) {
        var hasFiscal = c.rfc && c.razonSocial;
        var constancia = c.constanciaFiscal ? '📎' : '—';
        var tr = document.createElement('tr');
        tr.setAttribute('data-id', c.id);
        tr.innerHTML = `
            <td><strong>${c.nombre}</strong></td>
            <td>${c.rfc || '—'}</td>
            <td>${c.razonSocial || '—'}</td>
            <td>${c.regimenFiscal || '—'}</td>
            <td>${c.usoCFDI || '—'}</td>
            <td>${constancia}</td>
        `;
        tr.addEventListener('click', function() {
            var id = this.getAttribute('data-id');
            var cliente = CLIENTES.find(function(cl) { return cl.id === id; });
            if (cliente) {
                mostrarDetalleFiscal(cliente);
            }
        });
        tbody.appendChild(tr);
    });

    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:16px;">No hay clientes disponibles</td></tr>';
    }
}

function mostrarDetalleFiscal(cliente) {
    // Cerrar cualquier detalle previo
    cerrarDetalle();
    
    setTimeout(function() {
        _mostrarDetalleFiscal(cliente);
    }, 50);
}

function _mostrarDetalleFiscal(cliente) {
    var panel = document.getElementById('detailPanel');
    var body = document.getElementById('detailBody');
    var title = document.getElementById('detailPanelTitle');
    title.textContent = 'Datos fiscales de ' + cliente.nombre;

    document.querySelectorAll('.selected').forEach(function(el) { el.classList.remove('selected'); });
    document.querySelectorAll('[data-id="' + cliente.id + '"]').forEach(function(el) { el.classList.add('selected'); });

    var html = '<div class="detail-section"><div class="detail-section-title">Datos fiscales</div>' +
        '<div class="detail-row"><span class="label">RFC</span><span class="value"><strong>' + (cliente.rfc || '—') + '</strong></span></div>' +
        '<div class="detail-row"><span class="label">Razón social</span><span class="value">' + (cliente.razonSocial || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Régimen fiscal</span><span class="value">' + (cliente.regimenFiscal || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Uso de CFDI</span><span class="value">' + (cliente.usoCFDI || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Correo fiscal</span><span class="value">' + (cliente.correo || '—') + '</span></div>' +
        '<div class="detail-row"><span class="label">Constancia</span><span class="value">' + (cliente.constanciaFiscal ? '📎 ' + cliente.constanciaFiscal : '—') + '</span></div>' +
        '</div>';

    if (cliente.constanciaFiscal) {
        html += '<div class="detail-section"><div class="detail-section-title">Constancia de situación fiscal</div>' +
            '<div style="display:flex; gap:8px;">' +
            '<button class="btn btn-primary" style="flex:1;" onclick="mostrarConstanciaFiscal(\'' + cliente.id + '\')">👁 Ver constancia</button>' +
            (cliente.constanciaBase64 ?
                '<a class="btn" style="flex:1; text-align:center; text-decoration:none;" href="' + cliente.constanciaBase64 + '" download="' + cliente.constanciaFiscal + '">⬇ Descargar</a>' :
                '<button class="btn" style="flex:1;" disabled title="Archivo original no disponible">⬇ Descargar</button>') +
            '</div></div>';
    }

    if (cliente.domicilioFiscal && cliente.domicilioFiscal.calle) {
        html += '<div class="detail-section"><div class="detail-section-title">Domicilio fiscal</div>' +
            '<div class="detail-row"><span class="label">Calle</span><span class="value">' + (cliente.domicilioFiscal.calle || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Número</span><span class="value">' + (cliente.domicilioFiscal.numero || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Colonia</span><span class="value">' + (cliente.domicilioFiscal.colonia || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">CP</span><span class="value">' + (cliente.domicilioFiscal.cp || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Ciudad</span><span class="value">' + (cliente.domicilioFiscal.ciudad || '—') + '</span></div>' +
            '<div class="detail-row"><span class="label">Estado</span><span class="value">' + (cliente.domicilioFiscal.estado || '—') + '</span></div>' +
            '</div>';
    }

    html += '<div class="detail-actions">' +
        '<button class="btn" onclick="window.location.href=\'#\'">📄 Exportar datos</button>' +
        '<button class="btn btn-primary" onclick="cerrarDetalle()">Cerrar</button>' +
        '</div>';

    body.innerHTML = html;
    panel.classList.add('open');
}

var currentConstanciaDescarga = { base64: null, nombre: null };

function descargarConstanciaActual() {
    if (!currentConstanciaDescarga.base64) {
        mostrarToast('El archivo original no está disponible para descargar');
        return;
    }
    var a = document.createElement('a');
    a.href = currentConstanciaDescarga.base64;
    a.download = currentConstanciaDescarga.nombre || 'constancia_fiscal';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

function mostrarConstanciaFiscal(clienteId) {
    var cliente = CLIENTES.find(function(c) { return c.id === clienteId; });
    if (!cliente) {
        mostrarToast('Cliente no encontrado');
        return;
    }
    if (!cliente.constanciaFiscal) {
        mostrarToast('No hay constancia disponible');
        return;
    }

    var modal = document.getElementById('constanciaModal');
    var container = document.getElementById('constanciaPreviewContainer');

    currentConstanciaDescarga.base64 = cliente.constanciaBase64 || null;
    currentConstanciaDescarga.nombre = cliente.constanciaFiscal || null;

    if (cliente.constanciaBase64) {
        var base64 = cliente.constanciaBase64;
        var fileName = cliente.constanciaFiscal.toLowerCase();
        var isPDF = fileName.endsWith('.pdf');
        var isImage = fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png') || fileName.endsWith('.gif');

        if (isPDF) {
            container.innerHTML = '<iframe src="' + base64 + '" style="width:100%;height:70vh;border:none;"></iframe>';
        } else if (isImage) {
            container.innerHTML = '<img src="' + base64 + '" alt="Constancia fiscal" style="max-width:100%;max-height:70vh;object-fit:contain;">';
        } else {
            container.innerHTML = '<div style="padding:20px;background:#f8f9fa;border:1px solid var(--border-light);">' +
                '<p style="font-size:14px;color:var(--text-primary);">📎 <strong>' + cliente.constanciaFiscal + '</strong></p>' +
                '<p style="font-size:12px;color:var(--text-muted);">El archivo no está disponible para visualización (no se almacenó el archivo original).</p>' +
                '</div>';
        }
    } else {
        container.innerHTML = '<div style="padding:20px;background:#f8f9fa;border:1px solid var(--border-light);">' +
            '<p style="font-size:14px;color:var(--text-primary);">📎 <strong>' + cliente.constanciaFiscal + '</strong></p>' +
            '<p style="font-size:12px;color:var(--text-muted);">El archivo no está disponible para visualización (no se almacenó el archivo original).</p>' +
            '</div>';
    }

    modal.classList.add('open');
}

// ================================================
// PIPELINE (KANBAN) - VERSIÓN COMPLETAMENTE FUNCIONAL CON BÚSQUEDA ESTILIZADA
// ================================================
const STAGE_MAP = {
    'Vigente': 'activo',
    'Prospecto': 'seguimiento',
    'Seguimiento': 'seguimiento',
    'No contactar': 'descartado',
    'Desconocido': 'otros',
    'No vigente': 'recuperacion'
};

const STAGE_TO_ESTATUS = {
    'seguimiento': 'Seguimiento',
    'activo': 'Vigente',
    'recuperacion': 'No vigente',
    'descartado': 'No contactar',
    'otros': 'Desconocido'
};

const PIPELINE_STAGES = [
    { id: 'seguimiento', name: 'Seguimiento', color: '#C4A050' },
    { id: 'activo', name: 'Cliente activo', color: '#3A8A6A' },
    { id: 'recuperacion', name: 'Recuperación', color: '#8A6AAA' },
    { id: 'descartado', name: 'Descartado', color: '#8A8A8A' },
    { id: 'otros', name: 'Otros asuntos', color: '#A06A7A' }
];

const CARD_COLORS = ['#4A7A9C', '#6A8AAA', '#C4A050', '#3A8A6A', '#8A6AAA', '#A06A7A', '#5A8A8A'];

var pipelineSearchQuery = '';

function clienteToPipeline(cliente) {
    const stageId = STAGE_MAP[cliente.estatus] || 'otros';
    const color = PIPELINE_STAGES.find(s => s.id === stageId)?.color || '#8A8A8A';
    return {
        id: cliente.id,
        name: cliente.nombre,
        product: cliente.nombreComercial || cliente.giro || 'Producto',
        valor: cliente.volumenCompras || 0,
        accion: cliente.comentarios || 'Sin acción',
        nota: cliente.comentarios || '',
        stage: stageId,
        color: color,
        _clienteId: cliente.id,
        vendedor: cliente.vendedor || '',
        giro: cliente.giro || '',
        estatus: cliente.estatus || '',
        nombreComercial: cliente.nombreComercial || '',
        celular: cliente.celular || ''
    };
}

function getPipelineData() {
    const lista = clientesVisibles();
    return lista.map(clienteToPipeline);
}

function getPipelineDataFiltrada() {
    var data = getPipelineData();
    var query = pipelineSearchQuery.toLowerCase().trim();
    
    if (query) {
        data = data.filter(function(item) {
            var searchText = (
                item.name + ' ' +
                item.product + ' ' +
                item.id + ' ' +
                (item.vendedor || '') + ' ' +
                (item.giro || '') + ' ' +
                (item.estatus || '') + ' ' +
                (item.nombreComercial || '') + ' ' +
                (item.celular || '')
            ).toLowerCase();
            return searchText.indexOf(query) !== -1;
        });
    }
    
    return data;
}

function moveClienteToStage(clienteId, newStage) {
    const cliente = CLIENTES.find(c => String(c.id) === String(clienteId));
    if (!cliente) {
        console.warn('Cliente no encontrado para mover:', clienteId);
        return false;
    }
    const nuevoEstatus = STAGE_TO_ESTATUS[newStage];
    if (!nuevoEstatus) {
        console.warn('Etapa no válida:', newStage);
        return false;
    }
    if (cliente.estatus === nuevoEstatus) {
        console.log('El cliente ya está en esa etapa');
        return false;
    }
    cliente.estatus = nuevoEstatus;
    guardarClientesEnStorage();
    console.log('Cliente movido a:', nuevoEstatus);
    return true;
}

let pipelineInitialized = false;

function renderPipeline() {
    const board = document.getElementById('board');
    if (!board) return;

    const data = getPipelineDataFiltrada();

    document.getElementById('totalCountPipeline').textContent = data.length;
    const total = data.reduce((s, c) => s + (c.valor || 0), 0);
    document.getElementById('totalValuePipeline').textContent = '$' + total.toLocaleString();

    board.innerHTML = '';

    PIPELINE_STAGES.forEach(stage => {
        const items = data.filter(c => c.stage === stage.id);
        const totalStage = items.reduce((s, c) => s + (c.valor || 0), 0);

        const col = document.createElement('div');
        col.className = 'pipeline-column';
        col.dataset.stage = stage.id;

        const header = document.createElement('div');
        header.className = 'pipeline-column-header';
        header.innerHTML = `
            <div class="stage-row">
                <span class="stage-dot" style="background:${stage.color}"></span>
                <span class="stage-name">${stage.name}</span>
                <span class="stage-count">${items.length}</span>
            </div>
            <div class="stage-total">${totalStage > 0 ? '$' + totalStage.toLocaleString() : '—'}</div>
        `;
        col.appendChild(header);

        const list = document.createElement('div');
        list.className = 'pipeline-cards';
        if (items.length === 0) {
            list.innerHTML = '<div class="empty-message">Vacío</div>';
        } else {
            items.forEach(c => list.appendChild(createPipelineCard(c)));
        }
        col.appendChild(list);

        attachDropZone(col, stage.id);

        board.appendChild(col);
    });
}

function createPipelineCard(item) {
    const card = document.createElement('div');
    card.className = 'pipeline-card';
    card.style.borderLeftColor = item.color;
    card.draggable = true;
    card.dataset.id = item.id;

    var infoExtra = '';
    if (item.nombreComercial) {
        infoExtra += '<span style="font-size:10px; color:var(--text-muted);">' + item.nombreComercial + '</span>';
    }
    if (item.vendedor) {
        infoExtra += (infoExtra ? ' · ' : '') + '<span style="font-size:10px; color:var(--text-muted);">' + item.vendedor + '</span>';
    }

    card.innerHTML = `
        <div class="card-top">
            <span class="card-dot" style="background:${item.color}"></span>
            <span class="card-name" title="${item.name}">${item.name}</span>
        </div>
        <div class="card-product" title="${item.product}">${item.product}</div>
        <div style="font-size:10px; color:var(--text-muted); margin:2px 0;">${infoExtra}</div>
        <div class="card-footer">
            <span class="card-valor" style="color:${item.color}">${item.valor > 0 ? '$' + item.valor.toLocaleString() : '—'}</span>
            <span class="card-accion" title="${item.accion}">${item.accion}</span>
        </div>
    `;

    card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', String(item.id));
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => card.classList.add('dragging'), 0);
    });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));

    card.addEventListener('click', (e) => {
        e.stopPropagation();
        openPipelineModal(item);
    });

    return card;
}

function attachDropZone(col, stageId) {
    col.removeEventListener('dragenter', null);
    col.removeEventListener('dragover', null);
    col.removeEventListener('dragleave', null);
    col.removeEventListener('drop', null);

    col.addEventListener('dragenter', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        col.classList.add('drop-active');
    });

    col.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        col.classList.add('drop-active');
    });

    col.addEventListener('dragleave', (e) => {
        if (!col.contains(e.relatedTarget)) {
            col.classList.remove('drop-active');
        }
    });

    col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drop-active');
        const clienteId = e.dataTransfer.getData('text/plain');
        if (!clienteId) {
            mostrarToast('Error: no se pudo identificar el cliente');
            return;
        }
        const cliente = CLIENTES.find(c => String(c.id) === String(clienteId));
        if (!cliente) {
            mostrarToast('Cliente no encontrado');
            return;
        }
        const oldStage = STAGE_MAP[cliente.estatus] || 'otros';
        if (oldStage === stageId) {
            mostrarToast('El cliente ya está en esta etapa');
            return;
        }
        const moved = moveClienteToStage(clienteId, stageId);
        if (moved) {
            mostrarToast('Cliente movido a "' + PIPELINE_STAGES.find(s => s.id === stageId).name + '"');
            renderPipeline();
            if (document.getElementById('view-clientes').classList.contains('active')) {
                pintarClientes();
            }
            if (document.getElementById('view-panel').classList.contains('active')) {
                pintarDashboard();
            }
            if (document.getElementById('view-finanzas').classList.contains('active')) {
                pintarFinanzas();
            }
        } else {
            mostrarToast('No se pudo mover el cliente');
        }
    });
}

let currentPipelineModalId = null;

function openPipelineModal(item) {
    currentPipelineModalId = item.id;
    const stage = PIPELINE_STAGES.find(s => s.id === item.stage);
    document.getElementById('modalTitlePipeline').textContent = 'Detalle del cliente';
    document.getElementById('modalStage').textContent = stage ? stage.name : item.stage;
    document.getElementById('modalName').textContent = item.name;
    document.getElementById('modalProduct').textContent = item.product;
    document.getElementById('modalValor').textContent = item.valor > 0 ? '$' + item.valor.toLocaleString() : '—';
    document.getElementById('modalAccion').textContent = item.accion;
    document.getElementById('modalNota').textContent = item.nota || '—';
    document.getElementById('modalPipeline').classList.add('open');
}

function closePipelineModal() {
    document.getElementById('modalPipeline').classList.remove('open');
    currentPipelineModalId = null;
}

function deletePipelineClient() {
    if (!currentPipelineModalId) return;
    const cliente = CLIENTES.find(c => c.id === currentPipelineModalId);
    if (!cliente) return;
    if (confirm('¿Eliminar el cliente "' + cliente.nombre + '" (' + cliente.id + ')? Esta acción no se puede deshacer.')) {
        const idx = CLIENTES.indexOf(cliente);
        if (idx !== -1) {
            CLIENTES.splice(idx, 1);
            guardarClientesEnStorage();
            renderPipeline();
            if (document.getElementById('view-clientes').classList.contains('active')) pintarClientes();
            if (document.getElementById('view-panel').classList.contains('active')) pintarDashboard();
            if (document.getElementById('view-finanzas').classList.contains('active')) pintarFinanzas();
            mostrarToast('Cliente eliminado');
            closePipelineModal();
        }
    }
}

function inicializarPipelineEvents() {
    if (pipelineInitialized) return;
    pipelineInitialized = true;

    document.getElementById('modalClosePipeline').addEventListener('click', closePipelineModal);
    document.getElementById('modalOkPipeline').addEventListener('click', closePipelineModal);
    document.getElementById('modalDeletePipeline').addEventListener('click', deletePipelineClient);
    document.getElementById('modalPipeline').addEventListener('click', function(e) {
        if (e.target === this) closePipelineModal();
    });
}

function initPipelineView() {
    const toolbar = document.getElementById('toolbar');
    if (toolbar) toolbar.style.display = 'none';
    
    var pipelineContainer = document.getElementById('pipelineContainer');
    var existingSearch = document.getElementById('pipelineSearchBar');
    
    if (!existingSearch && pipelineContainer) {
        var searchBar = document.createElement('div');
        searchBar.id = 'pipelineSearchBar';
        searchBar.style.cssText = `
            margin-bottom: 16px;
            display: flex;
            align-items: center;
            gap: 12px;
            flex-wrap: wrap;
            background: var(--bg-surface);
            border: 1px solid var(--border-light);
            padding: 8px 16px 8px 12px;
            border-radius: var(--radius);
            box-shadow: var(--shadow);
            transition: all 0.2s ease;
        `;
        
        searchBar.innerHTML = `
            <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:200px;">
                <span style="color:var(--text-muted); font-size:16px;">🔍</span>
                <input type="search" id="pipelineSearchInput" 
                    placeholder="Buscar cliente por nombre, tienda, ID, vendedor o giro..." 
                    style="
                        border: none;
                        background: transparent;
                        padding: 6px 4px;
                        font-size: 13px;
                        font-family: var(--font);
                        color: var(--text-primary);
                        width: 100%;
                        outline: none;
                    "
                >
                <span id="pipelineSearchClear" 
                    style="
                        cursor: pointer;
                        color: var(--text-muted);
                        font-size: 16px;
                        display: none;
                        transition: color 0.2s;
                        padding: 2px 4px;
                    "
                    title="Limpiar búsqueda"
                >✕</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
                <span id="pipelineSearchCount" 
                    style="
                        font-size: 12px;
                        color: var(--text-muted);
                        background: var(--bg-toolbar);
                        padding: 2px 12px;
                        border: 1px solid var(--border-light);
                        border-radius: 12px;
                        font-weight: 500;
                        display: none;
                    "
                ></span>
                <button id="pipelineClearSearchBtn" 
                    class="btn btn-sm" 
                    style="
                        padding: 4px 14px;
                        font-size: 11px;
                        border-color: var(--border);
                        background: var(--bg-surface);
                        color: var(--text-secondary);
                        border-radius: var(--radius);
                        cursor: pointer;
                        transition: all 0.15s ease;
                        font-family: var(--font);
                        display: none;
                    "
                >
                    <span style="margin-right:4px;">✕</span> Limpiar
                </button>
            </div>
        `;
        
        var header = pipelineContainer.querySelector('.pipeline-header');
        if (header) {
            header.after(searchBar);
        } else {
            pipelineContainer.prepend(searchBar);
        }
        
        var searchInput = document.getElementById('pipelineSearchInput');
        var searchCount = document.getElementById('pipelineSearchCount');
        var clearBtn = document.getElementById('pipelineClearSearchBtn');
        var clearIcon = document.getElementById('pipelineSearchClear');
        
        function updatePipelineSearch() {
            var query = searchInput.value;
            pipelineSearchQuery = query;
            
            if (clearIcon) {
                clearIcon.style.display = query.length > 0 ? 'inline' : 'none';
            }
            if (clearBtn) {
                clearBtn.style.display = query.length > 0 ? 'inline-flex' : 'none';
            }
            
            renderPipeline();
            
            if (searchCount) {
                var total = getPipelineData().length;
                var filtrados = getPipelineDataFiltrada().length;
                if (query.length > 0) {
                    searchCount.style.display = 'inline';
                    searchCount.textContent = filtrados + ' de ' + total + ' clientes';
                } else {
                    searchCount.style.display = 'none';
                }
            }
        }
        
        var searchTimeout;
        searchInput.addEventListener('input', function(e) {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(updatePipelineSearch, 200);
        });
        
        if (clearIcon) {
            clearIcon.addEventListener('click', function() {
                searchInput.value = '';
                updatePipelineSearch();
                searchInput.focus();
            });
        }
        
        if (clearBtn) {
            clearBtn.addEventListener('click', function() {
                searchInput.value = '';
                updatePipelineSearch();
                searchInput.focus();
            });
        }
        
        searchInput.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                searchInput.value = '';
                updatePipelineSearch();
                searchInput.blur();
            }
        });
        
        searchInput.addEventListener('focus', function() {
            var parent = this.closest('#pipelineSearchBar');
            if (parent) {
                parent.style.borderColor = 'var(--accent)';
                parent.style.boxShadow = 'var(--shadow-lg)';
            }
        });
        
        searchInput.addEventListener('blur', function() {
            var parent = this.closest('#pipelineSearchBar');
            if (parent) {
                parent.style.borderColor = 'var(--border-light)';
                parent.style.boxShadow = 'var(--shadow)';
            }
        });
    }
    
    renderPipeline();
    inicializarPipelineEvents();
}

// ============================================================
// CALENDARIO PROFESIONAL Y AGENDA - CON CHECKBOXES PARA COMPLETAR TAREAS
// ============================================================

var calendarCurrentDate = new Date();
var calendarViewMode = 'month';
var calendarInitialized = false;

function getEventsForDate(dateStr) {
    var events = [];
    var clientes = clientesVisibles();
    clientes.forEach(function(c) {
        var stage = STAGE_MAP[c.estatus] || 'otros';
        var color = PIPELINE_STAGES.find(s => s.id === stage)?.color || '#8A8A8A';
        var fechaCierre = new Date(c.ultimaActualizacion);
        fechaCierre.setDate(fechaCierre.getDate() + 30);
        var fechaStrCierre = fechaCierre.toISOString().slice(0,10);
        if (fechaStrCierre === dateStr) {
            events.push({
                tipo: 'cierre',
                nombre: c.nombre,
                color: color,
                id: c.id,
                descripcion: 'Cierre estimado',
                urgente: fechaCierre.toISOString().slice(0,10) === new Date().toISOString().slice(0,10),
                esTarea: false,
                clienteId: c.id
            });
        }
        var tareas = getTareasPorCliente(c.id);
        tareas.forEach(function(t) {
            if (t.fecha === dateStr) {
                events.push({
                    tipo: 'tarea',
                    nombre: t.descripcion,
                    color: color,
                    id: t.id,
                    descripcion: t.tipo,
                    urgente: t.fecha === new Date().toISOString().slice(0,10) && !t.completado,
                    completado: t.completado || false,
                    esTarea: true,
                    clienteId: c.id,
                    clienteNombre: c.nombre,
                    tareaData: t,
                    horaLimite: t.horaLimite || null
                });
            }
        });
    });
    var tareasGenerales = TAREAS.filter(t => t.clienteId === null && t.fecha === dateStr);
    tareasGenerales.forEach(function(t) {
        events.push({
            tipo: 'tarea',
            nombre: t.descripcion,
            color: '#6A8AAA',
            id: t.id,
            descripcion: t.tipo,
            urgente: t.fecha === new Date().toISOString().slice(0,10) && !t.completado,
            completado: t.completado || false,
            esTarea: true,
            clienteId: null,
            clienteNombre: 'General',
            tareaData: t,
            horaLimite: t.horaLimite || null
        });
    });
    return events;
}

function toggleTareaCompletada(taskId, completado) {
    var user = USERS_DB[currentUser];
    if (!user) {
        mostrarToast('Usuario no autenticado');
        return;
    }
    
    if (user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador') {
        mostrarToast('Los administradores no pueden modificar tareas desde el calendario');
        return;
    }
    
    var tarea = TAREAS.find(function(t) { return t.id === taskId; });
    if (!tarea) {
        mostrarToast('Tarea no encontrada');
        return;
    }
    
    if (tarea.vendedor !== currentUser) {
        mostrarToast('No tienes permiso para modificar esta tarea');
        return;
    }
    
    tarea.completado = completado;
    guardarTareasEnStorage();
    
    var estado = completado ? 'completada ✅' : 'pendiente ⏳';
    mostrarToast('Tarea marcada como ' + estado);
    
    var today = new Date();
    renderCalendar(today.getFullYear(), today.getMonth(), calendarViewMode);
    
    updateNotificationBell();
    renderAlertas();
    
    if (document.getElementById('view-panel').classList.contains('active')) {
        pintarDashboard();
    }
}

function renderCalendar(year, month, mode) {
    var grid = document.getElementById('calendarGrid');
    if (!grid) return;
    var monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    document.getElementById('calendarMonthYear').textContent = monthNames[month] + ' ' + year;

    var firstDay = new Date(year, month, 1).getDay();
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var today = new Date().toISOString().slice(0,10);

    grid.innerHTML = '';
    var weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    weekDays.forEach(function(wd) {
        var div = document.createElement('div');
        div.className = 'cal-header';
        div.textContent = wd;
        grid.appendChild(div);
    });

    var offset = (firstDay === 0) ? 6 : firstDay - 1;

    for (var i = 0; i < offset; i++) {
        var empty = document.createElement('div');
        empty.className = 'calendar-day-pro other-month';
        grid.appendChild(empty);
    }

    var user = USERS_DB[currentUser];
    var esCEOODirector = user && (user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador');

    for (var d = 1; d <= daysInMonth; d++) {
        var dateObj = new Date(year, month, d);
        var dateStr = dateObj.toISOString().slice(0,10);
        var isWeekend = (dateObj.getDay() === 0 || dateObj.getDay() === 6);
        var isToday = (dateStr === today);

        var cell = document.createElement('div');
        cell.className = 'calendar-day-pro';
        if (isWeekend) cell.classList.add('weekend');
        if (isToday) cell.classList.add('today');
        cell.dataset.date = dateStr;

        var number = document.createElement('div');
        number.className = 'day-number';
        number.textContent = d;
        cell.appendChild(number);

        var events = getEventsForDate(dateStr);
        if (events.length > 0) {
            var eventContainer = document.createElement('div');
            eventContainer.className = 'day-events';
            var sortedEvents = events.sort((a,b) => {
                if (a.esTarea && !a.completado && a.urgente) return -1;
                if (a.esTarea && !a.completado) return -1;
                if (a.esTarea && a.completado) return 1;
                return 0;
            });
            sortedEvents.slice(0, 4).forEach(function(ev) {
                var mini = document.createElement('div');
                mini.className = 'day-event-mini' + (ev.urgente && !ev.completado ? ' urgent' : '');
                if (ev.completado) {
                    mini.style.opacity = '0.5';
                    mini.style.textDecoration = 'line-through';
                }
                mini.style.borderLeftColor = ev.color || '#8A8A8A';
                var name = ev.nombre.length > 15 ? ev.nombre.substring(0,12)+'...' : ev.nombre;
                
                var checkboxHtml = '';
                if (ev.esTarea && !esCEOODirector) {
                    var checked = ev.completado ? 'checked' : '';
                    checkboxHtml = `<input type="checkbox" class="cal-task-checkbox" 
                        data-task-id="${ev.id}" 
                        ${checked}
                        style="margin-right:4px; width:14px; height:14px; cursor:pointer; accent-color:var(--accent);"
                        title="${ev.completado ? 'Marcar como pendiente' : 'Marcar como completada'}">
                        `;
                }
                
                var icono = '';
                if (ev.tipo === 'tarea') {
                    icono = ev.completado ? '✅' : '📋';
                } else {
                    icono = '📌';
                }
                
                var horaInfo = ev.horaLimite ? ' ⌛' + ev.horaLimite : '';
                
                mini.innerHTML = checkboxHtml + 
                    `<span class="ev-name">${icono} ${name}</span> 
                    <span class="ev-type">${ev.descripcion || ''}${horaInfo}</span>
                    ${ev.clienteNombre ? `<span style="font-size:8px; color:var(--text-muted);">${ev.clienteNombre}</span>` : ''}`;
                mini.title = ev.nombre + ' (' + (ev.descripcion || '') + ')' + (ev.completado ? ' ✅ Completada' : '') + (ev.horaLimite ? ' ⏰ Límite: ' + ev.horaLimite : '');
                
                var checkbox = mini.querySelector('.cal-task-checkbox');
                if (checkbox) {
                    checkbox.addEventListener('change', function(e) {
                        e.stopPropagation();
                        var taskId = this.dataset.taskId;
                        var completado = this.checked;
                        toggleTareaCompletada(taskId, completado);
                    });
                }
                
                mini.addEventListener('click', function(e) {
                    if (e.target.tagName === 'INPUT') return;
                    var fecha = this.closest('.calendar-day-pro').dataset.date;
                    var evs = getEventsForDate(fecha);
                    var msg = '📅 Eventos para ' + fecha + ':\n';
                    evs.forEach(function(evt) {
                        var estado = evt.completado ? '✅ Completada' : '⏳ Pendiente';
                        var hora = evt.horaLimite ? ' ⌛' + evt.horaLimite : '';
                        msg += '• ' + evt.nombre + (evt.descripcion ? ' ('+evt.descripcion+')' : '') + hora +
                               (evt.urgente && !evt.completado ? ' ⚠️' : '') +
                               (evt.esTarea ? ' - ' + estado : '') + '\n';
                    });
                    alert(msg);
                });
                eventContainer.appendChild(mini);
            });
            if (events.length > 4) {
                var more = document.createElement('div');
                more.className = 'day-event-mini';
                more.style.background = 'var(--bg-toolbar)';
                more.textContent = '+' + (events.length - 4) + ' más';
                more.addEventListener('click', function(e) {
                    e.stopPropagation();
                    var fecha = this.closest('.calendar-day-pro').dataset.date;
                    var evs = getEventsForDate(fecha);
                    var msg = '📅 Eventos para ' + fecha + ':\n';
                    evs.forEach(function(evt) {
                        var estado = evt.completado ? '✅ Completada' : '⏳ Pendiente';
                        var hora = evt.horaLimite ? ' ⌛' + evt.horaLimite : '';
                        msg += '• ' + evt.nombre + (evt.descripcion ? ' ('+evt.descripcion+')' : '') + hora +
                               (evt.urgente && !evt.completado ? ' ⚠️' : '') +
                               (evt.esTarea ? ' - ' + estado : '') + '\n';
                    });
                    alert(msg);
                });
                eventContainer.appendChild(more);
            }
            cell.appendChild(eventContainer);
        }

        grid.appendChild(cell);
    }
}

function initCalendar() {
    calendarCurrentDate = new Date();
    renderCalendar(calendarCurrentDate.getFullYear(), calendarCurrentDate.getMonth(), calendarViewMode);
    
    if (!calendarInitialized) {
        document.getElementById('calendarPrev').addEventListener('click', function() {
            calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() - 1);
            renderCalendar(calendarCurrentDate.getFullYear(), calendarCurrentDate.getMonth(), calendarViewMode);
        });
        document.getElementById('calendarNext').addEventListener('click', function() {
            calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() + 1);
            renderCalendar(calendarCurrentDate.getFullYear(), calendarCurrentDate.getMonth(), calendarViewMode);
        });
        document.getElementById('calendarViewMonth').addEventListener('click', function() {
            calendarViewMode = 'month';
            renderCalendar(calendarCurrentDate.getFullYear(), calendarCurrentDate.getMonth(), 'month');
        });
        document.getElementById('calendarViewWeek').addEventListener('click', function() {
            calendarViewMode = 'week';
            renderCalendar(calendarCurrentDate.getFullYear(), calendarCurrentDate.getMonth(), 'week');
            mostrarToast('Vista semana activa (se resalta la semana actual)');
        });
        calendarInitialized = true;
    }
}

// ============================================================
// FOCUS SEMANAL
// ============================================================

function renderWeeklyFocus() {
    var container = document.getElementById('weeklyFocus');
    var list = document.getElementById('focusList');
    var count = document.getElementById('focusCount');
    if (!container || !list) return;

    var hoy = new Date();
    var finSemana = new Date(hoy);
    finSemana.setDate(finSemana.getDate() + 7);
    var hoyStr = hoy.toISOString().slice(0,10);
    var finStr = finSemana.toISOString().slice(0,10);

    var clientes = clientesVisibles();
    var enFoco = [];
    clientes.forEach(function(c) {
        var fechaCierre = new Date(c.ultimaActualizacion);
        fechaCierre.setDate(fechaCierre.getDate() + 30);
        var cierreStr = fechaCierre.toISOString().slice(0,10);
        if (cierreStr >= hoyStr && cierreStr <= finStr) {
            enFoco.push({
                cliente: c,
                fecha: cierreStr,
                monto: c.volumenCompras || 0,
                estatus: c.estatus
            });
        }
    });

    if (enFoco.length === 0) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'block';
    count.textContent = enFoco.length + ' negocios por cerrar';
    list.innerHTML = '';
    enFoco.sort((a,b) => a.fecha.localeCompare(b.fecha));
    enFoco.forEach(function(item) {
        var card = document.createElement('div');
        card.className = 'focus-card';
        var color = PIPELINE_STAGES.find(s => s.id === STAGE_MAP[item.estatus])?.color || '#3A8A6A';
        card.style.borderLeftColor = color;
        card.innerHTML = '<div><span class="f-name">' + item.cliente.nombre + '</span> <span class="f-date">' + item.fecha + '</span></div><span class="f-amount">$' + item.monto.toLocaleString() + '</span>';
        list.appendChild(card);
    });
}

// ============================================================
// NOTIFICACIONES
// ============================================================

function updateNotificationBell() {
    var badge = document.getElementById('notificationBadge');
    var list = document.getElementById('notificationList');
    if (!badge || !list) return;

    var vencidas = getTareasPendientesVencidas(currentUser);
    var hoy = new Date().toISOString().slice(0,10);
    var hoyTareas = TAREAS.filter(t => t.vendedor === currentUser && !t.completado && t.fecha === hoy);
    var todas = vencidas.concat(hoyTareas);
    var seen = {};
    var unicas = [];
    todas.forEach(function(t) {
        if (!seen[t.id]) {
            seen[t.id] = true;
            unicas.push(t);
        }
    });

    var count = unicas.length;
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';

    list.innerHTML = '';
    if (count === 0) {
        list.innerHTML = '<div class="notification-empty">No hay notificaciones pendientes</div>';
        return;
    }

    var sorted = unicas.sort((a,b) => {
        if (a.fecha < hoy && b.fecha >= hoy) return -1;
        if (a.fecha >= hoy && b.fecha < hoy) return 1;
        return a.fecha.localeCompare(b.fecha);
    });

    sorted.forEach(function(t) {
        var item = document.createElement('div');
        item.className = 'notification-item';
        if (t.fecha < hoy) item.classList.add('urgent');
        else if (t.fecha === hoy) item.classList.add('today');

        var icon = '📌';
        if (t.tipo === 'llamada') icon = '📞';
        else if (t.tipo === 'correo') icon = '✉️';
        else if (t.tipo === 'reunion') icon = '🤝';

        var cliente = CLIENTES.find(c => c.id === t.clienteId);
        var nombreCliente = cliente ? cliente.nombre : 'Sin cliente';
        var horaInfo = t.horaLimite ? ' ⏰' + t.horaLimite : '';

        item.innerHTML = '<span class="n-icon">' + icon + '</span>' +
            '<div class="n-text"><strong>' + t.descripcion + '</strong>' +
            '<small>' + nombreCliente + ' · ' + t.fecha + horaInfo + (t.fecha < hoy ? ' ⚠️ Vencida' : '') + '</small></div>';
        list.appendChild(item);
    });
}

function initNotifications() {
    var bell = document.getElementById('notificationBell');
    var dropdown = document.getElementById('notificationDropdown');
    if (!bell || !dropdown) return;

    bell.addEventListener('click', function(e) {
        e.stopPropagation();
        dropdown.classList.toggle('open');
        updateNotificationBell();
    });

    document.addEventListener('click', function(e) {
        if (!dropdown.contains(e.target) && e.target !== bell) {
            dropdown.classList.remove('open');
        }
    });

    document.getElementById('clearNotifications').addEventListener('click', function() {
        var pendientes = TAREAS.filter(t => t.vendedor === currentUser && !t.completado);
        pendientes.forEach(function(t) {
            t.completado = true;
        });
        guardarTareasEnStorage();
        updateNotificationBell();
        mostrarToast('Todas las notificaciones marcadas como leídas');
        dropdown.classList.remove('open');
    });

    updateNotificationBell();
}

// ============================================================
// TAREAS PENDIENTES Y RECORDATORIOS
// ============================================================

function renderAlertas() {
    var container = document.getElementById('alertasContainer');
    var list = document.getElementById('alertasList');
    var count = document.getElementById('alertasCount');
    if (!container || !list) return;

    var user = USERS_DB[currentUser];
    if (!user) return;

    var vencidas = getTareasPendientesVencidas(currentUser);
    var hoy = new Date().toISOString().slice(0,10);
    var hoyTareas = TAREAS.filter(t => t.vendedor === currentUser && !t.completado && t.fecha === hoy);

    var todas = vencidas.concat(hoyTareas);
    var seen = {};
    var unicas = [];
    todas.forEach(function(t) {
        if (!seen[t.id]) {
            seen[t.id] = true;
            unicas.push(t);
        }
    });

    if (unicas.length === 0) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'block';
    if (count) count.textContent = unicas.length;
    list.innerHTML = '';
    unicas.forEach(function(t) {
        var item = document.createElement('div');
        item.className = 'alerta-item';
        var cliente = CLIENTES.find(c => c.id === t.clienteId);
        var nombreCliente = cliente ? cliente.nombre : 'General';
        var icon = document.createElement('span');
        icon.className = 'alerta-icon';
        icon.textContent = t.fecha < hoy ? '⚠️' : '⏰';
        var text = document.createElement('span');
        text.className = 'alerta-text';
        var horaInfo = t.horaLimite ? ' ⏰' + t.horaLimite : '';
        text.textContent = t.descripcion + ' (' + nombreCliente + ')' + horaInfo;
        var date = document.createElement('span');
        date.className = 'alerta-date';
        date.textContent = t.fecha;
        var action = document.createElement('button');
        action.className = 'alerta-action';
        action.textContent = 'Completar';
        action.addEventListener('click', function() {
            completarTarea(t.id);
            renderAlertas();
            updateNotificationBell();
            refrescarTodo();
            mostrarToast('Tarea completada');
        });
        item.appendChild(icon);
        item.appendChild(text);
        item.appendChild(date);
        item.appendChild(action);
        list.appendChild(item);
    });
}

// ============================================================
// MÉTRICAS DE ACTIVIDAD (solo CEO/Director)
// ============================================================

function renderMetricasActividad() {
    var container = document.getElementById('metricasActividad');
    var grid = document.getElementById('actividadHoy');
    if (!container || !grid) return;

    var user = USERS_DB[currentUser];
    if (!user || !(user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador')) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'block';
    var actividad = getActividadHoyPorVendedor();
    grid.innerHTML = '';
    for (var v in actividad) {
        var data = actividad[v];
        var div = document.createElement('div');
        div.className = 'metrica-vendedor';
        div.innerHTML = '<span class="nombre">' + data.nombre + '</span>' +
                        '<span class="completadas">' + data.completadas + '</span>' +
                        '<span class="label">completadas hoy</span>';
        grid.appendChild(div);
    }
    if (Object.keys(actividad).length === 0) {
        grid.innerHTML = '<div style="font-size:12px;color:var(--text-muted);">Sin actividad registrada hoy.</div>';
    }
}

// ============================================================
// FUNCIÓN PARA AGREGAR TAREA RÁPIDA (VERSIÓN MEJORADA CON FECHA Y HORA)
// ============================================================

function agregarTareaRapida(clienteId, tipo, descripcion) {
    if (!clienteId || !tipo || !descripcion) return;
    var cliente = CLIENTES.find(c => c.id === clienteId);
    if (!cliente) return;
    var vendedor = cliente.vendedor || currentUser || 'Sistema';
    
    var fecha = prompt('Fecha de asignación (YYYY-MM-DD):', new Date().toISOString().slice(0,10));
    if (!fecha) return;
    
    var hora = prompt('Hora límite de ejecución (HH:MM, ej: 17:00):', '17:00');
    if (!hora) return;
    
    crearTarea({
        clienteId: clienteId,
        tipo: tipo,
        descripcion: descripcion + ' (Límite: ' + hora + 'h)',
        fecha: fecha,
        horaLimite: hora,
        vendedor: vendedor,
        montoEstimado: cliente.volumenCompras || 0,
        etapa: STAGE_MAP[cliente.estatus] || 'otros'
    });
    mostrarToast('Tarea agregada: ' + descripcion + ' (Fecha: ' + fecha + ' - Límite: ' + hora + 'h)');
    refrescarTodo();
    updateNotificationBell();
}

// ============================================================
// INICIALIZACIÓN AUTOMÁTICA DE NUEVAS SECCIONES EN DASHBOARD
// ============================================================

function initDashboardAutomation() {
    initCalendar();
    renderWeeklyFocus();
    renderAlertas();
    renderMetricasActividad();
    initNotifications();
}

var originalPintarDashboard = pintarDashboard;
pintarDashboard = function() {
    originalPintarDashboard();
    initDashboardAutomation();
    var user = USERS_DB[currentUser];
    if (user && (user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador')) {
        renderMetricasActividad();
    }
};

var originalRefrescarTodo = refrescarTodo;
refrescarTodo = function() {
    originalRefrescarTodo();
    if (document.getElementById('view-panel').classList.contains('active')) {
        initDashboardAutomation();
    }
    renderAlertas();
    updateNotificationBell();
};

// ============================================================
// MÓDULO DE INVENTARIO - CON EDICIÓN DIRECTA DE STOCK Y CÓDIGOS DE BARRAS
// ============================================================

function formatearMoneda(n) {
    n = Number(n) || 0;
    return '$' + n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buscarProducto(productoId) {
    return PRODUCTOS.find(function(p) { return p.id === productoId; });
}

function buscarVariante(productoId, varianteId) {
    var p = buscarProducto(productoId);
    if (!p) return null;
    return p.variantes.find(function(v) { return v.id === varianteId; }) || null;
}

function obtenerFilasInventario() {
    var filas = [];
    PRODUCTOS.forEach(function(producto) {
        producto.variantes.forEach(function(variante) {
            filas.push({ producto: producto, variante: variante });
        });
    });
    return filas;
}

function obtenerColoresUnicos() {
    var colores = new Set();
    PRODUCTOS.forEach(function(p) {
        p.variantes.forEach(function(v) {
            if (v.color && v.color.trim() !== '') {
                colores.add(v.color.trim());
            }
        });
    });
    return Array.from(colores).sort();
}

function actualizarFiltroColoresInventario() {
    var select = document.getElementById('inventarioColorFilter');
    if (!select) return;
    var colores = obtenerColoresUnicos();
    var valorActual = ESTADO.invColorFiltro || 'todos';
    select.innerHTML = '<option value="todos">Todos los colores</option>';
    colores.forEach(function(color) {
        var opt = document.createElement('option');
        opt.value = color;
        opt.textContent = color;
        select.appendChild(opt);
    });
    select.value = valorActual;
}

function filasFiltradasInventario() {
    var filas = obtenerFilasInventario();
    var q = (ESTADO.invBusqueda || '').toLowerCase().trim();
    var filtro = ESTADO.invFiltro || 'todo';
    var colorFiltro = ESTADO.invColorFiltro || 'todos';

    if (q) {
        filas = filas.filter(function(f) {
            var texto = (f.producto.nombre + ' ' + f.variante.color + ' ' + f.variante.ancho + ' ' + f.variante.metraje + ' ' + f.variante.sku).toLowerCase();
            return texto.indexOf(q) !== -1;
        });
    }

    if (filtro === 'bajo') {
        filas = filas.filter(function(f) { return f.variante.inventario.disponible > 0 && f.variante.inventario.disponible <= 10; });
    } else if (filtro === 'sinstock') {
        filas = filas.filter(function(f) { return f.variante.inventario.disponible <= 0; });
    } else if (filtro === 'comprometido') {
        filas = filas.filter(function(f) { return f.variante.inventario.comprometido > 0; });
    }

    if (colorFiltro !== 'todos' && colorFiltro !== '') {
        filas = filas.filter(function(f) {
            return f.variante.color && f.variante.color.toLowerCase() === colorFiltro.toLowerCase();
        });
    }

    return filas;
}

function pintarInventario() {
    if (!hasPermission(currentUser, 'verInventario')) return;

    var tbody = document.getElementById('inventarioTableBody');
    if (!tbody) return;

    actualizarFiltroColoresInventario();

    var filas = filasFiltradasInventario();

    if (filas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-muted);">No se encontraron productos en el inventario</td></tr>';
    } else {
        tbody.innerHTML = filas.map(renderFilaInventario).join('');
    }

    var subtitle = document.getElementById('inventarioSubtitle');
    if (subtitle) {
        var totalVariantes = obtenerFilasInventario().length;
        subtitle.textContent = filas.length + ' de ' + totalVariantes + ' variantes';
    }

    var badge = document.getElementById('sidebarBadgeInventario');
    if (badge) {
        var bajoStock = obtenerFilasInventario().filter(function(f) { return f.variante.inventario.disponible <= 10; }).length;
        badge.textContent = bajoStock;
        badge.style.display = bajoStock > 0 ? 'inline-flex' : 'none';
    }

    tbody.querySelectorAll('.inv-stock-cell').forEach(function(cell) {
        if (cell._listenerAdded) return;
        cell._listenerAdded = true;
        
        cell.addEventListener('dblclick', function(e) {
            e.stopPropagation();
            var productoId = this.closest('tr').getAttribute('data-producto');
            var varianteId = this.closest('tr').getAttribute('data-variante');
            var valorActual = parseInt(this.textContent, 10) || 0;
            
            var input = document.createElement('input');
            input.type = 'number';
            input.min = '0';
            input.value = valorActual;
            input.style.cssText = 'width:60px; padding:2px 4px; border:1px solid var(--accent); border-radius:var(--radius); font-size:12px;';
            this.innerHTML = '';
            this.appendChild(input);
            input.focus();
            input.select();
            
            var guardarCambio = function() {
                var nuevoValor = parseInt(input.value, 10);
                if (isNaN(nuevoValor) || nuevoValor < 0) {
                    cell.textContent = valorActual;
                    mostrarToast('Cantidad inválida');
                    return;
                }
                if (nuevoValor !== valorActual) {
                    var variante = buscarVariante(productoId, varianteId);
                    if (variante) {
                        var diff = nuevoValor - valorActual;
                        variante.inventario.disponible = nuevoValor;
                        variante.historial.unshift({
                            fecha: new Date().toISOString(),
                            tipo: diff > 0 ? 'Ajuste manual (+)' : 'Ajuste manual (-)',
                            cantidad: diff,
                            usuario: currentUser,
                            nota: 'Editado directamente desde inventario'
                        });
                        guardarProductosEnStorage();
                        mostrarToast('Stock actualizado: ' + nuevoValor + ' (' + (diff > 0 ? '+' : '') + diff + ')');
                        pintarInventario();
                    }
                } else {
                    cell.textContent = valorActual;
                }
            };
            
            input.addEventListener('blur', guardarCambio);
            input.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    guardarCambio();
                }
                if (e.key === 'Escape') {
                    cell.textContent = valorActual;
                }
            });
        });
    });

    tbody.querySelectorAll('tr[data-producto]').forEach(function(row) {
        if (row._listenerAdded) return;
        row._listenerAdded = true;
        row.addEventListener('click', function(e) {
            if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT' || e.target.closest('button') || e.target.closest('.inv-stock-cell')) return;
            var productoId = this.getAttribute('data-producto');
            var varianteId = this.getAttribute('data-variante');
            if (productoId) {
                abrirDetalleInventario(productoId, varianteId);
            }
        });
    });
}

function renderFilaInventario(fila) {
    var p = fila.producto;
    var v = fila.variante;
    var inv = v.inventario;
    var iniciales = p.nombre.split(' ').map(function(w) { return w.charAt(0); }).join('').substring(0, 2).toUpperCase();
    var claseStock = '';
    if (inv.disponible <= 0) claseStock = 'stock-zero';
    else if (inv.disponible <= 10) claseStock = 'stock-low';

    var subtitulo = [v.color, 'Ancho: ' + v.ancho, 'Metraje: ' + v.metraje, v.composicion].filter(Boolean).join(' / ');

    var imagenHtml = '';
    if (p.imagen && p.imagen !== '') {
        imagenHtml = '<img src="' + p.imagen + '" style="width:40px; height:40px; object-fit:cover; border-radius:var(--radius); border:1px solid var(--border-light);">';
    }

    var barcodeId = 'barcode-' + v.id.replace(/[^a-zA-Z0-9]/g, '');
    
    return '' +
        '<tr data-producto="' + p.id + '" data-variante="' + v.id + '">' +
            '<td><input type="checkbox" class="inv-row-check"></td>' +
            '<td>' +
                '<div class="inv-product-cell">' +
                    '<div class="inv-thumb">' + (p.imagen && p.imagen !== '' ? '<img src="' + p.imagen + '" style="width:100%;height:100%;object-fit:cover;border-radius:var(--radius);">' : iniciales) + '</div>' +
                    '<div class="inv-product-info">' +
                        '<span class="inv-product-name">' + escapeHtml(p.nombre) + '</span>' +
                        (subtitulo ? '<span class="variant-pill">' + escapeHtml(subtitulo) + '</span>' : '') +
                    '</div>' +
                '</div>' +
            '</td>' +
            '<td class="inv-sku">' + escapeHtml(v.sku) + '</td>' +
            '<td class="inv-num"><a href="javascript:void(0)" class="inv-link" onclick="abrirHistorial(\'' + p.id + '\',\'' + v.id + '\')">' + inv.comprometido + '</a></td>' +
            '<td class="inv-num inv-stock-cell inv-disponible ' + claseStock + '" title="Doble clic para editar">' + inv.disponible + '</td>' +
            '<td class="inv-actions">' +
                '<button class="btn-icon" title="Ajustar stock" onclick="abrirAjusteStock(\'' + p.id + '\',\'' + v.id + '\')">±</button>' +
                '<button class="btn-icon" title="Ver código de barras" onclick="mostrarBarcode(\'' + p.id + '\',\'' + v.id + '\')">📱</button>' +
                '<button class="btn-icon" title="Editar producto" onclick="abrirModalProducto(\'' + p.id + '\')">✎</button>' +
                '<button class="btn-icon danger" title="Eliminar producto" onclick="confirmarEliminarProducto(\'' + p.id + '\')">✕</button>' +
            '</td>' +
        '</tr>' +
        '<tr id="barcode-row-' + v.id.replace(/[^a-zA-Z0-9]/g, '') + '" style="display:none;">' +
            '<td colspan="6" style="padding:8px 12px; background:var(--bg-toolbar);">' +
                '<div style="display:flex; align-items:center; gap:16px; justify-content:center;">' +
                    '<canvas id="' + barcodeId + '" style="height:60px; max-width:300px;"></canvas>' +
                    '<div style="font-size:11px; color:var(--text-muted);">' +
                        '<span><strong>SKU:</strong> ' + escapeHtml(v.sku) + '</span><br>' +
                        '<span><strong>Producto:</strong> ' + escapeHtml(p.nombre) + '</span>' +
                        (v.color ? '<br><span><strong>Color:</strong> ' + escapeHtml(v.color) + '</span>' : '') +
                    '</div>' +
                '</div>' +
            '</td>' +
        '</tr>';
}

function generarBarcode(canvasId, texto) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    
    var ctx = canvas.getContext('2d');
    var width = canvas.parentElement?.offsetWidth || 300;
    var height = 60;
    canvas.width = Math.min(width, 400);
    canvas.height = height;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    var barWidth = 1.8;
    var barHeight = height - 20;
    var margin = 20;
    var x = margin;
    
    var code = texto || '0000000000';
    var bars = [];
    
    for (var i = 0; i < code.length; i++) {
        var charCode = code.charCodeAt(i);
        var pattern = [];
        for (var j = 0; j < 8; j++) {
            pattern.push((charCode >> j) & 1);
        }
        bars = bars.concat(pattern);
    }
    
    var startPattern = [1, 0, 1, 0, 1, 0, 1, 0];
    var endPattern = [1, 0, 1, 0, 1, 0, 1, 0];
    bars = startPattern.concat(bars, endPattern);
    
    for (var i = 0; i < bars.length; i++) {
        if (i > 0 && i % 2 === 0) {
            x += barWidth * 0.5;
        }
        if (bars[i] === 1) {
            ctx.fillStyle = '#000';
            ctx.fillRect(x, 0, barWidth, barHeight);
        } else {
            ctx.fillStyle = '#fff';
            ctx.fillRect(x, 0, barWidth, barHeight);
        }
        x += barWidth;
    }
    
    ctx.fillStyle = '#000';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(code, canvas.width / 2, height - 3);
}

function mostrarBarcode(productoId, varianteId) {
    var p = buscarProducto(productoId);
    var v = buscarVariante(productoId, varianteId);
    if (!p || !v) return;
    
    var rowId = 'barcode-row-' + v.id.replace(/[^a-zA-Z0-9]/g, '');
    var row = document.getElementById(rowId);
    if (!row) {
        mostrarToast('Error al mostrar código de barras');
        return;
    }
    
    var canvasId = 'barcode-' + v.id.replace(/[^a-zA-Z0-9]/g, '');
    var canvas = document.getElementById(canvasId);
    
    if (row.style.display === 'none') {
        row.style.display = 'table-row';
        setTimeout(function() {
            generarBarcode(canvasId, v.sku || '0000000000');
        }, 50);
    } else {
        row.style.display = 'none';
    }
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>"']/g, function(ch) {
        var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        return map[ch];
    });
}

var productoEditandoId = null;
var imagenTemporal = null;

function abrirModalProducto(productoId) {
    if (!hasPermission(currentUser, 'verInventario')) {
        mostrarToast('No tienes permiso para gestionar el inventario');
        return;
    }

    productoEditandoId = productoId || null;
    var producto = productoId ? buscarProducto(productoId) : null;

    document.getElementById('productModalTitle').textContent = producto ? 'Editar producto' : 'Nuevo producto';
    document.getElementById('productNombre').value = producto ? producto.nombre : '';
    document.getElementById('productCategoria').value = producto ? (producto.categoria || '') : '';

    if (producto && producto.imagen && producto.imagen !== '') {
        document.getElementById('productImagenPreview').style.display = 'block';
        document.getElementById('productImagenPreviewImg').src = producto.imagen;
        imagenTemporal = producto.imagen;
    } else {
        document.getElementById('productImagenPreview').style.display = 'none';
        document.getElementById('productImagenPreviewImg').src = '';
        imagenTemporal = null;
    }
    document.getElementById('productImagenInput').value = '';

    var lista = document.getElementById('varianteRows');
    lista.innerHTML = '';

    if (producto && producto.variantes.length) {
        producto.variantes.forEach(function(v) { agregarFilaVariante(v); });
    } else {
        agregarFilaVariante(null);
    }

    document.getElementById('productModal').classList.add('open');
}

function cerrarModalProducto() {
    document.getElementById('productModal').classList.remove('open');
    productoEditandoId = null;
    imagenTemporal = null;
    document.getElementById('productImagenPreview').style.display = 'none';
    document.getElementById('productImagenInput').value = '';
}

function agregarFilaVariante(variante) {
    var lista = document.getElementById('varianteRows');
    var row = document.createElement('div');
    row.className = 'variant-form-row';
    row.dataset.varianteId = variante ? variante.id : '';

    var inv = variante ? variante.inventario : { disponible: 0, indisponible: 0, comprometido: 0, entrante: 0 };

    var sku = variante ? variante.sku : generarSKU();

    row.innerHTML = '' +
        '<div class="field"><label>Color</label><input type="text" class="v-color" placeholder="Blanco" value="' + (variante ? escapeHtml(variante.color) : '') + '"></div>' +
        '<div class="field"><label>Ancho (cm)</label><input type="text" class="v-ancho" placeholder="150" value="' + (variante ? escapeHtml(variante.ancho) : '') + '"></div>' +
        '<div class="field"><label>Metraje (m)</label><input type="text" class="v-metraje" placeholder="10" value="' + (variante ? escapeHtml(variante.metraje) : '') + '"></div>' +
        '<div class="field"><label>Composición</label><input type="text" class="v-composicion" placeholder="100% Algodón" value="' + (variante ? escapeHtml(variante.composicion) : '') + '"></div>' +
        '<div class="field"><label>Precio</label><input type="number" class="v-precio" min="0" step="0.01" placeholder="0.00" value="' + (variante ? variante.precio : '') + '"></div>' +
        '<div class="field"><label>Disponible</label><input type="number" class="v-disponible" min="0" step="1" placeholder="0" value="' + inv.disponible + '"></div>' +
        '<div class="field"><label>SKU</label><div class="sku-field"><input type="text" class="v-sku" value="' + escapeHtml(sku) + '"><button type="button" class="btn-icon" title="Regenerar SKU" onclick="this.previousElementSibling.value = generarSKU()">⟳</button></div></div>' +
        '<button type="button" class="btn-icon danger v-remove" title="Eliminar variante" onclick="this.closest(\'.variant-form-row\').remove()">✕</button>';

    lista.appendChild(row);
}

function guardarProducto() {
    var nombre = document.getElementById('productNombre').value.trim();
    var categoria = document.getElementById('productCategoria').value.trim();

    if (!nombre) {
        mostrarToast('El nombre del producto es obligatorio');
        return;
    }

    var filas = document.querySelectorAll('#varianteRows .variant-form-row');
    if (filas.length === 0) {
        mostrarToast('Agrega al menos una variante');
        return;
    }

    var variantes = [];
    for (var i = 0; i < filas.length; i++) {
        var row = filas[i];
        var color = row.querySelector('.v-color').value.trim();
        var ancho = row.querySelector('.v-ancho').value.trim();
        var metraje = row.querySelector('.v-metraje').value.trim();
        var composicion = row.querySelector('.v-composicion').value.trim();
        var precio = parseFloat(row.querySelector('.v-precio').value) || 0;
        var disponible = parseInt(row.querySelector('.v-disponible').value, 10) || 0;
        var sku = row.querySelector('.v-sku').value.trim() || generarSKU();
        var varianteId = row.dataset.varianteId;

        var existente = null;
        if (productoEditandoId && varianteId) {
            existente = buscarVariante(productoEditandoId, varianteId);
        }

        if (existente) {
            var diff = disponible - existente.inventario.disponible;
            existente.color = color;
            existente.ancho = ancho;
            existente.metraje = metraje;
            existente.composicion = composicion;
            existente.precio = precio;
            existente.sku = sku;
            existente.inventario.disponible = disponible;
            if (diff !== 0) {
                existente.historial.unshift({
                    fecha: new Date().toISOString(),
                    tipo: diff > 0 ? 'Ajuste manual (+)' : 'Ajuste manual (-)',
                    cantidad: diff,
                    usuario: currentUser,
                    nota: 'Editado desde ficha del producto'
                });
            }
            variantes.push(existente);
        } else {
            var nueva = nuevaVarianteVacia({ color: color, ancho: ancho, metraje: metraje, composicion: composicion, precio: precio, disponible: disponible, sku: sku });
            nueva.historial.unshift({
                fecha: new Date().toISOString(),
                tipo: 'Ajuste inicial',
                cantidad: disponible,
                usuario: currentUser,
                nota: 'Variante creada'
            });
            variantes.push(nueva);
        }
    }

    var imagenBase64 = imagenTemporal || '';
    var inputFile = document.getElementById('productImagenInput');
    if (inputFile && inputFile.files && inputFile.files.length > 0) {
        var file = inputFile.files[0];
        if (file.size > 2 * 1024 * 1024) {
            mostrarToast('La imagen excede 2MB');
            return;
        }
        var reader = new FileReader();
        reader.onload = function(e) {
            imagenBase64 = e.target.result;
            guardarProductoFinal(nombre, categoria, variantes, imagenBase64);
        };
        reader.readAsDataURL(file);
        return;
    }

    guardarProductoFinal(nombre, categoria, variantes, imagenBase64);
}

function guardarProductoFinal(nombre, categoria, variantes, imagenBase64) {
    if (productoEditandoId) {
        var producto = buscarProducto(productoEditandoId);
        producto.nombre = nombre;
        producto.categoria = categoria;
        producto.variantes = variantes;
        producto.imagen = imagenBase64;
        mostrarToast('Producto actualizado correctamente');
    } else {
        PRODUCTOS.push({
            id: generarIdProducto(),
            nombre: nombre,
            categoria: categoria,
            estado: 'Activo',
            imagen: imagenBase64,
            variantes: variantes
        });
        mostrarToast('Producto agregado al inventario');
    }

    guardarProductosEnStorage();
    pintarInventario();
    cerrarModalProducto();
}

function confirmarEliminarProducto(productoId) {
    var producto = buscarProducto(productoId);
    if (!producto) return;
    if (!confirm('¿Eliminar "' + producto.nombre + '" y todas sus variantes del inventario?')) return;

    PRODUCTOS = PRODUCTOS.filter(function(p) { return p.id !== productoId; });
    window.PRODUCTOS = PRODUCTOS;
    guardarProductosEnStorage();
    pintarInventario();
    mostrarToast('Producto eliminado');
}

var ajusteActual = { productoId: null, varianteId: null };

function abrirAjusteStock(productoId, varianteId) {
    var v = buscarVariante(productoId, varianteId);
    var p = buscarProducto(productoId);
    if (!v || !p) return;

    ajusteActual = { productoId: productoId, varianteId: varianteId };

    document.getElementById('ajusteProductoNombre').textContent = p.nombre + (v.color || v.ancho ? ' · ' + [v.color, 'Ancho: ' + v.ancho, 'Metraje: ' + v.metraje].filter(Boolean).join(' / ') : '');
    document.getElementById('ajusteDisponibleActual').textContent = v.inventario.disponible;
    document.getElementById('ajusteTipo').value = 'entrada';
    document.getElementById('ajusteCantidad').value = '';
    document.getElementById('ajusteNota').value = '';
    
    var barcodeContainer = document.getElementById('ajusteBarcodeContainer');
    if (barcodeContainer) {
        var canvasId = 'ajuste-barcode-' + v.id.replace(/[^a-zA-Z0-9]/g, '');
        barcodeContainer.innerHTML = '<canvas id="' + canvasId + '" style="height:50px; max-width:300px;"></canvas>' +
            '<div style="font-size:10px; color:var(--text-muted); margin-top:2px;">SKU: ' + escapeHtml(v.sku || '') + '</div>';
        setTimeout(function() {
            generarBarcode(canvasId, v.sku || '0000000000');
        }, 50);
    }

    document.getElementById('stockAdjustModal').classList.add('open');
}

function cerrarAjusteStock() {
    document.getElementById('stockAdjustModal').classList.remove('open');
    ajusteActual = { productoId: null, varianteId: null };
}

function guardarAjusteStock() {
    var v = buscarVariante(ajusteActual.productoId, ajusteActual.varianteId);
    if (!v) return;

    var tipo = document.getElementById('ajusteTipo').value;
    var cantidad = parseInt(document.getElementById('ajusteCantidad').value, 10);
    var nota = document.getElementById('ajusteNota').value.trim();

    if (!cantidad || cantidad <= 0) {
        mostrarToast('Ingresa una cantidad válida');
        return;
    }

    var delta = tipo === 'salida' ? -cantidad : cantidad;

    if (tipo === 'salida' && v.inventario.disponible + delta < 0) {
        mostrarToast('No hay suficiente stock disponible para esta salida');
        return;
    }

    v.inventario.disponible += delta;

    v.historial.unshift({
        fecha: new Date().toISOString(),
        tipo: tipo === 'entrada' ? 'Entrada de stock' : 'Salida de stock',
        cantidad: delta,
        usuario: currentUser,
        nota: nota || (tipo === 'entrada' ? 'Reabastecimiento' : 'Salida registrada')
    });

    guardarProductosEnStorage();
    pintarInventario();
    cerrarAjusteStock();
    mostrarToast('Stock actualizado correctamente');
}

function abrirHistorial(productoId, varianteId) {
    var p = buscarProducto(productoId);
    var v = buscarVariante(productoId, varianteId);
    if (!p || !v) return;

    document.getElementById('historialProductoNombre').textContent = p.nombre + (v.color || v.ancho ? ' · ' + [v.color, 'Ancho: ' + v.ancho, 'Metraje: ' + v.metraje].filter(Boolean).join(' / ') : '');

    var lista = document.getElementById('historialLista');
    if (!v.historial || v.historial.length === 0) {
        lista.innerHTML = '<p style="color:var(--text-muted); font-size:12px; text-align:center; padding:16px;">Sin movimientos registrados</p>';
    } else {
        lista.innerHTML = v.historial.map(function(h) {
            var fecha = new Date(h.fecha);
            var fechaStr = isNaN(fecha) ? h.fecha : fecha.toLocaleString('es-MX');
            var signo = h.cantidad > 0 ? '+' + h.cantidad : h.cantidad;
            var clase = h.cantidad > 0 ? 'hist-pos' : (h.cantidad < 0 ? 'hist-neg' : '');
            return '<div class="hist-item">' +
                '<div class="hist-item-top"><strong>' + escapeHtml(h.tipo) + '</strong><span class="' + clase + '">' + signo + '</span></div>' +
                '<div class="hist-item-meta">' + fechaStr + ' · ' + escapeHtml(h.usuario || '—') + '</div>' +
                (h.nota ? '<div class="hist-item-nota">' + escapeHtml(h.nota) + '</div>' : '') +
                '</div>';
        }).join('');
    }

    document.getElementById('historialModal').classList.add('open');
}

function cerrarHistorial() {
    document.getElementById('historialModal').classList.remove('open');
}

function exportarInventarioCSV() {
    var filas = obtenerFilasInventario();
    var encabezados = ['Producto', 'Categoria', 'Color', 'Ancho (cm)', 'Metraje (m)', 'Composición', 'SKU', 'Precio', 'Indisponible', 'Comprometido', 'Disponible', 'Entrante'];
    var lineas = [encabezados.join(',')];

    filas.forEach(function(f) {
        var v = f.variante;
        var fila = [
            '"' + f.producto.nombre.replace(/"/g, '""') + '"',
            '"' + (f.producto.categoria || '').replace(/"/g, '""') + '"',
            '"' + (v.color || '').replace(/"/g, '""') + '"',
            '"' + (v.ancho || '').replace(/"/g, '""') + '"',
            '"' + (v.metraje || '').replace(/"/g, '""') + '"',
            '"' + (v.composicion || '').replace(/"/g, '""') + '"',
            v.sku,
            v.precio,
            v.inventario.indisponible,
            v.inventario.comprometido,
            v.inventario.disponible,
            v.inventario.entrante
        ];
        lineas.push(fila.join(','));
    });

    var blob = new Blob(['\ufeff' + lineas.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'inventario_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    URL.revokeObjectURL(url);
    mostrarToast('Inventario exportado a CSV');
}

function importarInventarioCSV(file) {
    var reader = new FileReader();
    reader.onload = function(e) {
        try {
            var texto = e.target.result.replace(/^\ufeff/, '');
            var lineas = texto.split(/\r?\n/).filter(function(l) { return l.trim() !== ''; });
            if (lineas.length < 2) {
                mostrarToast('El archivo CSV no contiene datos');
                return;
            }

            var filasCSV = lineas.slice(1);
            var agregados = 0;

            filasCSV.forEach(function(linea) {
                var campos = parseCSVLine(linea);
                if (campos.length < 10) return;

                var nombreProd = campos[0];
                var categoria = campos[1];
                var color = campos[2];
                var ancho = campos[3];
                var metraje = campos[4];
                var composicion = campos[5];
                var sku = campos[6] || generarSKU();
                var precio = parseFloat(campos[7]) || 0;
                var indisponible = parseInt(campos[8], 10) || 0;
                var comprometido = parseInt(campos[9], 10) || 0;
                var disponible = parseInt(campos[10], 10) || 0;
                var entrante = parseInt(campos[11], 10) || 0;

                var producto = PRODUCTOS.find(function(p) { return p.nombre.toLowerCase() === nombreProd.toLowerCase(); });
                if (!producto) {
                    producto = { id: generarIdProducto(), nombre: nombreProd, categoria: categoria, estado: 'Activo', imagen: '', variantes: [] };
                    PRODUCTOS.push(producto);
                }

                var variante = producto.variantes.find(function(v) { return v.sku === sku; });
                if (variante) {
                    variante.color = color;
                    variante.ancho = ancho;
                    variante.metraje = metraje;
                    variante.composicion = composicion;
                    variante.precio = precio;
                    variante.inventario = { indisponible: indisponible, comprometido: comprometido, disponible: disponible, entrante: entrante };
                } else {
                    var nueva = nuevaVarianteVacia({ color: color, ancho: ancho, metraje: metraje, composicion: composicion, sku: sku, precio: precio, indisponible: indisponible, comprometido: comprometido, disponible: disponible, entrante: entrante });
                    nueva.historial.unshift({ fecha: new Date().toISOString(), tipo: 'Importación CSV', cantidad: disponible, usuario: currentUser, nota: 'Importado desde archivo' });
                    producto.variantes.push(nueva);
                }
                agregados++;
            });

            window.PRODUCTOS = PRODUCTOS;
            guardarProductosEnStorage();
            pintarInventario();
            mostrarToast(agregados + ' variantes importadas correctamente');
        } catch (err) {
            console.error(err);
            mostrarToast('Error al procesar el archivo CSV');
        }
    };
    reader.readAsText(file);
}

function parseCSVLine(linea) {
    var resultado = [];
    var actual = '';
    var dentroComillas = false;
    for (var i = 0; i < linea.length; i++) {
        var ch = linea[i];
        if (ch === '"') {
            if (dentroComillas && linea[i + 1] === '"') { actual += '"'; i++; }
            else { dentroComillas = !dentroComillas; }
        } else if (ch === ',' && !dentroComillas) {
            resultado.push(actual);
            actual = '';
        } else {
            actual += ch;
        }
    }
    resultado.push(actual);
    return resultado;
}

// ============================================================
// PANEL DE DETALLE DE INVENTARIO - COMPLETAMENTE FUNCIONAL
// ============================================================

var productoEnDetalle = null;
var varianteActiva = null;
var invDetailPanel = document.getElementById('inventarioDetailPanel');

function abrirDetalleInventario(productoId, varianteId) {
    if (!hasPermission(currentUser, 'verInventario')) {
        mostrarToast('No tienes permiso para ver el inventario');
        return;
    }
    var producto = buscarProducto(productoId);
    if (!producto) {
        mostrarToast('Producto no encontrado');
        return;
    }
    productoEnDetalle = producto;
    
    if (!varianteId && producto.variantes.length > 0) {
        varianteId = producto.variantes[0].id;
    }
    varianteActiva = producto.variantes.find(v => v.id === varianteId) || producto.variantes[0];
    if (!varianteActiva) {
        mostrarToast('El producto no tiene variantes');
        return;
    }

    invDetailPanel.classList.add('open');
    document.getElementById('invDetailTitle').textContent = producto.nombre;

    renderizarDetalleInventario(producto, varianteActiva);
}

function cerrarDetalleInventario() {
    invDetailPanel.classList.remove('open');
    productoEnDetalle = null;
    varianteActiva = null;
}

function renderizarDetalleInventario(producto, variante) {
    var body = document.getElementById('invDetailBody');
    var html = '';

    html += '<div class="inv-detail-layout">';

    html += '<div class="inv-variant-list">';
    html += '<div class="list-header"><span>Variantes</span><span class="badge">' + producto.variantes.length + '</span></div>';
    html += '<div class="search-box"><span class="ic">⌕</span><input type="text" id="invVariantSearch" placeholder="Buscar variante..."></div>';
    html += '<div class="filters">';
    html += '<span class="filter-chip active" data-filter="todo">Todo</span>';
    html += '<span class="filter-chip" data-filter="color">Color</span>';
    html += '<span class="filter-chip" data-filter="ancho">Ancho</span>';
    html += '<span class="filter-chip" data-filter="metraje">Metraje</span>';
    html += '</div>';
    html += '<div class="inv-variant-items" id="invVariantItems">';
    
    producto.variantes.forEach(function(v) {
        var activeClass = (v.id === variante.id) ? 'active' : '';
        var label = (v.color || 'Sin color') + ' / ' + (v.ancho || '') + 'cm / ' + (v.metraje || '') + 'm';
        
        var dotColor = '#888';
        var colorLower = (v.color || '').toLowerCase();
        if (colorLower === 'blanco') dotColor = '#f0f0f0';
        else if (colorLower === 'negro') dotColor = '#222';
        else if (colorLower === 'rojo') dotColor = '#cc3333';
        else if (colorLower === 'azul') dotColor = '#3366cc';
        else if (colorLower === 'rosa') dotColor = '#e6739f';
        else if (colorLower === 'beige') dotColor = '#d4c9a8';
        else if (colorLower) dotColor = '#' + (v.color || '').replace(/[^a-fA-F0-9]/g, '').slice(0,6) || '#888';
        
        html += '<div class="inv-variant-item ' + activeClass + '" data-variant-id="' + v.id + '" onclick="seleccionarVariante(\'' + producto.id + '\',\'' + v.id + '\')">';
        html += '<span class="color-dot" style="background:' + dotColor + ';"></span>';
        html += '<span class="variant-label">' + escapeHtml(label) + '</span>';
        html += '<span class="variant-sku">' + escapeHtml(v.sku) + '</span>';
        html += '</div>';
    });
    
    html += '</div>';
    html += '</div>';

    html += '<div class="inv-detail-form" id="invDetailForm">';
    html += renderizarFormularioVariante(producto, variante);
    html += '</div>';

    html += '</div>';

    body.innerHTML = html;

    var searchInput = document.getElementById('invVariantSearch');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            var query = e.target.value.toLowerCase();
            var items = document.querySelectorAll('.inv-variant-item');
            items.forEach(function(item) {
                var label = item.querySelector('.variant-label').textContent.toLowerCase();
                var sku = item.querySelector('.variant-sku').textContent.toLowerCase();
                if (label.includes(query) || sku.includes(query)) {
                    item.style.display = 'flex';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    }

    var chips = document.querySelectorAll('.filter-chip');
    chips.forEach(function(chip) {
        chip.addEventListener('click', function() {
            chips.forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            var filter = this.dataset.filter || 'todo';
            var items = document.querySelectorAll('.inv-variant-item');
            items.forEach(function(item) {
                if (filter === 'todo') {
                    item.style.display = 'flex';
                    return;
                }
                var label = item.querySelector('.variant-label').textContent.toLowerCase();
                if (label.includes(filter)) {
                    item.style.display = 'flex';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    });

    document.querySelectorAll('.price-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.price-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });

    var saveBtn = document.getElementById('invDetailSaveBtn');
    saveBtn.onclick = function() {
        guardarCambiosVariante();
    };

    document.getElementById('closeInventarioDetail').onclick = cerrarDetalleInventario;
}

function renderizarFormularioVariante(producto, variante) {
    var inv = variante.inventario;
    var html = '';

    var titulo = (variante.color ? variante.color : '') + 
                 (variante.ancho ? ' / ' + variante.ancho + 'cm' : '') + 
                 (variante.metraje ? ' / ' + variante.metraje + 'm' : '');

    var imagenHtml = '';
    if (producto.imagen && producto.imagen !== '') {
        imagenHtml = '<img src="' + producto.imagen + '" style="width:60px; height:60px; object-fit:cover; border-radius:var(--radius); border:1px solid var(--border-light); margin-right:12px;">';
    }

    html += '<div class="form-header">';
    html += '<div style="display:flex; align-items:center;">' + imagenHtml + '<span class="variant-title">' + escapeHtml(titulo) + '</span></div>';
    html += '<div class="actions">';
    html += '<button class="btn-icon" onclick="duplicarVariante()" title="Duplicar variante">📋</button>';
    html += '<button class="btn-icon" onclick="eliminarVarianteActual()" title="Eliminar variante" style="color:var(--status-danger);">✕</button>';
    html += '</div></div>';

    html += '<div class="field-row">';
    html += '<div class="field-group"><label>Color</label><input type="text" id="invColor" value="' + escapeHtml(variante.color || '') + '" placeholder="Ej: Blanco"></div>';
    html += '<div class="field-group"><label>Ancho (cm)</label><input type="text" id="invAncho" value="' + escapeHtml(variante.ancho || '') + '" placeholder="150"></div>';
    html += '</div>';
    html += '<div class="field-row">';
    html += '<div class="field-group"><label>Metraje (m)</label><input type="text" id="invMetraje" value="' + escapeHtml(variante.metraje || '') + '" placeholder="10"></div>';
    html += '<div class="field-group"><label>Composición</label><input type="text" id="invComposicion" value="' + escapeHtml(variante.composicion || '') + '" placeholder="100% Algodón"></div>';
    html += '</div>';

    html += '<div class="price-section">';
    html += '<div class="section-title">Precio</div>';
    html += '<div class="field-group"><label>Precio</label><input type="number" id="invPrecio" step="0.01" value="' + (variante.precio || 0) + '"></div>';
    html += '<div class="price-actions">';
    html += '<button class="price-btn active">Precio de venta</button>';
    html += '<button class="price-btn">Precio mayorista</button>';
    html += '<button class="price-btn">Precio distribuidor</button>';
    html += '</div>';
    html += '</div>';

    html += '<div class="inventory-section">';
    html += '<div class="section-title">Inventario</div>';
    html += '<table class="inventory-table">';
    html += '<thead><tr><th>Ubicación</th><th>No disponible</th><th>Comprometido</th><th>Disponible</th><th>Entrante</th></tr></thead>';
    html += '<tbody>';
    html += '<tr><td>' + escapeHtml(variante.ubicacion || 'Almacén principal') + '</td>';
    html += '<td><input type="number" id="invIndisponible" value="' + inv.indisponible + '" min="0"></td>';
    html += '<td><input type="number" id="invComprometido" value="' + inv.comprometido + '" min="0"></td>';
    html += '<td><input type="number" id="invDisponible" value="' + inv.disponible + '" min="0"></td>';
    html += '<td><input type="number" id="invEntrante" value="' + inv.entrante + '" min="0"></td></tr>';
    html += '</tbody></table>';
    html += '<div style="margin-top:8px;"><a href="#" onclick="verHistorialInventario()" style="font-size:11px; color:var(--accent);">📋 Ver historial de ajustes</a></div>';
    html += '</div>';

    html += '<div class="field-row">';
    html += '<div class="field-group"><label>SKU</label><input type="text" id="invSku" value="' + escapeHtml(variante.sku || '') + '"></div>';
    html += '<div class="field-group"><label>Código de barras</label><input type="text" id="invBarcode" value="' + escapeHtml(variante.codigoBarras || '') + '" placeholder="Opcional"></div>';
    html += '</div>';

    html += '<div class="shipping-section">';
    html += '<div class="section-title">Configuración adicional</div>';
    html += '<div class="field-group"><label>Ubicación en almacén</label><input type="text" id="invUbicacion" value="' + escapeHtml(variante.ubicacion || 'Almacén principal') + '"></div>';
    html += '<div class="toggle-group">';
    html += '<div class="toggle active" id="invSellToggle" onclick="toggleSellOut()"><div class="thumb"></div></div>';
    html += '<span class="toggle-label">Vender sin stock</span>';
    html += '</div>';
    html += '</div>';

    return html;
}

function seleccionarVariante(productoId, varianteId) {
    abrirDetalleInventario(productoId, varianteId);
}

function duplicarVariante() {
    if (!productoEnDetalle || !varianteActiva) {
        mostrarToast('No hay variante seleccionada');
        return;
    }
    var nueva = JSON.parse(JSON.stringify(varianteActiva));
    nueva.id = generarIdVariante();
    nueva.sku = generarSKU();
    nueva.codigoBarras = '';
    nueva.historial = [{
        fecha: new Date().toISOString(),
        tipo: 'Duplicado de variante',
        cantidad: 0,
        usuario: currentUser,
        nota: 'Duplicado desde ' + varianteActiva.sku
    }];
    productoEnDetalle.variantes.push(nueva);
    guardarProductosEnStorage();
    abrirDetalleInventario(productoEnDetalle.id, nueva.id);
    pintarInventario();
    mostrarToast('Variante duplicada correctamente');
}

function eliminarVarianteActual() {
    if (!productoEnDetalle || !varianteActiva) {
        mostrarToast('No hay variante seleccionada');
        return;
    }
    if (productoEnDetalle.variantes.length <= 1) {
        mostrarToast('El producto debe tener al menos una variante');
        return;
    }
    if (!confirm('¿Eliminar la variante "' + (varianteActiva.color || 'sin color') + '" de ' + productoEnDetalle.nombre + '?')) {
        return;
    }
    var index = productoEnDetalle.variantes.indexOf(varianteActiva);
    if (index !== -1) {
        productoEnDetalle.variantes.splice(index, 1);
        guardarProductosEnStorage();
        pintarInventario();
        var nuevaVariante = productoEnDetalle.variantes[0];
        if (nuevaVariante) {
            abrirDetalleInventario(productoEnDetalle.id, nuevaVariante.id);
        } else {
            cerrarDetalleInventario();
        }
        mostrarToast('Variante eliminada');
    }
}

function toggleSellOut() {
    var toggle = document.getElementById('invSellToggle');
    if (toggle) toggle.classList.toggle('active');
}

function verHistorialInventario() {
    if (productoEnDetalle && varianteActiva) {
        abrirHistorial(productoEnDetalle.id, varianteActiva.id);
    }
}

function guardarCambiosVariante() {
    if (!productoEnDetalle || !varianteActiva) {
        mostrarToast('No hay producto/variante seleccionada');
        return;
    }
    
    var color = document.getElementById('invColor').value.trim();
    var ancho = document.getElementById('invAncho').value.trim();
    var metraje = document.getElementById('invMetraje').value.trim();
    var composicion = document.getElementById('invComposicion').value.trim();
    var precio = parseFloat(document.getElementById('invPrecio').value) || 0;
    var sku = document.getElementById('invSku').value.trim();
    var barcode = document.getElementById('invBarcode').value.trim();
    var ubicacion = document.getElementById('invUbicacion').value.trim();
    var indisponible = parseInt(document.getElementById('invIndisponible').value) || 0;
    var comprometido = parseInt(document.getElementById('invComprometido').value) || 0;
    var disponible = parseInt(document.getElementById('invDisponible').value) || 0;
    var entrante = parseInt(document.getElementById('invEntrante').value) || 0;

    if (!sku) {
        mostrarToast('El SKU es obligatorio');
        return;
    }

    var skuDuplicado = productoEnDetalle.variantes.some(function(v) {
        return v.id !== varianteActiva.id && v.sku === sku;
    });
    if (skuDuplicado) {
        mostrarToast('El SKU ya existe en otra variante de este producto');
        return;
    }

    varianteActiva.color = color;
    varianteActiva.ancho = ancho;
    varianteActiva.metraje = metraje;
    varianteActiva.composicion = composicion;
    varianteActiva.precio = precio;
    varianteActiva.sku = sku;
    varianteActiva.codigoBarras = barcode;
    varianteActiva.ubicacion = ubicacion || 'Almacén principal';
    varianteActiva.inventario.indisponible = indisponible;
    varianteActiva.inventario.comprometido = comprometido;
    varianteActiva.inventario.disponible = disponible;
    varianteActiva.inventario.entrante = entrante;

    guardarProductosEnStorage();
    pintarInventario();
    
    renderizarDetalleInventario(productoEnDetalle, varianteActiva);
    
    document.querySelectorAll('.inv-variant-item').forEach(function(item) {
        item.classList.toggle('active', item.dataset.variantId === varianteActiva.id);
    });
    
    mostrarToast('Cambios guardados correctamente');
}

// ============================================================
// MÓDULO DE VENTAS - PROFESIONAL (COMPLETO)
// ============================================================

// ------------------------------------------------------------
// ESTADOS DEL MÓDULO DE VENTAS
// ------------------------------------------------------------
var carritoVentas = [];
var cotizacionActual = null;
var pedidoActual = null;
var surtidoActual = null;
var entregaActual = null;
var facturaActual = null;

// ------------------------------------------------------------
// RENDER PRINCIPAL DE VENTAS
// ------------------------------------------------------------
function renderVentas() {
    if (!hasPermission(currentUser, 'verVentas')) {
        document.getElementById('ventasSubtitle').textContent = 'No tienes permiso para acceder a Ventas';
        return;
    }
    document.getElementById('ventasSubtitle').textContent = 'Selecciona un cliente y agrega productos';
    cargarClientesVentas();
    cargarHistorialVentas();
    actualizarCarritoVentas();
    renderDashboardVentas();
    renderCotizaciones();
    renderPedidos();
    renderSurtidos();
    renderEntregas();
    renderFacturas();
}

// ------------------------------------------------------------
// DASHBOARD DE VENTAS - PROFESIONAL
// ------------------------------------------------------------
function renderDashboardVentas() {
    var container = document.getElementById('ventasDashboardContainer');
    if (!container) {
        var ventasContainer = document.querySelector('.ventas-container');
        if (ventasContainer) {
            var dashDiv = document.createElement('div');
            dashDiv.id = 'ventasDashboardContainer';
            dashDiv.className = 'ventas-dashboard';
            dashDiv.style.marginBottom = '20px';
            ventasContainer.prepend(dashDiv);
            container = dashDiv;
        } else {
            return;
        }
    }

    var ventasActivas = VENTAS.filter(function(v) { return v.estado !== 'cancelada'; });
    var ventasHoy = ventasActivas.filter(function(v) { return v.fecha === new Date().toISOString().slice(0,10); });
    var ventasMes = ventasActivas.filter(function(v) { 
        var fecha = new Date(v.fecha);
        return fecha.getMonth() === new Date().getMonth() && fecha.getFullYear() === new Date().getFullYear();
    });
    var ventasAnio = ventasActivas.filter(function(v) {
        var fecha = new Date(v.fecha);
        return fecha.getFullYear() === new Date().getFullYear();
    });

    var totalHoy = ventasHoy.reduce(function(s, v) { return s + (v.total || 0); }, 0);
    var totalMes = ventasMes.reduce(function(s, v) { return s + (v.total || 0); }, 0);
    var totalAnio = ventasAnio.reduce(function(s, v) { return s + (v.total || 0); }, 0);

    var cotizacionesActivas = COTIZACIONES ? COTIZACIONES.filter(function(c) { return c.estado === 'Aprobada' || c.estado === 'Enviada'; }).length : 0;
    var pedidosAbiertos = PEDIDOS ? PEDIDOS.filter(function(p) { return p.estado === 'Abierto' || p.estado === 'Pendiente'; }).length : 0;
    var pedidosSurtidos = PEDIDOS ? PEDIDOS.filter(function(p) { return p.estado === 'Surtido'; }).length : 0;
    var facturasEmitidas = FACTURAS ? FACTURAS.length : 0;

    var ticketPromedio = ventasActivas.length > 0 ? ventasActivas.reduce(function(s, v) { return s + (v.total || 0); }, 0) / ventasActivas.length : 0;

    var productosVendidos = {};
    ventasActivas.forEach(function(v) {
        v.items.forEach(function(item) {
            var key = item.productoId + '|' + item.varianteId;
            if (!productosVendidos[key]) {
                var producto = buscarProducto(item.productoId);
                var variante = buscarVariante(item.productoId, item.varianteId);
                productosVendidos[key] = {
                    nombre: producto ? producto.nombre : 'Producto',
                    variante: variante ? variante.color || '' : '',
                    cantidad: 0,
                    total: 0
                };
            }
            productosVendidos[key].cantidad += item.cantidad;
            productosVendidos[key].total += item.subtotal;
        });
    });
    var topProductos = Object.values(productosVendidos).sort(function(a, b) { return b.cantidad - a.cantidad; }).slice(0, 5);

    var ventasPorVendedor = {};
    ventasActivas.forEach(function(v) {
        var vendedor = v.vendedor || 'Sin asignar';
        if (!ventasPorVendedor[vendedor]) {
            ventasPorVendedor[vendedor] = { total: 0, count: 0 };
        }
        ventasPorVendedor[vendedor].total += v.total;
        ventasPorVendedor[vendedor].count += 1;
    });
    var topVendedor = Object.keys(ventasPorVendedor).sort(function(a, b) { 
        return ventasPorVendedor[b].total - ventasPorVendedor[a].total; 
    })[0] || 'N/A';

    var ultimasVentas = ventasActivas.sort(function(a, b) { 
        return (b.createdAt || b.fecha).localeCompare(a.createdAt || a.fecha); 
    }).slice(0, 5);

    var html = '';
    html += '<div class="ventas-kpi-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:12px;">';
    html += '<div class="kpi-card"><div class="kpi-icon">💰</div><div class="kpi-info"><span class="kpi-number">' + formatearMoneda(totalHoy) + '</span><span class="kpi-label">Ventas hoy</span></div></div>';
    html += '<div class="kpi-card"><div class="kpi-icon">📊</div><div class="kpi-info"><span class="kpi-number">' + formatearMoneda(totalMes) + '</span><span class="kpi-label">Ventas del mes</span></div></div>';
    html += '<div class="kpi-card"><div class="kpi-icon">📈</div><div class="kpi-info"><span class="kpi-number">' + formatearMoneda(totalAnio) + '</span><span class="kpi-label">Ventas del año</span></div></div>';
    html += '<div class="kpi-card"><div class="kpi-icon">📋</div><div class="kpi-info"><span class="kpi-number">' + cotizacionesActivas + '</span><span class="kpi-label">Cotizaciones activas</span></div></div>';
    html += '<div class="kpi-card"><div class="kpi-icon">📦</div><div class="kpi-info"><span class="kpi-number">' + pedidosAbiertos + '</span><span class="kpi-label">Pedidos abiertos</span></div></div>';
    html += '<div class="kpi-card"><div class="kpi-icon">✅</div><div class="kpi-info"><span class="kpi-number">' + pedidosSurtidos + '</span><span class="kpi-label">Pedidos surtidos</span></div></div>';
    html += '<div class="kpi-card"><div class="kpi-icon">🧾</div><div class="kpi-info"><span class="kpi-number">' + facturasEmitidas + '</span><span class="kpi-label">Facturas emitidas</span></div></div>';
    html += '<div class="kpi-card"><div class="kpi-icon">⭐</div><div class="kpi-info"><span class="kpi-number">' + formatearMoneda(ticketPromedio) + '</span><span class="kpi-label">Ticket promedio</span></div></div>';
    html += '<div class="kpi-card"><div class="kpi-icon">👤</div><div class="kpi-info"><span class="kpi-number">' + (topVendedor !== 'N/A' ? topVendedor : '—') + '</span><span class="kpi-label">Mejor vendedor</span></div></div>';
    html += '</div>';

    html += '<div style="background:var(--bg-surface);border:1px solid var(--border-light);padding:12px 14px;margin-bottom:12px;border-radius:var(--radius);">';
    html += '<div style="font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">🏆 Productos más vendidos</div>';
    if (topProductos.length === 0) {
        html += '<div style="font-size:12px;color:var(--text-muted);">Sin datos de productos vendidos</div>';
    } else {
        html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px;">';
        topProductos.forEach(function(p) {
            html += '<div style="background:var(--bg-toolbar);border:1px solid var(--border-light);padding:6px 10px;border-radius:var(--radius);">';
            html += '<div style="font-weight:600;font-size:12px;">' + p.nombre + (p.variante ? ' (' + p.variante + ')' : '') + '</div>';
            html += '<div style="font-size:11px;color:var(--text-muted);">' + p.cantidad + ' unidades · ' + formatearMoneda(p.total) + '</div>';
            html += '</div>';
        });
        html += '</div>';
    }
    html += '</div>';

    html += '<div style="background:var(--bg-surface);border:1px solid var(--border-light);padding:12px 14px;border-radius:var(--radius);">';
    html += '<div style="font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">🕐 Últimas ventas</div>';
    if (ultimasVentas.length === 0) {
        html += '<div style="font-size:12px;color:var(--text-muted);">No hay ventas recientes</div>';
    } else {
        html += '<div style="display:grid;grid-template-columns:1fr;gap:4px;">';
        ultimasVentas.forEach(function(v) {
            var cliente = CLIENTES.find(function(c) { return c.id === v.clienteId; });
            html += '<div style="display:flex;justify-content:space-between;padding:4px 6px;border-bottom:1px solid var(--border-light);font-size:12px;">';
            html += '<span>' + (cliente ? cliente.nombre : 'Cliente') + ' · ' + v.fecha + '</span>';
            html += '<span style="font-weight:600;">' + formatearMoneda(v.total) + '</span>';
            html += '</div>';
        });
        html += '</div>';
    }
    html += '</div>';

    container.innerHTML = html;
}

// ------------------------------------------------------------
// COTIZACIONES - CRUD COMPLETO
// ------------------------------------------------------------
var COTIZACIONES = [];
var contadorCotizaciones = 0;

function cargarCotizacionesDesdeStorage() {
    try {
        var data = localStorage.getItem('mace_cotizaciones');
        if (data) {
            COTIZACIONES = JSON.parse(data);
        } else {
            COTIZACIONES = [];
            guardarCotizacionesEnStorage();
        }
        var counter = localStorage.getItem('mace_contador_cotizaciones');
        if (counter) {
            contadorCotizaciones = parseInt(counter, 10);
        } else {
            contadorCotizaciones = 0;
            localStorage.setItem('mace_contador_cotizaciones', String(contadorCotizaciones));
        }
        window.COTIZACIONES = COTIZACIONES;
        return true;
    } catch (e) {
        console.error('Error al cargar cotizaciones:', e);
        COTIZACIONES = [];
        contadorCotizaciones = 0;
        guardarCotizacionesEnStorage();
        return false;
    }
}

function guardarCotizacionesEnStorage() {
    try {
        localStorage.setItem('mace_cotizaciones', JSON.stringify(COTIZACIONES));
        localStorage.setItem('mace_contador_cotizaciones', String(contadorCotizaciones));
        return true;
    } catch (e) {
        console.error('Error al guardar cotizaciones:', e);
        return false;
    }
}

function generarIdCotizacion() {
    contadorCotizaciones++;
    return 'COT-' + String(contadorCotizaciones).padStart(4, '0');
}

function renderCotizaciones() {
    var container = document.getElementById('ventasCotizacionesContainer');
    if (!container) {
        var ventasContainer = document.querySelector('.ventas-container');
        if (ventasContainer) {
            var cotDiv = document.createElement('div');
            cotDiv.id = 'ventasCotizacionesContainer';
            cotDiv.className = 'ventas-cotizaciones';
            cotDiv.style.marginBottom = '16px';
            ventasContainer.appendChild(cotDiv);
            container = cotDiv;
        } else {
            return;
        }
    }

    var html = '';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">';
    html += '<h4 style="font-size:13px;font-weight:600;">📄 Cotizaciones</h4>';
    html += '<button class="btn btn-primary btn-sm" onclick="abrirModalCotizacion()">+ Nueva cotización</button>';
    html += '</div>';

    if (COTIZACIONES.length === 0) {
        html += '<div style="font-size:12px;color:var(--text-muted);padding:8px 0;">No hay cotizaciones registradas</div>';
    } else {
        html += '<div class="table-container">';
        html += '<table><thead><tr><th>Folio</th><th>Cliente</th><th>Fecha</th><th>Vigencia</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>';
        COTIZACIONES.sort(function(a, b) { return (b.createdAt || b.fecha).localeCompare(a.createdAt || a.fecha); }).forEach(function(c) {
            var cliente = CLIENTES.find(function(cl) { return cl.id === c.clienteId; });
            var estadoClass = '';
            if (c.estado === 'Borrador') estadoClass = 'pill-inactive';
            else if (c.estado === 'Enviada') estadoClass = 'pill-prospect';
            else if (c.estado === 'Aprobada') estadoClass = 'pill-active';
            else if (c.estado === 'Rechazada') estadoClass = 'pill-delinquent';
            else if (c.estado === 'Vencida') estadoClass = 'pill-inactive';
            else estadoClass = 'pill-inactive';

            var acciones = '';
            if (c.estado === 'Borrador' || c.estado === 'Enviada') {
                acciones += '<button class="btn-icon" onclick="editarCotizacion(\'' + c.id + '\')" title="Editar">✎</button> ';
                acciones += '<button class="btn-icon" onclick="convertirCotizacionAPedido(\'' + c.id + '\')" title="Convertir a pedido">📦</button> ';
                acciones += '<button class="btn-icon" onclick="duplicarCotizacion(\'' + c.id + '\')" title="Duplicar">📋</button> ';
            }
            acciones += '<button class="btn-icon" onclick="imprimirCotizacion(\'' + c.id + '\')" title="Imprimir">🖶</button> ';
            acciones += '<button class="btn-icon danger" onclick="eliminarCotizacion(\'' + c.id + '\')" title="Eliminar">✕</button>';

            html += '<tr>' +
                '<td><strong>' + c.id + '</strong></td>' +
                '<td>' + (cliente ? cliente.nombre : 'Cliente eliminado') + '</td>' +
                '<td>' + c.fecha + '</td>' +
                '<td>' + c.vigencia + '</td>' +
                '<td>' + formatearMoneda(c.total) + '</td>' +
                '<td><span class="pill ' + estadoClass + '">' + c.estado + '</span></td>' +
                '<td>' + acciones + '</td>' +
                '</tr>';
        });
        html += '</tbody></table></div>';
    }

    container.innerHTML = html;
}

function abrirModalCotizacion(data) {
    data = data || {};
    var modal = document.getElementById('cotizacionModal');
    if (!modal) {
        crearModalCotizacion();
        modal = document.getElementById('cotizacionModal');
    }
    if (!modal) return;

    document.getElementById('cotizacionModalTitle').textContent = data.id ? 'Editar cotización' : 'Nueva cotización';
    document.getElementById('cotizacionId').value = data.id || '';
    document.getElementById('cotizacionCliente').value = data.clienteId || '';
    document.getElementById('cotizacionFecha').value = data.fecha || new Date().toISOString().slice(0,10);
    document.getElementById('cotizacionVigencia').value = data.vigencia || '';
    document.getElementById('cotizacionEstado').value = data.estado || 'Borrador';
    document.getElementById('cotizacionObservaciones').value = data.observaciones || '';

    var itemsContainer = document.getElementById('cotizacionItems');
    itemsContainer.innerHTML = '';
    if (data.items && data.items.length) {
        data.items.forEach(function(item) {
            agregarFilaCotizacion(item);
        });
    } else {
        agregarFilaCotizacion(null);
    }

    recalcularTotalesCotizacion();
    modal.classList.add('open');
}

function crearModalCotizacion() {
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'cotizacionModal';
    overlay.innerHTML = '' +
        '<div class="modal" style="max-width:900px;max-height:90vh;overflow-y:auto;">' +
        '<div class="modal-header"><h3 id="cotizacionModalTitle">Nueva cotización</h3><button class="close-btn" onclick="cerrarModalCotizacion()">✕</button></div>' +
        '<div class="modal-body" style="padding:16px;">' +
        '<input type="hidden" id="cotizacionId">' +
        '<div class="field-row-2" style="margin-bottom:12px;">' +
        '<div class="field"><label>Cliente</label><select id="cotizacionCliente" style="width:100%;"><option value="">Seleccionar</option>' +
        CLIENTES.map(function(c) { return '<option value="' + c.id + '">' + c.nombre + ' (' + c.id + ')</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Fecha</label><input type="date" id="cotizacionFecha"></div>' +
        '</div>' +
        '<div class="field-row-2" style="margin-bottom:12px;">' +
        '<div class="field"><label>Vigencia</label><input type="date" id="cotizacionVigencia"></div>' +
        '<div class="field"><label>Estado</label><select id="cotizacionEstado"><option value="Borrador">Borrador</option><option value="Enviada">Enviada</option><option value="Aprobada">Aprobada</option><option value="Rechazada">Rechazada</option><option value="Vencida">Vencida</option></select></div>' +
        '</div>' +
        '<div style="margin:12px 0;border-top:1px solid var(--border-light);padding-top:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<span style="font-weight:600;font-size:13px;">Productos</span>' +
        '<button class="btn btn-sm" onclick="agregarFilaCotizacion(null)">+ Agregar producto</button>' +
        '</div>' +
        '<div id="cotizacionItems"></div>' +
        '</div>' +
        '<div style="margin-top:12px;text-align:right;font-weight:500;">' +
        '<span>Subtotal: <span id="cotizacionSubtotal">$0.00</span> | </span>' +
        '<span>IVA (16%): <span id="cotizacionIva">$0.00</span> | </span>' +
        '<span style="font-size:16px;color:var(--accent);">Total: <span id="cotizacionTotal">$0.00</span></span>' +
        '</div>' +
        '<div class="field" style="margin-top:8px;"><label>Observaciones</label><textarea id="cotizacionObservaciones" rows="2"></textarea></div>' +
        '</div>' +
        '<div class="modal-footer">' +
        '<button class="btn" onclick="cerrarModalCotizacion()">Cancelar</button>' +
        '<button class="btn btn-primary" onclick="guardarCotizacion()">Guardar cotización</button>' +
        '</div>' +
        '</div>';
    document.body.appendChild(overlay);

    overlay.addEventListener('click', function(e) {
        if (e.target === this) cerrarModalCotizacion();
    });
}

function cerrarModalCotizacion() {
    var modal = document.getElementById('cotizacionModal');
    if (modal) modal.classList.remove('open');
}

function agregarFilaCotizacion(data) {
    data = data || {};
    var container = document.getElementById('cotizacionItems');
    var row = document.createElement('div');
    row.className = 'variant-form-row';
    row.style.gridTemplateColumns = '1fr 1fr 0.8fr 0.8fr 0.8fr auto';
    row.innerHTML = '' +
        '<div class="field"><label>Producto</label><select class="cotizacion-producto" style="width:100%;"><option value="">Seleccionar</option>' +
        PRODUCTOS.map(function(p) { return '<option value="' + p.id + '">' + p.nombre + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Variante</label><select class="cotizacion-variante" style="width:100%;"><option value="">Seleccionar</option></select></div>' +
        '<div class="field"><label>Cantidad</label><input type="number" class="cotizacion-cantidad" min="1" value="' + (data.cantidad || 1) + '"></div>' +
        '<div class="field"><label>Precio unit.</label><input type="number" class="cotizacion-precio" step="0.01" value="' + (data.precioUnitario || 0) + '"></div>' +
        '<div class="field"><label>Descuento %</label><input type="number" class="cotizacion-descuento" min="0" max="100" step="0.5" value="' + (data.descuento || 0) + '"></div>' +
        '<button class="btn-icon danger" onclick="this.closest(\'.variant-form-row\').remove();recalcularTotalesCotizacion();">✕</button>';

    container.appendChild(row);

    var productoSelect = row.querySelector('.cotizacion-producto');
    var varianteSelect = row.querySelector('.cotizacion-variante');
    productoSelect.addEventListener('change', function() {
        var producto = PRODUCTOS.find(function(p) { return p.id === this.value; });
        varianteSelect.innerHTML = '<option value="">Seleccionar</option>';
        if (producto) {
            producto.variantes.forEach(function(v) {
                varianteSelect.innerHTML += '<option value="' + v.id + '" data-precio="' + (v.precio || 0) + '">' + (v.color || 'Sin color') + ' - ' + (v.ancho || '') + 'cm - ' + (v.metraje || '') + 'm</option>';
            });
        }
        if (data.varianteId) {
            varianteSelect.value = data.varianteId;
        }
        actualizarPrecioVarianteCotizacion(row);
    });

    varianteSelect.addEventListener('change', function() {
        actualizarPrecioVarianteCotizacion(row);
    });

    row.querySelectorAll('.cotizacion-cantidad, .cotizacion-precio, .cotizacion-descuento').forEach(function(input) {
        input.addEventListener('input', function() { recalcularTotalesCotizacion(); });
    });

    if (data.productoId) {
        productoSelect.value = data.productoId;
        productoSelect.dispatchEvent(new Event('change'));
        setTimeout(function() {
            varianteSelect.value = data.varianteId || '';
            row.querySelector('.cotizacion-cantidad').value = data.cantidad || 1;
            row.querySelector('.cotizacion-precio').value = data.precioUnitario || 0;
            row.querySelector('.cotizacion-descuento').value = data.descuento || 0;
            recalcularTotalesCotizacion();
        }, 100);
    }
}

function actualizarPrecioVarianteCotizacion(row) {
    var varianteSelect = row.querySelector('.cotizacion-variante');
    var selectedOption = varianteSelect.options[varianteSelect.selectedIndex];
    var precioInput = row.querySelector('.cotizacion-precio');
    if (selectedOption && selectedOption.dataset.precio) {
        var precio = parseFloat(selectedOption.dataset.precio) || 0;
        if (precioInput.value === '' || parseFloat(precioInput.value) === 0) {
            precioInput.value = precio;
        }
    }
    recalcularTotalesCotizacion();
}

function recalcularTotalesCotizacion() {
    var rows = document.querySelectorAll('#cotizacionItems .variant-form-row');
    var subtotal = 0;
    rows.forEach(function(row) {
        var cantidad = parseFloat(row.querySelector('.cotizacion-cantidad').value) || 0;
        var precio = parseFloat(row.querySelector('.cotizacion-precio').value) || 0;
        var descuento = parseFloat(row.querySelector('.cotizacion-descuento').value) || 0;
        var totalItem = cantidad * precio * (1 - descuento / 100);
        subtotal += totalItem;
    });
    var iva = subtotal * 0.16;
    var total = subtotal + iva;

    document.getElementById('cotizacionSubtotal').textContent = formatearMoneda(subtotal);
    document.getElementById('cotizacionIva').textContent = formatearMoneda(iva);
    document.getElementById('cotizacionTotal').textContent = formatearMoneda(total);
}

function guardarCotizacion() {
    var id = document.getElementById('cotizacionId').value;
    var clienteId = document.getElementById('cotizacionCliente').value;
    var fecha = document.getElementById('cotizacionFecha').value;
    var vigencia = document.getElementById('cotizacionVigencia').value;
    var estado = document.getElementById('cotizacionEstado').value;
    var observaciones = document.getElementById('cotizacionObservaciones').value;

    if (!clienteId) {
        mostrarToast('Selecciona un cliente');
        return;
    }
    if (!fecha) {
        mostrarToast('Selecciona una fecha');
        return;
    }

    var rows = document.querySelectorAll('#cotizacionItems .variant-form-row');
    var items = [];
    var subtotal = 0;
    rows.forEach(function(row) {
        var productoId = row.querySelector('.cotizacion-producto').value;
        var varianteId = row.querySelector('.cotizacion-variante').value;
        var cantidad = parseFloat(row.querySelector('.cotizacion-cantidad').value) || 0;
        var precio = parseFloat(row.querySelector('.cotizacion-precio').value) || 0;
        var descuento = parseFloat(row.querySelector('.cotizacion-descuento').value) || 0;
        if (productoId && varianteId && cantidad > 0) {
            var totalItem = cantidad * precio * (1 - descuento / 100);
            subtotal += totalItem;
            items.push({ productoId: productoId, varianteId: varianteId, cantidad: cantidad, precioUnitario: precio, descuento: descuento, subtotal: totalItem });
        }
    });

    if (items.length === 0) {
        mostrarToast('Agrega al menos un producto');
        return;
    }

    var iva = subtotal * 0.16;
    var total = subtotal + iva;

    if (id) {
        var cotizacion = COTIZACIONES.find(function(c) { return c.id === id; });
        if (cotizacion) {
            cotizacion.clienteId = clienteId;
            cotizacion.fecha = fecha;
            cotizacion.vigencia = vigencia;
            cotizacion.estado = estado;
            cotizacion.observaciones = observaciones;
            cotizacion.items = items;
            cotizacion.subtotal = subtotal;
            cotizacion.iva = iva;
            cotizacion.total = total;
            cotizacion.updatedAt = new Date().toISOString();
            mostrarToast('Cotización actualizada');
        }
    } else {
        COTIZACIONES.push({
            id: generarIdCotizacion(),
            clienteId: clienteId,
            fecha: fecha,
            vigencia: vigencia,
            estado: estado,
            observaciones: observaciones,
            items: items,
            subtotal: subtotal,
            iva: iva,
            total: total,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            creadoPor: currentUser
        });
        mostrarToast('Cotización creada');
    }

    guardarCotizacionesEnStorage();
    cerrarModalCotizacion();
    renderCotizaciones();
    renderDashboardVentas();
}

function editarCotizacion(cotizacionId) {
    var cotizacion = COTIZACIONES.find(function(c) { return c.id === cotizacionId; });
    if (!cotizacion) {
        mostrarToast('Cotización no encontrada');
        return;
    }
    abrirModalCotizacion(cotizacion);
}

function eliminarCotizacion(cotizacionId) {
    if (!confirm('¿Eliminar la cotización ' + cotizacionId + '?')) return;
    COTIZACIONES = COTIZACIONES.filter(function(c) { return c.id !== cotizacionId; });
    guardarCotizacionesEnStorage();
    renderCotizaciones();
    renderDashboardVentas();
    mostrarToast('Cotización eliminada');
}

function duplicarCotizacion(cotizacionId) {
    var cotizacion = COTIZACIONES.find(function(c) { return c.id === cotizacionId; });
    if (!cotizacion) {
        mostrarToast('Cotización no encontrada');
        return;
    }
    var nueva = JSON.parse(JSON.stringify(cotizacion));
    nueva.id = generarIdCotizacion();
    nueva.estado = 'Borrador';
    nueva.fecha = new Date().toISOString().slice(0,10);
    nueva.createdAt = new Date().toISOString();
    nueva.updatedAt = new Date().toISOString();
    COTIZACIONES.push(nueva);
    guardarCotizacionesEnStorage();
    renderCotizaciones();
    renderDashboardVentas();
    mostrarToast('Cotización duplicada: ' + nueva.id);
}

function convertirCotizacionAPedido(cotizacionId) {
    var cotizacion = COTIZACIONES.find(function(c) { return c.id === cotizacionId; });
    if (!cotizacion) {
        mostrarToast('Cotización no encontrada');
        return;
    }
    if (cotizacion.estado !== 'Aprobada' && cotizacion.estado !== 'Enviada') {
        mostrarToast('La cotización debe estar en estado Aprobada o Enviada para convertir a pedido');
        return;
    }
    var pedido = {
        id: generarIdPedido(),
        clienteId: cotizacion.clienteId,
        fecha: new Date().toISOString().slice(0,10),
        items: cotizacion.items.map(function(item) {
            return {
                productoId: item.productoId,
                varianteId: item.varianteId,
                cantidad: item.cantidad,
                precioUnitario: item.precioUnitario,
                descuento: item.descuento || 0,
                subtotal: item.subtotal
            };
        }),
        subtotal: cotizacion.subtotal,
        iva: cotizacion.iva,
        total: cotizacion.total,
        estado: 'Pendiente',
        observaciones: 'Pedido generado desde cotización ' + cotizacion.id,
        cotizacionOrigen: cotizacion.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        creadoPor: currentUser,
        vendedor: currentUser
    };
    PEDIDOS.push(pedido);
    guardarPedidosEnStorage();
    cotizacion.estado = 'Aprobada';
    guardarCotizacionesEnStorage();
    renderCotizaciones();
    renderPedidos();
    renderDashboardVentas();
    mostrarToast('Pedido ' + pedido.id + ' creado desde cotización ' + cotizacionId);
}

function imprimirCotizacion(cotizacionId) {
    var cotizacion = COTIZACIONES.find(function(c) { return c.id === cotizacionId; });
    if (!cotizacion) {
        mostrarToast('Cotización no encontrada');
        return;
    }
    var cliente = CLIENTES.find(function(c) { return c.id === cotizacion.clienteId; });
    var ventana = window.open('', '_blank');
    if (!ventana) {
        mostrarToast('Habilita las ventanas emergentes');
        return;
    }
    var html = '<html><head><title>Cotización ' + cotizacion.id + '</title>' +
        '<style>body{font-family:Arial,sans-serif;font-size:12px;margin:20px;}table{width:100%;border-collapse:collapse;margin:10px 0;}th,td{border:1px solid #000;padding:4px 8px;text-align:left;}th{background:#f0f0f0;}.header{text-align:center;margin-bottom:20px;}.total{font-weight:bold;}</style></head><body>';
    html += '<div class="header"><h1>MA&CE</h1><h2>Cotización</h2><p>Folio: ' + cotizacion.id + ' | Fecha: ' + cotizacion.fecha + ' | Vigencia: ' + cotizacion.vigencia + '</p>';
    html += '<p>Cliente: ' + (cliente ? cliente.nombre : 'N/A') + ' | Estado: ' + cotizacion.estado + '</p></div>';
    html += '<table><thead><tr><th>Producto</th><th>Variante</th><th>Cant.</th><th>Precio unit.</th><th>Desc.</th><th>Subtotal</th></tr></thead><tbody>';
    cotizacion.items.forEach(function(item) {
        var producto = buscarProducto(item.productoId);
        var variante = buscarVariante(item.productoId, item.varianteId);
        html += '<tr><td>' + (producto ? producto.nombre : 'N/A') + '</td><td>' + (variante ? variante.color || '' : '') + '</td><td>' + item.cantidad + '</td><td>' + formatearMoneda(item.precioUnitario) + '</td><td>' + (item.descuento || 0) + '%</td><td>' + formatearMoneda(item.subtotal) + '</td></tr>';
    });
    html += '</tbody></table>';
    html += '<div style="margin-top:16px;float:right;width:50%;"><p>Subtotal: ' + formatearMoneda(cotizacion.subtotal) + '</p><p>IVA (16%): ' + formatearMoneda(cotizacion.iva) + '</p><p class="total">Total: ' + formatearMoneda(cotizacion.total) + '</p>';
    html += '<p>Observaciones: ' + (cotizacion.observaciones || '') + '</p></div>';
    html += '</body></html>';
    ventana.document.write(html);
    ventana.document.close();
    ventana.print();
}

// ------------------------------------------------------------
// PEDIDOS - CRUD COMPLETO
// ------------------------------------------------------------
var PEDIDOS = [];
var contadorPedidos = 0;

function cargarPedidosDesdeStorage() {
    try {
        var data = localStorage.getItem('mace_pedidos');
        if (data) {
            PEDIDOS = JSON.parse(data);
        } else {
            PEDIDOS = [];
            guardarPedidosEnStorage();
        }
        var counter = localStorage.getItem('mace_contador_pedidos');
        if (counter) {
            contadorPedidos = parseInt(counter, 10);
        } else {
            contadorPedidos = 0;
            localStorage.setItem('mace_contador_pedidos', String(contadorPedidos));
        }
        window.PEDIDOS = PEDIDOS;
        return true;
    } catch (e) {
        console.error('Error al cargar pedidos:', e);
        PEDIDOS = [];
        contadorPedidos = 0;
        guardarPedidosEnStorage();
        return false;
    }
}

function guardarPedidosEnStorage() {
    try {
        localStorage.setItem('mace_pedidos', JSON.stringify(PEDIDOS));
        localStorage.setItem('mace_contador_pedidos', String(contadorPedidos));
        return true;
    } catch (e) {
        console.error('Error al guardar pedidos:', e);
        return false;
    }
}

function generarIdPedido() {
    contadorPedidos++;
    return 'PED-' + String(contadorPedidos).padStart(4, '0');
}

function renderPedidos() {
    var container = document.getElementById('ventasPedidosContainer');
    if (!container) {
        var ventasContainer = document.querySelector('.ventas-container');
        if (ventasContainer) {
            var pedDiv = document.createElement('div');
            pedDiv.id = 'ventasPedidosContainer';
            pedDiv.className = 'ventas-pedidos';
            pedDiv.style.marginBottom = '16px';
            ventasContainer.appendChild(pedDiv);
            container = pedDiv;
        } else {
            return;
        }
    }

    var html = '';
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">';
    html += '<h4 style="font-size:13px;font-weight:600;">📦 Pedidos</h4>';
    html += '<button class="btn btn-primary btn-sm" onclick="abrirModalPedido()">+ Nuevo pedido</button>';
    html += '</div>';

    if (PEDIDOS.length === 0) {
        html += '<div style="font-size:12px;color:var(--text-muted);padding:8px 0;">No hay pedidos registrados</div>';
    } else {
        html += '<div class="table-container">';
        html += '<table><thead><tr><th>Folio</th><th>Cliente</th><th>Fecha</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>';
        PEDIDOS.sort(function(a, b) { return (b.createdAt || b.fecha).localeCompare(a.createdAt || a.fecha); }).forEach(function(p) {
            var cliente = CLIENTES.find(function(c) { return c.id === p.clienteId; });
            var estadoClass = '';
            if (p.estado === 'Cancelado') estadoClass = 'pill-delinquent';
            else if (p.estado === 'Pendiente' || p.estado === 'Abierto') estadoClass = 'pill-prospect';
            else if (p.estado === 'Surtido') estadoClass = 'pill-active';
            else if (p.estado === 'Entregado') estadoClass = 'pill-active';
            else if (p.estado === 'En proceso') estadoClass = 'pill-vip';
            else estadoClass = 'pill-inactive';

            var acciones = '';
            if (p.estado !== 'Cancelado' && p.estado !== 'Entregado') {
                acciones += '<button class="btn-icon" onclick="editarPedido(\'' + p.id + '\')" title="Editar">✎</button> ';
                acciones += '<button class="btn-icon" onclick="cambiarEstadoPedido(\'' + p.id + '\',\'Surtido\')" title="Marcar surtido">✅</button> ';
                acciones += '<button class="btn-icon" onclick="cambiarEstadoPedido(\'' + p.id + '\',\'Entregado\')" title="Marcar entregado">🚚</button> ';
                acciones += '<button class="btn-icon" onclick="generarRemisionDesdePedido(\'' + p.id + '\')" title="Generar remisión">📝</button> ';
            }
            acciones += '<button class="btn-icon" onclick="imprimirPedido(\'' + p.id + '\')" title="Imprimir">🖶</button> ';
            if (p.estado !== 'Cancelado') {
                acciones += '<button class="btn-icon danger" onclick="cambiarEstadoPedido(\'' + p.id + '\',\'Cancelado\')" title="Cancelar">✕</button>';
            }

            html += '<tr>' +
                '<td><strong>' + p.id + '</strong></td>' +
                '<td>' + (cliente ? cliente.nombre : 'Cliente eliminado') + '</td>' +
                '<td>' + p.fecha + '</td>' +
                '<td>' + formatearMoneda(p.total) + '</td>' +
                '<td><span class="pill ' + estadoClass + '">' + p.estado + '</span></td>' +
                '<td>' + acciones + '</td>' +
                '</tr>';
        });
        html += '</tbody></table></div>';
    }

    container.innerHTML = html;
}

function abrirModalPedido(data) {
    data = data || {};
    var modal = document.getElementById('pedidoModal');
    if (!modal) {
        crearModalPedido();
        modal = document.getElementById('pedidoModal');
    }
    if (!modal) return;

    document.getElementById('pedidoModalTitle').textContent = data.id ? 'Editar pedido' : 'Nuevo pedido';
    document.getElementById('pedidoId').value = data.id || '';
    document.getElementById('pedidoCliente').value = data.clienteId || '';
    document.getElementById('pedidoFecha').value = data.fecha || new Date().toISOString().slice(0,10);
    document.getElementById('pedidoEstado').value = data.estado || 'Pendiente';
    document.getElementById('pedidoObservaciones').value = data.observaciones || '';
    document.getElementById('pedidoCotizacionOrigen').value = data.cotizacionOrigen || '';

    var itemsContainer = document.getElementById('pedidoItems');
    itemsContainer.innerHTML = '';
    if (data.items && data.items.length) {
        data.items.forEach(function(item) {
            agregarFilaPedido(item);
        });
    } else {
        agregarFilaPedido(null);
    }

    recalcularTotalesPedido();
    modal.classList.add('open');
}

function crearModalPedido() {
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'pedidoModal';
    overlay.innerHTML = '' +
        '<div class="modal" style="max-width:900px;max-height:90vh;overflow-y:auto;">' +
        '<div class="modal-header"><h3 id="pedidoModalTitle">Nuevo pedido</h3><button class="close-btn" onclick="cerrarModalPedido()">✕</button></div>' +
        '<div class="modal-body" style="padding:16px;">' +
        '<input type="hidden" id="pedidoId">' +
        '<div class="field-row-2" style="margin-bottom:12px;">' +
        '<div class="field"><label>Cliente</label><select id="pedidoCliente" style="width:100%;"><option value="">Seleccionar</option>' +
        CLIENTES.map(function(c) { return '<option value="' + c.id + '">' + c.nombre + ' (' + c.id + ')</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Fecha</label><input type="date" id="pedidoFecha"></div>' +
        '</div>' +
        '<div class="field-row-2" style="margin-bottom:12px;">' +
        '<div class="field"><label>Estado</label><select id="pedidoEstado"><option value="Pendiente">Pendiente</option><option value="Abierto">Abierto</option><option value="En proceso">En proceso</option><option value="Surtido">Surtido</option><option value="Entregado">Entregado</option><option value="Cancelado">Cancelado</option></select></div>' +
        '<div class="field"><label>Cotización origen</label><input type="text" id="pedidoCotizacionOrigen" placeholder="COT-0001"></div>' +
        '</div>' +
        '<div style="margin:12px 0;border-top:1px solid var(--border-light);padding-top:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<span style="font-weight:600;font-size:13px;">Productos</span>' +
        '<button class="btn btn-sm" onclick="agregarFilaPedido(null)">+ Agregar producto</button>' +
        '</div>' +
        '<div id="pedidoItems"></div>' +
        '</div>' +
        '<div style="margin-top:12px;text-align:right;font-weight:500;">' +
        '<span>Subtotal: <span id="pedidoSubtotal">$0.00</span> | </span>' +
        '<span>IVA (16%): <span id="pedidoIva">$0.00</span> | </span>' +
        '<span style="font-size:16px;color:var(--accent);">Total: <span id="pedidoTotal">$0.00</span></span>' +
        '</div>' +
        '<div class="field" style="margin-top:8px;"><label>Observaciones</label><textarea id="pedidoObservaciones" rows="2"></textarea></div>' +
        '</div>' +
        '<div class="modal-footer">' +
        '<button class="btn" onclick="cerrarModalPedido()">Cancelar</button>' +
        '<button class="btn btn-primary" onclick="guardarPedido()">Guardar pedido</button>' +
        '</div>' +
        '</div>';
    document.body.appendChild(overlay);

    overlay.addEventListener('click', function(e) {
        if (e.target === this) cerrarModalPedido();
    });
}

function cerrarModalPedido() {
    var modal = document.getElementById('pedidoModal');
    if (modal) modal.classList.remove('open');
}

function agregarFilaPedido(data) {
    data = data || {};
    var container = document.getElementById('pedidoItems');
    var row = document.createElement('div');
    row.className = 'variant-form-row';
    row.style.gridTemplateColumns = '1fr 1fr 0.8fr 0.8fr 0.8fr auto';
    row.innerHTML = '' +
        '<div class="field"><label>Producto</label><select class="pedido-producto" style="width:100%;"><option value="">Seleccionar</option>' +
        PRODUCTOS.map(function(p) { return '<option value="' + p.id + '">' + p.nombre + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>Variante</label><select class="pedido-variante" style="width:100%;"><option value="">Seleccionar</option></select></div>' +
        '<div class="field"><label>Cantidad</label><input type="number" class="pedido-cantidad" min="1" value="' + (data.cantidad || 1) + '"></div>' +
        '<div class="field"><label>Precio unit.</label><input type="number" class="pedido-precio" step="0.01" value="' + (data.precioUnitario || 0) + '"></div>' +
        '<div class="field"><label>Descuento %</label><input type="number" class="pedido-descuento" min="0" max="100" step="0.5" value="' + (data.descuento || 0) + '"></div>' +
        '<button class="btn-icon danger" onclick="this.closest(\'.variant-form-row\').remove();recalcularTotalesPedido();">✕</button>';

    container.appendChild(row);

    var productoSelect = row.querySelector('.pedido-producto');
    var varianteSelect = row.querySelector('.pedido-variante');
    productoSelect.addEventListener('change', function() {
        var producto = PRODUCTOS.find(function(p) { return p.id === this.value; });
        varianteSelect.innerHTML = '<option value="">Seleccionar</option>';
        if (producto) {
            producto.variantes.forEach(function(v) {
                varianteSelect.innerHTML += '<option value="' + v.id + '" data-precio="' + (v.precio || 0) + '">' + (v.color || 'Sin color') + ' - ' + (v.ancho || '') + 'cm - ' + (v.metraje || '') + 'm</option>';
            });
        }
        if (data.varianteId) {
            varianteSelect.value = data.varianteId;
        }
        actualizarPrecioVariantePedido(row);
    });

    varianteSelect.addEventListener('change', function() {
        actualizarPrecioVariantePedido(row);
    });

    row.querySelectorAll('.pedido-cantidad, .pedido-precio, .pedido-descuento').forEach(function(input) {
        input.addEventListener('input', function() { recalcularTotalesPedido(); });
    });

    if (data.productoId) {
        productoSelect.value = data.productoId;
        productoSelect.dispatchEvent(new Event('change'));
        setTimeout(function() {
            varianteSelect.value = data.varianteId || '';
            row.querySelector('.pedido-cantidad').value = data.cantidad || 1;
            row.querySelector('.pedido-precio').value = data.precioUnitario || 0;
            row.querySelector('.pedido-descuento').value = data.descuento || 0;
            recalcularTotalesPedido();
        }, 100);
    }
}

function actualizarPrecioVariantePedido(row) {
    var varianteSelect = row.querySelector('.pedido-variante');
    var selectedOption = varianteSelect.options[varianteSelect.selectedIndex];
    var precioInput = row.querySelector('.pedido-precio');
    if (selectedOption && selectedOption.dataset.precio) {
        var precio = parseFloat(selectedOption.dataset.precio) || 0;
        if (precioInput.value === '' || parseFloat(precioInput.value) === 0) {
            precioInput.value = precio;
        }
    }
    recalcularTotalesPedido();
}

function recalcularTotalesPedido() {
    var rows = document.querySelectorAll('#pedidoItems .variant-form-row');
    var subtotal = 0;
    rows.forEach(function(row) {
        var cantidad = parseFloat(row.querySelector('.pedido-cantidad').value) || 0;
        var precio = parseFloat(row.querySelector('.pedido-precio').value) || 0;
        var descuento = parseFloat(row.querySelector('.pedido-descuento').value) || 0;
        var totalItem = cantidad * precio * (1 - descuento / 100);
        subtotal += totalItem;
    });
    var iva = subtotal * 0.16;
    var total = subtotal + iva;

    document.getElementById('pedidoSubtotal').textContent = formatearMoneda(subtotal);
    document.getElementById('pedidoIva').textContent = formatearMoneda(iva);
    document.getElementById('pedidoTotal').textContent = formatearMoneda(total);
}

function guardarPedido() {
    var id = document.getElementById('pedidoId').value;
    var clienteId = document.getElementById('pedidoCliente').value;
    var fecha = document.getElementById('pedidoFecha').value;
    var estado = document.getElementById('pedidoEstado').value;
    var observaciones = document.getElementById('pedidoObservaciones').value;
    var cotizacionOrigen = document.getElementById('pedidoCotizacionOrigen').value;

    if (!clienteId) {
        mostrarToast('Selecciona un cliente');
        return;
    }
    if (!fecha) {
        mostrarToast('Selecciona una fecha');
        return;
    }

    var rows = document.querySelectorAll('#pedidoItems .variant-form-row');
    var items = [];
    var subtotal = 0;
    rows.forEach(function(row) {
        var productoId = row.querySelector('.pedido-producto').value;
        var varianteId = row.querySelector('.pedido-variante').value;
        var cantidad = parseFloat(row.querySelector('.pedido-cantidad').value) || 0;
        var precio = parseFloat(row.querySelector('.pedido-precio').value) || 0;
        var descuento = parseFloat(row.querySelector('.pedido-descuento').value) || 0;
        if (productoId && varianteId && cantidad > 0) {
            var variante = buscarVariante(productoId, varianteId);
            if (estado !== 'Cancelado' && variante && variante.inventario.disponible < cantidad) {
                mostrarToast('Stock insuficiente para el producto seleccionado (disponible: ' + variante.inventario.disponible + ')');
                return;
            }
            var totalItem = cantidad * precio * (1 - descuento / 100);
            subtotal += totalItem;
            items.push({ productoId: productoId, varianteId: varianteId, cantidad: cantidad, precioUnitario: precio, descuento: descuento, subtotal: totalItem });
        }
    });

    if (items.length === 0) {
        mostrarToast('Agrega al menos un producto');
        return;
    }

    var iva = subtotal * 0.16;
    var total = subtotal + iva;

    var cliente = CLIENTES.find(function(c) { return c.id === clienteId; });
    var vendedor = cliente ? cliente.vendedor : currentUser;

    if (id) {
        var pedido = PEDIDOS.find(function(p) { return p.id === id; });
        if (pedido) {
            if (pedido.estado !== 'Surtido' && estado === 'Surtido') {
                items.forEach(function(item) {
                    var variante = buscarVariante(item.productoId, item.varianteId);
                    if (variante) {
                        variante.inventario.disponible -= item.cantidad;
                        variante.inventario.comprometido += item.cantidad;
                        variante.historial.unshift({
                            fecha: new Date().toISOString(),
                            tipo: 'Pedido surtido',
                            cantidad: -item.cantidad,
                            usuario: currentUser,
                            nota: 'Pedido ' + id + ' - Cliente: ' + (cliente ? cliente.nombre : '')
                        });
                    }
                });
                guardarProductosEnStorage();
                if (cliente) {
                    cliente.volumenCompras = (cliente.volumenCompras || 0) + total;
                    cliente.numPedidos = (cliente.numPedidos || 0) + 1;
                    cliente.ultimaActualizacion = new Date().toISOString().slice(0,10);
                    guardarClientesEnStorage();
                }
            }
            pedido.clienteId = clienteId;
            pedido.fecha = fecha;
            pedido.estado = estado;
            pedido.observaciones = observaciones;
            pedido.cotizacionOrigen = cotizacionOrigen;
            pedido.items = items;
            pedido.subtotal = subtotal;
            pedido.iva = iva;
            pedido.total = total;
            pedido.updatedAt = new Date().toISOString();
            pedido.vendedor = vendedor;
            mostrarToast('Pedido actualizado');
        }
    } else {
        var nuevoPedido = {
            id: generarIdPedido(),
            clienteId: clienteId,
            fecha: fecha,
            items: items,
            subtotal: subtotal,
            iva: iva,
            total: total,
            estado: estado,
            observaciones: observaciones,
            cotizacionOrigen: cotizacionOrigen,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            creadoPor: currentUser,
            vendedor: vendedor
        };
        PEDIDOS.push(nuevoPedido);
        mostrarToast('Pedido creado: ' + nuevoPedido.id);
        if (estado === 'Surtido') {
            items.forEach(function(item) {
                var variante = buscarVariante(item.productoId, item.varianteId);
                if (variante) {
                    variante.inventario.disponible -= item.cantidad;
                    variante.inventario.comprometido += item.cantidad;
                    variante.historial.unshift({
                        fecha: new Date().toISOString(),
                        tipo: 'Pedido surtido',
                        cantidad: -item.cantidad,
                        usuario: currentUser,
                        nota: 'Pedido ' + nuevoPedido.id + ' - Cliente: ' + (cliente ? cliente.nombre : '')
                    });
                }
            });
            guardarProductosEnStorage();
            if (cliente) {
                cliente.volumenCompras = (cliente.volumenCompras || 0) + total;
                cliente.numPedidos = (cliente.numPedidos || 0) + 1;
                cliente.ultimaActualizacion = new Date().toISOString().slice(0,10);
                guardarClientesEnStorage();
            }
        }
    }

    guardarPedidosEnStorage();
    cerrarModalPedido();
    renderPedidos();
    renderDashboardVentas();
}

function editarPedido(pedidoId) {
    var pedido = PEDIDOS.find(function(p) { return p.id === pedidoId; });
    if (!pedido) {
        mostrarToast('Pedido no encontrado');
        return;
    }
    abrirModalPedido(pedido);
}

function cambiarEstadoPedido(pedidoId, nuevoEstado) {
    var pedido = PEDIDOS.find(function(p) { return p.id === pedidoId; });
    if (!pedido) {
        mostrarToast('Pedido no encontrado');
        return;
    }
    if (pedido.estado === nuevoEstado) {
        mostrarToast('El pedido ya está en ese estado');
        return;
    }
    if (nuevoEstado === 'Cancelado' && !confirm('¿Cancelar el pedido ' + pedidoId + '? Esta acción no se puede deshacer.')) {
        return;
    }
    pedido.estado = nuevoEstado;
    pedido.updatedAt = new Date().toISOString();
    guardarPedidosEnStorage();
    renderPedidos();
    renderDashboardVentas();
    mostrarToast('Pedido ' + pedidoId + ' actualizado a ' + nuevoEstado);
}

function imprimirPedido(pedidoId) {
    var pedido = PEDIDOS.find(function(p) { return p.id === pedidoId; });
    if (!pedido) {
        mostrarToast('Pedido no encontrado');
        return;
    }
    var cliente = CLIENTES.find(function(c) { return c.id === pedido.clienteId; });
    var ventana = window.open('', '_blank');
    if (!ventana) {
        mostrarToast('Habilita las ventanas emergentes');
        return;
    }
    var html = '<html><head><title>Pedido ' + pedido.id + '</title>' +
        '<style>body{font-family:Arial,sans-serif;font-size:12px;margin:20px;}table{width:100%;border-collapse:collapse;margin:10px 0;}th,td{border:1px solid #000;padding:4px 8px;text-align:left;}th{background:#f0f0f0;}.header{text-align:center;margin-bottom:20px;}.total{font-weight:bold;}</style></head><body>';
    html += '<div class="header"><h1>MA&CE</h1><h2>Pedido</h2><p>Folio: ' + pedido.id + ' | Fecha: ' + pedido.fecha + ' | Estado: ' + pedido.estado + '</p>';
    html += '<p>Cliente: ' + (cliente ? cliente.nombre : 'N/A') + '</p></div>';
    html += '<table><thead><tr><th>Producto</th><th>Variante</th><th>Cant.</th><th>Precio unit.</th><th>Desc.</th><th>Subtotal</th></tr></thead><tbody>';
    pedido.items.forEach(function(item) {
        var producto = buscarProducto(item.productoId);
        var variante = buscarVariante(item.productoId, item.varianteId);
        html += '<tr><td>' + (producto ? producto.nombre : 'N/A') + '</td><td>' + (variante ? variante.color || '' : '') + '</td><td>' + item.cantidad + '</td><td>' + formatearMoneda(item.precioUnitario) + '</td><td>' + (item.descuento || 0) + '%</td><td>' + formatearMoneda(item.subtotal) + '</td></tr>';
    });
    html += '</tbody></table>';
    html += '<div style="margin-top:16px;float:right;width:50%;"><p>Subtotal: ' + formatearMoneda(pedido.subtotal) + '</p><p>IVA (16%): ' + formatearMoneda(pedido.iva) + '</p><p class="total">Total: ' + formatearMoneda(pedido.total) + '</p>';
    html += '<p>Observaciones: ' + (pedido.observaciones || '') + '</p></div>';
    html += '</body></html>';
    ventana.document.write(html);
    ventana.document.close();
    ventana.print();
}

function generarRemisionDesdePedido(pedidoId) {
    var pedido = PEDIDOS.find(function(p) { return p.id === pedidoId; });
    if (!pedido) {
        mostrarToast('Pedido no encontrado');
        return;
    }
    if (pedido.estado === 'Cancelado') {
        mostrarToast('No se puede generar remisión de un pedido cancelado');
        return;
    }
    var cliente = CLIENTES.find(function(c) { return c.id === pedido.clienteId; });
    if (!cliente) {
        mostrarToast('Cliente no encontrado');
        return;
    }
    var folio = 'REM-' + String(contadorRemisiones + 1).padStart(4, '0');
    var fecha = new Date().toISOString().slice(0,10);

    var nota = {
        nota_de_venta: {
            encabezado: {
                empresa: 'NOTA DE VENTA',
                direccion: '20 de noviembre No 516, Fracc San Fernando, Encarnación de Díaz, Jalisco, CP 47270',
                contacto: {
                    tel: cliente.celular || null,
                    email: cliente.correo || null,
                    direccion_cliente: (cliente.domicilio.calle + ' ' + (cliente.domicilio.noExt || '') + ', ' + cliente.domicilio.colonia + ', ' + cliente.domicilio.ciudadMunicipio + ', ' + cliente.domicilio.estado) || null
                },
                detalles: {
                    fecha: fecha,
                    folio: folio,
                    no_de_pedido: pedido.id
                }
            },
            articulos: pedido.items.map(function(item) {
                var producto = buscarProducto(item.productoId);
                var variante = buscarVariante(item.productoId, item.varianteId);
                return {
                    articulo: producto ? producto.nombre : 'Producto',
                    color: variante ? variante.color : '',
                    ancho: variante ? variante.ancho : '',
                    metraje: variante ? variante.metraje : '',
                    composicion: variante ? variante.composicion : '',
                    precio_unitario: item.precioUnitario,
                    cantidad: item.cantidad,
                    total: item.subtotal
                };
            }),
            resumen: {
                total_piezas: pedido.items.reduce(function(acc, it) { return acc + it.cantidad; }, 0),
                nota: 'Remisión generada desde el pedido ' + pedido.id,
                subtotal: formatearMoneda(pedido.subtotal || 0),
                metodo_de_pago: null,
                paqueteria: cliente.paqueteriaPreferencia || 'ESTAFETA',
                total_letras: 'Cero pesos mexicanos',
                total: formatearMoneda(pedido.total || 0)
            }
        },
        panel_lateral: {
            general: {
                no_de_nota: folio,
                estado: null,
                fecha: fecha,
                cliente: cliente.nombre,
                no_de_pedido: pedido.id,
                atendio: currentUser ? USERS_DB[currentUser]?.nombre : null,
                elaboro: currentUser ? USERS_DB[currentUser]?.nombre : null
            },
            registro_manual: {
                cobro_paqueteria: null,
                descuento_porcentaje: 0,
                metodo_de_pago: null,
                nota: 'Remisión desde pedido ' + pedido.id,
                nombre_paqueteria: cliente.paqueteriaPreferencia || 'ESTAFETA'
            },
            datos_del_cliente: {
                nivel_de_precio: cliente.nivelPrecio || null,
                nom_comercial: cliente.nombreComercial || null,
                vendedor_asignado: cliente.vendedor || null,
                comportamiento: cliente.comportamiento || null,
                condicion_de_pago: cliente.condicionesPago || null,
                forma_de_entrega: cliente.paqueteriaPreferencia || null,
                tel: cliente.celular || null,
                email: cliente.correo || null,
                direccion: (cliente.domicilio.calle + ' ' + (cliente.domicilio.noExt || '') + ', ' + cliente.domicilio.colonia + ', ' + cliente.domicilio.ciudadMunicipio + ', ' + cliente.domicilio.estado) || null,
                notas: cliente.comentarios || null
            },
            totales_categoria: {
                vestidos: '$0.00',
                accesorios: '$0.00'
            }
        }
    };

    REMISIONES.push(nota);
    contadorRemisiones++;
    guardarRemisionesEnStorage();
    mostrarToast('Nota de remisión generada: ' + folio);
}

// ------------------------------------------------------------
// SURTIDO, ENTREGAS Y FACTURACIÓN
// ------------------------------------------------------------
function renderSurtidos() {
    var container = document.getElementById('ventasSurtidosContainer');
    if (!container) {
        var ventasContainer = document.querySelector('.ventas-container');
        if (ventasContainer) {
            var surDiv = document.createElement('div');
            surDiv.id = 'ventasSurtidosContainer';
            surDiv.className = 'ventas-surtidos';
            surDiv.style.marginBottom = '16px';
            ventasContainer.appendChild(surDiv);
            container = surDiv;
        } else {
            return;
        }
    }

    var pedidosSurtir = PEDIDOS.filter(function(p) { return p.estado === 'Pendiente' || p.estado === 'Abierto' || p.estado === 'En proceso'; });

    var html = '';
    html += '<h4 style="font-size:13px;font-weight:600;margin-bottom:8px;">📦 Surtido de pedidos</h4>';
    if (pedidosSurtir.length === 0) {
        html += '<div style="font-size:12px;color:var(--text-muted);padding:8px 0;">No hay pedidos pendientes de surtir</div>';
    } else {
        html += '<div class="table-container">';
        html += '<table><thead><tr><th>Pedido</th><th>Cliente</th><th>Productos</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>';
        pedidosSurtir.forEach(function(p) {
            var cliente = CLIENTES.find(function(c) { return c.id === p.clienteId; });
            var totalPiezas = p.items.reduce(function(s, it) { return s + it.cantidad; }, 0);
            html += '<tr><td><strong>' + p.id + '</strong></td><td>' + (cliente ? cliente.nombre : 'N/A') + '</td><td>' + totalPiezas + ' piezas</td><td><span class="pill pill-prospect">' + p.estado + '</span></td>';
            html += '<td><button class="btn btn-sm" onclick="cambiarEstadoPedido(\'' + p.id + '\',\'En proceso\')">Iniciar</button> ';
            html += '<button class="btn btn-sm btn-primary" onclick="cambiarEstadoPedido(\'' + p.id + '\',\'Surtido\')">Surtir</button></td></tr>';
        });
        html += '</tbody></table></div>';
    }

    container.innerHTML = html;
}

function renderEntregas() {
    var container = document.getElementById('ventasEntregasContainer');
    if (!container) {
        var ventasContainer = document.querySelector('.ventas-container');
        if (ventasContainer) {
            var entDiv = document.createElement('div');
            entDiv.id = 'ventasEntregasContainer';
            entDiv.className = 'ventas-entregas';
            entDiv.style.marginBottom = '16px';
            ventasContainer.appendChild(entDiv);
            container = entDiv;
        } else {
            return;
        }
    }

    var pedidosEntregar = PEDIDOS.filter(function(p) { return p.estado === 'Surtido'; });

    var html = '';
    html += '<h4 style="font-size:13px;font-weight:600;margin-bottom:8px;">🚚 Entregas pendientes</h4>';
    if (pedidosEntregar.length === 0) {
        html += '<div style="font-size:12px;color:var(--text-muted);padding:8px 0;">No hay pedidos listos para entregar</div>';
    } else {
        html += '<div class="table-container">';
        html += '<table><thead><tr><th>Pedido</th><th>Cliente</th><th>Dirección</th><th>Acciones</th></tr></thead><tbody>';
        pedidosEntregar.forEach(function(p) {
            var cliente = CLIENTES.find(function(c) { return c.id === p.clienteId; });
            var direccion = cliente ? direccionCorta(cliente.domicilio) : 'N/A';
            html += '<tr><td><strong>' + p.id + '</strong></td><td>' + (cliente ? cliente.nombre : 'N/A') + '</td><td>' + direccion + '</td>';
            html += '<td><button class="btn btn-sm btn-primary" onclick="cambiarEstadoPedido(\'' + p.id + '\',\'Entregado\')">Marcar entregado</button></td></tr>';
        });
        html += '</tbody></table></div>';
    }

    container.innerHTML = html;
}

function renderFacturas() {
    var container = document.getElementById('ventasFacturasContainer');
    if (!container) {
        var ventasContainer = document.querySelector('.ventas-container');
        if (ventasContainer) {
            var facDiv = document.createElement('div');
            facDiv.id = 'ventasFacturasContainer';
            facDiv.className = 'ventas-facturas';
            facDiv.style.marginBottom = '16px';
            ventasContainer.appendChild(facDiv);
            container = facDiv;
        } else {
            return;
        }
    }

    var pedidosFacturar = PEDIDOS.filter(function(p) { return p.estado === 'Entregado' || p.estado === 'Surtido'; });
    var facturas = FACTURAS || [];

    var html = '';
    html += '<h4 style="font-size:13px;font-weight:600;margin-bottom:8px;">🧾 Facturación</h4>';
    html += '<div style="background:var(--bg-toolbar);border:1px solid var(--border-light);padding:12px;border-radius:var(--radius);font-size:12px;">';
    html += '<p><strong>Estado:</strong> Módulo de facturación en preparación. Próximamente integración con CFDI.</p>';
    html += '<p><strong>Pedidos pendientes de facturar:</strong> ' + pedidosFacturar.length + '</p>';
    if (pedidosFacturar.length > 0) {
        html += '<div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;">';
        pedidosFacturar.slice(0, 5).forEach(function(p) {
            var cliente = CLIENTES.find(function(c) { return c.id === p.clienteId; });
            html += '<span style="background:var(--bg-surface);border:1px solid var(--border-light);padding:2px 10px;border-radius:12px;font-size:11px;">' + p.id + ' - ' + (cliente ? cliente.nombre : 'N/A') + ' - ' + formatearMoneda(p.total) + '</span>';
        });
        if (pedidosFacturar.length > 5) {
            html += '<span style="font-size:11px;color:var(--text-muted);">+' + (pedidosFacturar.length - 5) + ' más</span>';
        }
        html += '</div>';
    }
    html += '</div>';

    container.innerHTML = html;
}

// ------------------------------------------------------------
// FUNCIONES EXISTENTES DEL MÓDULO DE VENTAS
// ------------------------------------------------------------
function cargarClientesVentas() {
    var select = document.getElementById('ventasClienteSelect');
    if (!select) return;
    var lista = clientesVisibles();
    select.innerHTML = '<option value="">Seleccionar cliente</option>';
    lista.forEach(function(c) {
        var opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.nombre + ' (' + c.id + ')';
        select.appendChild(opt);
    });
    if (window._ventasClienteSeleccionado) {
        select.value = window._ventasClienteSeleccionado;
    }
    actualizarPreciosVentas();
}

function actualizarPreciosVentas() {
    var clienteId = document.getElementById('ventasClienteSelect').value;
    var cliente = CLIENTES.find(c => c.id === clienteId);
    var infoDiv = document.getElementById('ventasClienteInfo');
    if (!cliente) {
        infoDiv.style.display = 'none';
        window._ventasClienteSeleccionado = null;
        actualizarCarritoVentas();
        return;
    }
    window._ventasClienteSeleccionado = clienteId;
    var tipo = cliente.nivelPrecio || 'Público';
    var esMayorista = (tipo === 'Mayorista' || tipo === 'Distribuidor');
    infoDiv.style.display = 'block';
    document.getElementById('ventasClienteNombre').textContent = cliente.nombre;
    document.getElementById('ventasClienteTipo').textContent = tipo;
    document.getElementById('ventasClientePrecio').textContent = esMayorista ? 'Mayorista' : 'Menudeo';
    actualizarCarritoVentas();
}

function buscarProductosVentas() {
    var query = document.getElementById('ventasProductoBusqueda').value.trim();
    var resultadosDiv = document.getElementById('ventasProductosResultados');
    if (!query) {
        resultadosDiv.style.display = 'none';
        return;
    }
    var productosEncontrados = [];
    PRODUCTOS.forEach(function(p) {
        p.variantes.forEach(function(v) {
            var texto = (p.nombre + ' ' + v.color + ' ' + v.ancho + ' ' + v.metraje + ' ' + v.sku).toLowerCase();
            if (texto.indexOf(query.toLowerCase()) !== -1) {
                productosEncontrados.push({ producto: p, variante: v });
            }
        });
    });
    resultadosDiv.innerHTML = '';
    if (productosEncontrados.length === 0) {
        resultadosDiv.innerHTML = '<div style="padding:8px; color:var(--text-muted);">No se encontraron productos</div>';
    } else {
        productosEncontrados.forEach(function(item) {
            var nombre = item.producto.nombre;
            var atributos = (item.variante.color ? 'Color: ' + item.variante.color : '') +
                            (item.variante.ancho ? ' Ancho: ' + item.variante.ancho + 'cm' : '') +
                            (item.variante.metraje ? ' Metraje: ' + item.variante.metraje + 'm' : '') +
                            (item.variante.composicion ? ' Comp: ' + item.variante.composicion : '');
            var precio = obtenerPrecioVenta(item.variante);
            var stock = item.variante.inventario.disponible;
            var div = document.createElement('div');
            div.className = 'result-item';
            div.innerHTML = '<div class="info"><strong>' + nombre + '</strong>' +
                (atributos ? ' <span style="font-size:11px;">(' + atributos + ')</span>' : '') +
                '<span class="sku"> SKU: ' + item.variante.sku + '</span></div>' +
                '<div class="actions"><span class="price">' + formatearMoneda(precio) + '</span>' +
                '<span class="stock">Stock: ' + stock + '</span>' +
                '<button class="btn btn-sm btn-primary" onclick="agregarAlCarritoVenta(\'' + item.producto.id + '\',\'' + item.variante.id + '\')">Agregar</button></div>';
            resultadosDiv.appendChild(div);
        });
    }
    resultadosDiv.style.display = 'block';
}

function obtenerPrecioVenta(variante) {
    var clienteId = document.getElementById('ventasClienteSelect').value;
    var cliente = CLIENTES.find(c => c.id === clienteId);
    var tipo = cliente ? (cliente.nivelPrecio || 'Público') : 'Público';
    var esMayorista = (tipo === 'Mayorista' || tipo === 'Distribuidor');
    var precioBase = variante.precio || 0;
    if (precioBase === 0) precioBase = 100;
    if (esMayorista) {
        return precioBase * 0.8;
    }
    return precioBase;
}

function agregarAlCarritoVenta(productoId, varianteId) {
    var producto = buscarProducto(productoId);
    var variante = buscarVariante(productoId, varianteId);
    if (!producto || !variante) {
        mostrarToast('Producto no encontrado');
        return;
    }
    var precioUnitario = obtenerPrecioVenta(variante);
    var stock = variante.inventario.disponible;
    if (stock <= 0) {
        mostrarToast('No hay stock disponible de este producto');
        return;
    }
    var existente = carritoVentas.find(item => item.productoId === productoId && item.varianteId === varianteId);
    if (existente) {
        if (existente.cantidad + 1 > stock) {
            mostrarToast('No hay suficiente stock');
            return;
        }
        existente.cantidad += 1;
        existente.subtotal = existente.cantidad * existente.precioUnitario;
    } else {
        carritoVentas.push({
            productoId: productoId,
            varianteId: varianteId,
            cantidad: 1,
            precioUnitario: precioUnitario,
            subtotal: precioUnitario,
            nombreProducto: producto.nombre,
            nombreVariante: (variante.color ? 'Color: ' + variante.color : '') +
                            (variante.ancho ? ' Ancho: ' + variante.ancho + 'cm' : '') +
                            (variante.metraje ? ' Metraje: ' + variante.metraje + 'm' : '') +
                            (variante.composicion ? ' Comp: ' + variante.composicion : '')
        });
    }
    actualizarCarritoVentas();
    document.getElementById('ventasProductosResultados').style.display = 'none';
    mostrarToast('Producto agregado al carrito');
}

function eliminarDelCarritoVenta(index) {
    carritoVentas.splice(index, 1);
    actualizarCarritoVentas();
}

function limpiarCarritoVentas() {
    carritoVentas = [];
    actualizarCarritoVentas();
}

function actualizarCarritoVentas() {
    var tbody = document.getElementById('ventasCarritoBody');
    if (!tbody) return;
    if (carritoVentas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:12px;">Carrito vacío</td></tr>';
        document.getElementById('ventasSubtotal').textContent = '$0.00';
        document.getElementById('ventasDescuento').textContent = '$0.00';
        document.getElementById('ventasTotal').textContent = '$0.00';
        return;
    }
    var html = '';
    carritoVentas.forEach(function(item, index) {
        html += '<tr>' +
            '<td>' + item.nombreProducto + '</td>' +
            '<td>' + item.nombreVariante + '</td>' +
            '<td><input type="number" min="1" value="' + item.cantidad + '" style="width:60px; padding:2px 4px;" onchange="cambiarCantidadCarritoVenta(' + index + ', this.value)"></td>' +
            '<td>' + formatearMoneda(item.precioUnitario) + '</td>' +
            '<td>' + formatearMoneda(item.subtotal) + '</td>' +
            '<td><button class="btn-icon danger" onclick="eliminarDelCarritoVenta(' + index + ')">✕</button></td>' +
            '</tr>';
    });
    tbody.innerHTML = html;
    calcularTotalesVentas();
}

function cambiarCantidadCarritoVenta(index, nuevaCantidad) {
    var cantidad = parseInt(nuevaCantidad, 10);
    if (isNaN(cantidad) || cantidad < 1) {
        mostrarToast('Cantidad inválida');
        return;
    }
    var item = carritoVentas[index];
    if (!item) return;
    var variante = buscarVariante(item.productoId, item.varianteId);
    if (variante && cantidad > variante.inventario.disponible) {
        mostrarToast('Stock insuficiente');
        return;
    }
    item.cantidad = cantidad;
    item.subtotal = cantidad * item.precioUnitario;
    actualizarCarritoVentas();
}

function calcularTotalesVentas() {
    var subtotal = carritoVentas.reduce(function(acc, item) { return acc + item.subtotal; }, 0);
    var clienteId = document.getElementById('ventasClienteSelect').value;
    var cliente = CLIENTES.find(c => c.id === clienteId);
    var tipo = cliente ? (cliente.nivelPrecio || 'Público') : 'Público';
    var esMayorista = (tipo === 'Mayorista' || tipo === 'Distribuidor');
    var descuento = esMayorista ? subtotal * 0.2 : 0;
    var total = subtotal - descuento;
    document.getElementById('ventasSubtotal').textContent = formatearMoneda(subtotal);
    document.getElementById('ventasDescuento').textContent = formatearMoneda(descuento);
    document.getElementById('ventasTotal').textContent = formatearMoneda(total);
}

function realizarVenta() {
    if (carritoVentas.length === 0) {
        mostrarToast('El carrito está vacío');
        return;
    }
    var clienteId = document.getElementById('ventasClienteSelect').value;
    if (!clienteId) {
        mostrarToast('Selecciona un cliente');
        return;
    }
    var cliente = CLIENTES.find(c => c.id === clienteId);
    if (!cliente) {
        mostrarToast('Cliente no encontrado');
        return;
    }
    var metodoPago = document.getElementById('ventasMetodoPago').value;
    if (!metodoPago) {
        mostrarToast('Selecciona un método de pago');
        return;
    }
    for (var i = 0; i < carritoVentas.length; i++) {
        var item = carritoVentas[i];
        var variante = buscarVariante(item.productoId, item.varianteId);
        if (!variante) {
            mostrarToast('Producto no encontrado en inventario');
            return;
        }
        if (variante.inventario.disponible < item.cantidad) {
            mostrarToast('Stock insuficiente para ' + item.nombreProducto + ' (disponible: ' + variante.inventario.disponible + ')');
            return;
        }
    }
    var subtotal = carritoVentas.reduce(function(acc, it) { return acc + it.subtotal; }, 0);
    var tipo = cliente.nivelPrecio || 'Público';
    var esMayorista = (tipo === 'Mayorista' || tipo === 'Distribuidor');
    var descuento = esMayorista ? subtotal * 0.2 : 0;
    var total = subtotal - descuento;
    var venta = {
        id: 'VT-' + String(contadorVentas + 1).padStart(4, '0'),
        clienteId: clienteId,
        fecha: new Date().toISOString().slice(0,10),
        total: total,
        items: carritoVentas.map(function(item) {
            return {
                productoId: item.productoId,
                varianteId: item.varianteId,
                cantidad: item.cantidad,
                precioUnitario: item.precioUnitario,
                subtotal: item.subtotal
            };
        }),
        descuento: descuento,
        tipoCliente: tipo,
        vendedor: currentUser,
        metodoPago: metodoPago,
        estado: 'activa',
        createdAt: new Date().toISOString()
    };
    VENTAS.push(venta);
    contadorVentas += 1;
    guardarVentasEnStorage();
    carritoVentas.forEach(function(item) {
        var variante = buscarVariante(item.productoId, item.varianteId);
        if (variante) {
            variante.inventario.disponible -= item.cantidad;
            variante.historial.unshift({
                fecha: new Date().toISOString(),
                tipo: 'Venta realizada',
                cantidad: -item.cantidad,
                usuario: currentUser,
                nota: 'Venta ' + venta.id + ' - Cliente: ' + cliente.nombre
            });
        }
    });
    guardarProductosEnStorage();
    cliente.volumenCompras = (cliente.volumenCompras || 0) + total;
    cliente.numPedidos = (cliente.numPedidos || 0) + 1;
    if (metodoPago === 'Crédito') {
        cliente.saldoPendiente = (cliente.saldoPendiente || 0) + total;
    }
    cliente.ultimaActualizacion = new Date().toISOString().slice(0,10);
    guardarClientesEnStorage();
    limpiarCarritoVentas();
    document.getElementById('ventasMetodoPago').value = '';
    cargarHistorialVentas();
    renderDashboardVentas();
    renderPedidos();
    mostrarToast('Venta ' + venta.id + ' realizada con éxito');
    imprimirVenta(venta.id);
}

function cancelarVenta(ventaId) {
    if (!hasPermission(currentUser, 'cancelarVentas')) {
        mostrarToast('No tienes permiso para cancelar ventas. Contacta a tu supervisor.');
        return;
    }
    var venta = VENTAS.find(v => v.id === ventaId);
    if (!venta) {
        mostrarToast('Venta no encontrada');
        return;
    }
    if (venta.estado === 'cancelada') {
        mostrarToast('Esta venta ya fue cancelada');
        return;
    }
    if (!confirm('¿Cancelar la venta ' + venta.id + ' por $' + venta.total.toFixed(2) + '? Esta acción revertirá el stock y no se puede deshacer.')) {
        return;
    }

    venta.items.forEach(function(item) {
        var variante = buscarVariante(item.productoId, item.varianteId);
        if (variante) {
            variante.inventario.disponible += item.cantidad;
            variante.historial.unshift({
                fecha: new Date().toISOString(),
                tipo: 'Cancelación de venta',
                cantidad: item.cantidad,
                usuario: currentUser,
                nota: 'Venta ' + venta.id + ' cancelada - Cliente: ' + (CLIENTES.find(c => c.id === venta.clienteId)?.nombre || '')
            });
        }
    });
    guardarProductosEnStorage();

    var cliente = CLIENTES.find(c => c.id === venta.clienteId);
    if (cliente) {
        cliente.volumenCompras = Math.max(0, (cliente.volumenCompras || 0) - venta.total);
        cliente.numPedidos = Math.max(0, (cliente.numPedidos || 0) - 1);
        if (venta.metodoPago === 'Crédito') {
            cliente.saldoPendiente = Math.max(0, (cliente.saldoPendiente || 0) - venta.total);
        }
        guardarClientesEnStorage();
    }

    venta.estado = 'cancelada';
    venta.fechaCancelacion = new Date().toISOString();
    venta.canceladoPor = currentUser;

    CANCELACIONES.push({
        ventaId: venta.id,
        fecha: new Date().toISOString(),
        canceladoPor: currentUser,
        motivo: 'Cancelación manual',
        clienteId: venta.clienteId,
        total: venta.total
    });
    guardarCancelacionesEnStorage();

    guardarVentasEnStorage();

    cargarHistorialVentas();
    renderDashboardVentas();
    mostrarToast('Venta ' + venta.id + ' cancelada correctamente');
}

function cargarHistorialVentas() {
    var tbody = document.getElementById('ventasHistorialBody');
    if (!tbody) return;
    var clienteId = document.getElementById('ventasClienteSelect').value;
    var ventasFiltradas = VENTAS;
    if (clienteId) {
        ventasFiltradas = VENTAS.filter(v => v.clienteId === clienteId);
    }
    ventasFiltradas.sort((a,b) => b.fecha.localeCompare(a.fecha) || (b.createdAt || '').localeCompare(a.createdAt || ''));
    if (ventasFiltradas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding:12px;">No hay ventas registradas</td></tr>';
        return;
    }
    var html = '';
    ventasFiltradas.forEach(function(v) {
        var cliente = CLIENTES.find(c => c.id === v.clienteId);
        var nombreCliente = cliente ? cliente.nombre : 'Cliente desconocido';
        var estado = v.estado || 'activa';
        var estadoClass = estado === 'cancelada' ? 'pill-inactive' : 'pill-active';
        var estadoText = estado === 'cancelada' ? 'Cancelada' : 'Activa';
        var acciones = '<button class="btn-icon" onclick="imprimirVenta(\'' + v.id + '\')" title="Imprimir ticket">🖶</button> ';
        if (estado === 'activa') {
            if (hasPermission(currentUser, 'cancelarVentas')) {
                acciones += '<button class="btn-icon danger" onclick="cancelarVenta(\'' + v.id + '\')" title="Cancelar venta">✕</button> ';
            }
            acciones += '<button class="btn-icon" style="border-color:var(--accent);color:var(--accent);" onclick="generarRemisionDesdeVenta(\'' + v.id + '\')" title="Generar remisión desde esta venta">📝</button> ';
            var tieneRemision = REMISIONES.some(function(r) {
                return r.nota_de_venta.encabezado.detalles.no_de_pedido === v.id;
            });
            if (tieneRemision) {
                acciones += '<button class="btn-icon" style="border-color:var(--status-success);color:var(--status-success);" onclick="imprimirRemisionDesdeVenta(\'' + v.id + '\')" title="Imprimir remisión">🖨️</button>';
            }
        } else {
            acciones += '<span style="color:var(--text-muted);font-size:10px;">Cancelada</span>';
        }
        html += '<tr>' +
            '<td>' + v.fecha + '</td>' +
            '<td>' + nombreCliente + '</td>' +
            '<td>' + formatearMoneda(v.total) + '</td>' +
            '<td>' + v.items.length + ' productos</td>' +
            '<td>' + (v.metodoPago || '—') + '</td>' +
            '<td><span class="pill ' + estadoClass + '">' + estadoText + '</span></td>' +
            '<td>' + acciones + '</td>' +
            '</tr>';
    });
    tbody.innerHTML = html;
}

function imprimirVenta(ventaId) {
    var venta = VENTAS.find(v => v.id === ventaId);
    if (!venta) {
        mostrarToast('Venta no encontrada');
        return;
    }
    var cliente = CLIENTES.find(c => c.id === venta.clienteId);
    var nombreCliente = cliente ? cliente.nombre : 'Cliente desconocido';

    var ventana = window.open('', '_blank');
    if (!ventana) {
        mostrarToast('Habilita las ventanas emergentes para imprimir el ticket');
        return;
    }
    var html = '<html><head><title>Ticket ' + venta.id + '</title>' +
        '<style>body { font-family: Arial, sans-serif; font-size: 12px; margin: 20px; } ' +
        'table { width: 100%; border-collapse: collapse; margin: 10px 0; } ' +
        'th, td { border: 1px solid #000; padding: 4px 8px; text-align: left; } ' +
        'th { background: #f0f0f0; } ' +
        '.header { text-align: center; margin-bottom: 16px; } ' +
        '.header h1 { margin: 0; } ' +
        '.right { text-align: right; } ' +
        '.total { font-weight: bold; } ' +
        '.estado-cancelada { color: #b84a3a; font-weight: bold; text-align: center; margin-bottom: 10px; } ' +
        '</style></head><body>';

    html += '<div class="header"><h1>MA&CE</h1><p>Ticket de venta</p>' +
        '<p>Folio: ' + venta.id + ' | Fecha: ' + venta.fecha + '</p>' +
        '<p>Cliente: ' + nombreCliente + ' | Vendedor: ' + (venta.vendedor || '') + '</p></div>';

    if ((venta.estado || 'activa') === 'cancelada') {
        html += '<div class="estado-cancelada">VENTA CANCELADA' + (venta.fechaCancelacion ? (' el ' + venta.fechaCancelacion.slice(0,10)) : '') + '</div>';
    }

    html += '<table><thead><tr><th>Producto</th><th>Cant.</th><th>Precio unit.</th><th>Subtotal</th></tr></thead><tbody>';
    venta.items.forEach(function(item) {
        var producto = buscarProducto(item.productoId);
        var nombreProducto = producto ? producto.nombre : 'Producto';
        html += '<tr><td>' + nombreProducto + '</td><td>' + item.cantidad + '</td><td>' + formatearMoneda(item.precioUnitario) + '</td><td>' + formatearMoneda(item.subtotal) + '</td></tr>';
    });
    html += '</tbody></table>';

    var subtotal = (venta.total || 0) + (venta.descuento || 0);
    html += '<div style="margin-top:16px; float:right; width:50%;">' +
        '<p>Subtotal: ' + formatearMoneda(subtotal) + '</p>' +
        '<p>Descuento: ' + formatearMoneda(venta.descuento || 0) + '</p>' +
        '<p class="total">Total: ' + formatearMoneda(venta.total) + '</p>' +
        '<p>Método de pago: ' + (venta.metodoPago || '—') + '</p>' +
        '</div>';

    html += '</body></html>';
    ventana.document.write(html);
    ventana.document.close();
    ventana.print();
}

function generarRemisionDesdeVenta(ventaId) {
    var venta = VENTAS.find(v => v.id === ventaId);
    if (!venta) {
        mostrarToast('Venta no encontrada');
        return;
    }
    if (venta.estado === 'cancelada') {
        mostrarToast('No se puede generar remisión de una venta cancelada');
        return;
    }
    var cliente = CLIENTES.find(c => c.id === venta.clienteId);
    if (!cliente) {
        mostrarToast('Cliente no encontrado');
        return;
    }

    var folio = 'REM-' + String(contadorRemisiones + 1).padStart(4, '0');
    var fecha = new Date().toISOString().slice(0,10);

    var nota = {
        nota_de_venta: {
            encabezado: {
                empresa: 'NOTA DE VENTA',
                direccion: '20 de noviembre No 516, Fracc San Fernando, Encarnación de Díaz, Jalisco, CP 47270',
                contacto: {
                    tel: cliente.celular || null,
                    email: cliente.correo || null,
                    direccion_cliente: (cliente.domicilio.calle + ' ' + (cliente.domicilio.noExt || '') + ', ' + cliente.domicilio.colonia + ', ' + cliente.domicilio.ciudadMunicipio + ', ' + cliente.domicilio.estado) || null
                },
                detalles: {
                    fecha: fecha,
                    folio: folio,
                    no_de_pedido: venta.id
                }
            },
            articulos: venta.items.map(function(item) {
                var producto = buscarProducto(item.productoId);
                var variante = buscarVariante(item.productoId, item.varianteId);
                return {
                    articulo: producto ? producto.nombre : 'Producto',
                    color: variante ? variante.color : '',
                    ancho: variante ? variante.ancho : '',
                    metraje: variante ? variante.metraje : '',
                    composicion: variante ? variante.composicion : '',
                    precio_unitario: item.precioUnitario,
                    cantidad: item.cantidad,
                    total: item.subtotal
                };
            }),
            resumen: {
                total_piezas: venta.items.reduce(function(acc, it) { return acc + it.cantidad; }, 0),
                nota: 'Remisión generada automáticamente desde la venta ' + venta.id,
                subtotal: formatearMoneda(venta.total + (venta.descuento || 0)),
                metodo_de_pago: venta.metodoPago || null,
                paqueteria: cliente.paqueteriaPreferencia || 'ESTAFETA',
                total_letras: 'Cero pesos mexicanos',
                total: formatearMoneda(venta.total)
            }
        },
        panel_lateral: {
            general: {
                no_de_nota: folio,
                estado: null,
                fecha: fecha,
                cliente: cliente.nombre,
                no_de_pedido: venta.id,
                atendio: currentUser ? USERS_DB[currentUser]?.nombre : null,
                elaboro: currentUser ? USERS_DB[currentUser]?.nombre : null
            },
            registro_manual: {
                cobro_paqueteria: null,
                descuento_porcentaje: venta.descuento ? (venta.descuento / (venta.total + venta.descuento) * 100) : 0,
                metodo_de_pago: venta.metodoPago || null,
                nota: 'Remisión desde venta ' + venta.id,
                nombre_paqueteria: cliente.paqueteriaPreferencia || 'ESTAFETA'
            },
            datos_del_cliente: {
                nivel_de_precio: cliente.nivelPrecio || null,
                nom_comercial: cliente.nombreComercial || null,
                vendedor_asignado: cliente.vendedor || null,
                comportamiento: cliente.comportamiento || null,
                condicion_de_pago: cliente.condicionesPago || null,
                forma_de_entrega: cliente.paqueteriaPreferencia || null,
                tel: cliente.celular || null,
                email: cliente.correo || null,
                direccion: (cliente.domicilio.calle + ' ' + (cliente.domicilio.noExt || '') + ', ' + cliente.domicilio.colonia + ', ' + cliente.domicilio.ciudadMunicipio + ', ' + cliente.domicilio.estado) || null,
                notas: cliente.comentarios || null
            },
            totales_categoria: {
                vestidos: '$0.00',
                accesorios: '$0.00'
            }
        }
    };

    REMISIONES.push(nota);
    contadorRemisiones++;
    guardarRemisionesEnStorage();
    mostrarToast('Nota de remisión generada correctamente desde la venta ' + venta.id);
    if (document.getElementById('view-ventas').classList.contains('active')) {
        cargarHistorialVentas();
    }
}

function imprimirRemisionDesdeVenta(ventaId) {
    var remision = REMISIONES.find(function(r) {
        return r.nota_de_venta.encabezado.detalles.no_de_pedido === ventaId;
    });
    if (!remision) {
        mostrarToast('No se encontró una nota de remisión para esta venta');
        return;
    }
    var index = REMISIONES.indexOf(remision);
    if (index === -1) {
        mostrarToast('Error al localizar la remisión');
        return;
    }
    imprimirNotaRemision(index);
}

function imprimirNotaRemision(index) {
    var nota = REMISIONES[index];
    if (!nota) {
        mostrarToast('Nota de remisión no encontrada');
        return;
    }
    var ventana = window.open('', '_blank');
    if (!ventana) {
        mostrarToast('Habilita las ventanas emergentes para imprimir');
        return;
    }
    var html = '<html><head><title>Nota de remisión</title>' +
        '<style>body { font-family: Arial, sans-serif; font-size: 12px; margin: 20px; } ' +
        'table { width: 100%; border-collapse: collapse; margin: 10px 0; } ' +
        'th, td { border: 1px solid #000; padding: 4px 8px; text-align: left; } ' +
        'th { background: #f0f0f0; } ' +
        '.header { text-align: center; margin-bottom: 20px; } ' +
        '.header h1 { margin: 0; } ' +
        '.right { text-align: right; } ' +
        '.total { font-weight: bold; } ' +
        '</style></head><body>';
    
    var datos = nota.nota_de_venta;
    html += '<div class="header"><h1>NOTA DE VENTA</h1>' +
        '<p>' + datos.encabezado.direccion + '</p>' +
        '<p>Tel: ' + (datos.encabezado.contacto.tel || '') + ' | Email: ' + (datos.encabezado.contacto.email || '') + '</p>' +
        '<p>Fecha: ' + datos.encabezado.detalles.fecha + ' | Folio: ' + datos.encabezado.detalles.folio + ' | Pedido: ' + (datos.encabezado.detalles.no_de_pedido || '') + '</p></div>';

    html += '<table><thead><tr><th>Artículo</th><th>Color</th><th>Ancho (cm)</th><th>Metraje (m)</th><th>Composición</th><th>Precio unit.</th><th>Cant.</th><th>Total</th></tr></thead><tbody>';
    datos.articulos.forEach(function(a) {
        html += '<tr><td>' + a.articulo + '</td><td>' + a.color + '</td><td>' + a.ancho + '</td><td>' + a.metraje + '</td><td>' + a.composicion + '</td><td>' + a.precio_unitario + '</td><td>' + a.cantidad + '</td><td>' + a.total + '</td></tr>';
    });
    html += '</tbody></table>';

    html += '<div style="margin-top:20px;"><div style="float:right; width:50%;">' +
        '<p><strong>Subtotal:</strong> ' + datos.resumen.subtotal + '</p>' +
        '<p><strong>Descuento:</strong> ' + (nota.panel_lateral.registro_manual.descuento_porcentaje || 0) + '%</p>' +
        '<p><strong>Total:</strong> ' + datos.resumen.total + '</p>' +
        '<p><strong>Método de pago:</strong> ' + (datos.resumen.metodo_de_pago || '') + '</p>' +
        '<p><strong>Paquetería:</strong> ' + datos.resumen.paqueteria + '</p>' +
        '<p><strong>Nota:</strong> ' + (datos.resumen.nota || '') + '</p>' +
        '<p><strong>Total en letras:</strong> ' + datos.resumen.total_letras + '</p>' +
        '</div></div>';

    html += '</body></html>';
    ventana.document.write(html);
    ventana.document.close();
    ventana.print();
}

function eliminarNotaRemision(index) {
    if (!confirm('¿Eliminar esta nota de remisión?')) return;
    REMISIONES.splice(index, 1);
    guardarRemisionesEnStorage();
    mostrarToast('Nota de remisión eliminada');
    if (document.getElementById('view-ventas').classList.contains('active')) {
        cargarHistorialVentas();
    }
}

// ------------------------------------------------------------
// FACTURAS (Estructura preparada)
// ------------------------------------------------------------
var FACTURAS = [];
var contadorFacturas = 0;

function cargarFacturasDesdeStorage() {
    try {
        var data = localStorage.getItem('mace_facturas');
        if (data) {
            FACTURAS = JSON.parse(data);
        } else {
            FACTURAS = [];
            guardarFacturasEnStorage();
        }
        var counter = localStorage.getItem('mace_contador_facturas');
        if (counter) {
            contadorFacturas = parseInt(counter, 10);
        } else {
            contadorFacturas = 0;
            localStorage.setItem('mace_contador_facturas', String(contadorFacturas));
        }
        window.FACTURAS = FACTURAS;
        return true;
    } catch (e) {
        console.error('Error al cargar facturas:', e);
        FACTURAS = [];
        contadorFacturas = 0;
        guardarFacturasEnStorage();
        return false;
    }
}

function guardarFacturasEnStorage() {
    try {
        localStorage.setItem('mace_facturas', JSON.stringify(FACTURAS));
        localStorage.setItem('mace_contador_facturas', String(contadorFacturas));
        return true;
    } catch (e) {
        console.error('Error al guardar facturas:', e);
        return false;
    }
}

function generarIdFactura() {
    contadorFacturas++;
    return 'FAC-' + String(contadorFacturas).padStart(4, '0');
}

// ------------------------------------------------------------
// PINTAR PROGRAMACIÓN (NUEVA VISTA)
// ------------------------------------------------------------
function pintarProgramacion() {
    mostrarToast('Módulo de Programación en desarrollo');
}

// -------------------------------------------------
// EXPOSER GLOBAL - ACTUALIZADO CON NUEVAS FUNCIONES
// -------------------------------------------------
window.pintarClientes = pintarClientes;
window.pintarDashboard = pintarDashboard;
window.pintarPanelInicio = pintarPanelInicio;
window.pintarRol = pintarRol;
window.pintarUsuarios = pintarUsuarios;
window.pintarFinanzas = pintarFinanzas;
window.pintarInventario = pintarInventario;
window.pintarProgramacion = pintarProgramacion;
window.pintarPermisosFormulario = pintarPermisosFormulario;
window.mostrarDetalleCliente = mostrarDetalleCliente;
window.cerrarDetalle = cerrarDetalle;
window.refrescarTodo = refrescarTodo;
window.actualizarToolbarDesdeRender = actualizarToolbarDesdeRender;
window.clientesVisibles = clientesVisibles;
window.pillClase = pillClase;
window.direccionCorta = direccionCorta;
window.urlMapa = urlMapa;
window.formatearMoneda = formatearMoneda;
window.buscarProducto = buscarProducto;
window.buscarVariante = buscarVariante;
window.abrirModalProducto = abrirModalProducto;
window.cerrarModalProducto = cerrarModalProducto;
window.agregarFilaVariante = agregarFilaVariante;
window.guardarProducto = guardarProducto;
window.confirmarEliminarProducto = confirmarEliminarProducto;
window.abrirAjusteStock = abrirAjusteStock;
window.cerrarAjusteStock = cerrarAjusteStock;
window.guardarAjusteStock = guardarAjusteStock;
window.abrirHistorial = abrirHistorial;
window.cerrarHistorial = cerrarHistorial;
window.exportarInventarioCSV = exportarInventarioCSV;
window.importarInventarioCSV = importarInventarioCSV;
window.abrirDetalleInventario = abrirDetalleInventario;
window.cerrarDetalleInventario = cerrarDetalleInventario;
window.seleccionarVariante = seleccionarVariante;
window.duplicarVariante = duplicarVariante;
window.eliminarVarianteActual = eliminarVarianteActual;
window.toggleSellOut = toggleSellOut;
window.verHistorialInventario = verHistorialInventario;
window.guardarCambiosVariante = guardarCambiosVariante;
window.mostrarBarcode = mostrarBarcode;
window.generarBarcode = generarBarcode;

// Ventas
window.renderVentas = renderVentas;
window.cancelarVenta = cancelarVenta;
window.generarRemisionDesdeVenta = generarRemisionDesdeVenta;
window.imprimirRemisionDesdeVenta = imprimirRemisionDesdeVenta;
window.imprimirVenta = imprimirVenta;
window.eliminarNotaRemision = eliminarNotaRemision;
window.cargarClientesVentas = cargarClientesVentas;
window.actualizarPreciosVentas = actualizarPreciosVentas;
window.buscarProductosVentas = buscarProductosVentas;
window.agregarAlCarritoVenta = agregarAlCarritoVenta;
window.eliminarDelCarritoVenta = eliminarDelCarritoVenta;
window.limpiarCarritoVentas = limpiarCarritoVentas;
window.cambiarCantidadCarritoVenta = cambiarCantidadCarritoVenta;
window.realizarVenta = realizarVenta;
window.cargarHistorialVentas = cargarHistorialVentas;

// Cotizaciones
window.cargarCotizacionesDesdeStorage = cargarCotizacionesDesdeStorage;
window.guardarCotizacionesEnStorage = guardarCotizacionesEnStorage;
window.abrirModalCotizacion = abrirModalCotizacion;
window.cerrarModalCotizacion = cerrarModalCotizacion;
window.agregarFilaCotizacion = agregarFilaCotizacion;
window.guardarCotizacion = guardarCotizacion;
window.editarCotizacion = editarCotizacion;
window.eliminarCotizacion = eliminarCotizacion;
window.duplicarCotizacion = duplicarCotizacion;
window.convertirCotizacionAPedido = convertirCotizacionAPedido;
window.imprimirCotizacion = imprimirCotizacion;

// Pedidos
window.cargarPedidosDesdeStorage = cargarPedidosDesdeStorage;
window.guardarPedidosEnStorage = guardarPedidosEnStorage;
window.abrirModalPedido = abrirModalPedido;
window.cerrarModalPedido = cerrarModalPedido;
window.agregarFilaPedido = agregarFilaPedido;
window.guardarPedido = guardarPedido;
window.editarPedido = editarPedido;
window.cambiarEstadoPedido = cambiarEstadoPedido;
window.imprimirPedido = imprimirPedido;
window.generarRemisionDesdePedido = generarRemisionDesdePedido;

// Facturas
window.cargarFacturasDesdeStorage = cargarFacturasDesdeStorage;
window.guardarFacturasEnStorage = guardarFacturasEnStorage;
window.generarIdFactura = generarIdFactura;