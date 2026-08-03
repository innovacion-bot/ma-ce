/* ============================================================
   DATOS Y CATÁLOGOS
   ============================================================ */

var CATALOGOS = {
    prefijo: ['Sr', 'Sra', 'Srta', 'Pend', 'EMP', 'Dra', 'Dr'],
    giro: ['Telas', 'Vestidos'],
    nivelPrecio: ['Distribuidor', 'Mayorista', 'Público', 'MELI'],
    estatus: ['Vigente', 'No vigente', 'Desconocido', 'Prospecto', 'Seguimiento', 'No contactar'],
    comportamiento: ['Bueno', 'Regular', 'Malo', 'Nuevo'],
    vendedor: ['Marisol', 'Oscar', 'Mauro', 'César', 'Jenni', 'Karina', 'Paola', 'Diana', 'Adolfo', 'Evelyn'],
    nivelCompra: ['Ocasional', 'Frecuente', 'Nuevo'],
    condicionesPago: ['Contado', 'Con anticipo', 'Cita entrega', '8 días', '15 días', '30 días', '45 días', '60 días', 'Sig Vuelta'],
    paqueterias: ['Estafeta', 'DHL', 'FedEx', 'UPS', 'Redpack', 'Castores', 'Sin paquetería', 'Paquetería local', 'Mensajería', 'Otro'],
    origen: ['Interesado', 'Atracción', 'Referencia', 'Personal', 'Prospección', 'Facebook', 'Instagram', 'TikTok', 'Otros'],
    factura: ['Sí', 'No'],
    domTipo: ['Casa', 'Oficina', 'Punto de venta'],
    regimenFiscal: [
        '601 - General de Ley Personas Morales',
        '603 - Personas Morales con Fines no Lucrativos',
        '605 - Sueldos y Salarios e Ingresos Asimilados a Salarios',
        '606 - Arrendamiento',
        '607 - Régimen de Enajenación o Adquisición de Bienes',
        '608 - Demás ingresos',
        '609 - Consolidación',
        '610 - Residentes en el Extranjero sin Establecimiento Permanente en México',
        '611 - Ingresos por Dividendos (socios y accionistas)',
        '612 - Personas Físicas con Actividades Empresariales y Profesionales',
        '614 - Ingresos por intereses',
        '615 - Régimen de los ingresos por obtención de premios',
        '616 - Sin obligaciones fiscales',
        '620 - Plataformas Tecnológicas',
        '621 - Incorporación Fiscal',
        '622 - Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras',
        '623 - Opcional para Grupos de Sociedades',
        '624 - Coordinados'
    ],
    usoCFDI: [
        'G01 - Adquisición de mercancías',
        'G02 - Devoluciones, descuentos o bonificaciones',
        'G03 - Gastos en general',
        'I01 - Construcciones',
        'I02 - Mobiliario y equipo de oficina',
        'I03 - Equipo de transporte',
        'I04 - Equipo de cómputo y accesorios',
        'I05 - Dones, donativos',
        'I06 - Inversiones en acciones',
        'I07 - Inversiones en bienes para arrendamiento',
        'I08 - Inversiones en bienes para negocio',
        'D01 - Honorarios médicos, dentales y gastos hospitalarios',
        'D02 - Gastos médicos por incapacidad o discapacidad',
        'D03 - Gastos funerarios',
        'D04 - Donativos',
        'D05 - Intereses reales efectivamente pagados por créditos hipotecarios',
        'D06 - Aportaciones voluntarias al SAR',
        'D07 - Primas por seguros de gastos médicos',
        'D08 - Gastos de transportación escolar',
        'D09 - Depósitos en cuentas para el ahorro',
        'D10 - Pagos por servicios educativos',
        'P01 - Por definir',
        'S01 - Sin efectos fiscales'
    ]
};

var CP_DATABASE = {
    '47270': { municipio: 'Encarnación de Díaz', estado: 'Jalisco' },
    '47400': { municipio: 'Lagos de Moreno', estado: 'Jalisco' },
    '47000': { municipio: 'San Juan de los Lagos', estado: 'Jalisco' },
    '47180': { municipio: 'Arandas', estado: 'Jalisco' },
    '47460': { municipio: 'Tepatitlán de Morelos', estado: 'Jalisco' },
    '44100': { municipio: 'Guadalajara', estado: 'Jalisco' },
    '45010': { municipio: 'Zapopan', estado: 'Jalisco' },
    '45400': { municipio: 'Tonalá', estado: 'Jalisco' },
    '45600': { municipio: 'San Pedro Tlaquepaque', estado: 'Jalisco' },
    '48310': { municipio: 'Puerto Vallarta', estado: 'Jalisco' }
};

function buscarCodigoPostal(cp) {
    if (CP_DATABASE[cp]) {
        return CP_DATABASE[cp];
    }
    return null;
}

// ==================================================
// BASE DE DATOS DE USUARIOS (SE CARGA DESDE STORAGE)
// ==================================================
var USERS_DB = {};
var USER_CREDENTIALS = {};
var CLIENTES = [];
var contadorClientes = 0;
var currentUser = null;

// =====================================================
// INVENTARIO - PRODUCTOS Y VARIANTES (ADAPTADO A TELAS)
// =====================================================
var PRODUCTOS = [];
var contadorProductos = 0;

// ======
// VENTAS
// ======
var VENTAS = [];
var contadorVentas = 0;

// =================
// NOTAS DE REMISIÓN
// =================
var REMISIONES = [];
var contadorRemisiones = 0;

// =====================
// CANCELACIONES (NUEVO)
// =====================
var CANCELACIONES = [];

function generarSKU() {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    var sku = '';
    for (var i = 0; i < 10; i++) {
        sku += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return sku;
}

function generarIdProducto() {
    contadorProductos++;
    return 'PROD-' + String(contadorProductos).padStart(4, '0');
}

function generarIdVariante() {
    return 'VAR-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function nuevaVarianteVacia(opts) {
    opts = opts || {};
    return {
        id: generarIdVariante(),
        color: opts.color || '',
        ancho: opts.ancho || '',
        metraje: opts.metraje || '',
        composicion: opts.composicion || '',
        sku: opts.sku || generarSKU(),
        codigoBarras: opts.codigoBarras || '',
        precio: opts.precio || 0,
        ubicacion: opts.ubicacion || 'Almacén principal',
        inventario: {
            indisponible: opts.indisponible || 0,
            comprometido: opts.comprometido || 0,
            disponible: opts.disponible || 0,
            entrante: opts.entrante || 0
        },
        historial: opts.historial || []
    };
}

function getDefaultProductos() {
    return [
        {
            id: 'PROD-0001',
            nombre: 'Tela de Algodón',
            categoria: 'Telas',
            estado: 'Activo',
            imagen: '',
            variantes: [
                nuevaVarianteVacia({ color: 'Blanco', ancho: '150', metraje: '10', composicion: '100% Algodón', precio: 850, disponible: 20, sku: 'TEL-001' }),
                nuevaVarianteVacia({ color: 'Beige', ancho: '150', metraje: '10', composicion: '100% Algodón', precio: 850, disponible: 15, sku: 'TEL-002' }),
                nuevaVarianteVacia({ color: 'Azul', ancho: '150', metraje: '10', composicion: '100% Algodón', precio: 900, disponible: 10, sku: 'TEL-003' })
            ]
        },
        {
            id: 'PROD-0002',
            nombre: 'Tela de Lino',
            categoria: 'Telas',
            estado: 'Activo',
            imagen: '',
            variantes: [
                nuevaVarianteVacia({ color: 'Natural', ancho: '140', metraje: '15', composicion: '100% Lino', precio: 1200, disponible: 8, sku: 'LIN-001' }),
                nuevaVarianteVacia({ color: 'Gris', ancho: '140', metraje: '15', composicion: '100% Lino', precio: 1200, disponible: 5, sku: 'LIN-002' })
            ]
        },
        {
            id: 'PROD-0003',
            nombre: 'Tela de Seda',
            categoria: 'Telas',
            estado: 'Activo',
            imagen: '',
            variantes: [
                nuevaVarianteVacia({ color: 'Blanco', ancho: '120', metraje: '5', composicion: '100% Seda', precio: 2600, disponible: 12, sku: 'SED-001' }),
                nuevaVarianteVacia({ color: 'Negro', ancho: '120', metraje: '5', composicion: '100% Seda', precio: 2800, disponible: 7, sku: 'SED-002' })
            ]
        }
    ];
}

// ==================================
// DEFINICIÓN DE PERMISOS DISPONIBLES
// ==================================
var PERMISOS_DISPONIBLES = {
    verDashboard: 'Dashboard',
    verClientes: 'Clientes',
    verNuevoCliente: 'Nuevo cliente',
    verRutaCampo: 'Ruta de campo',
    verFinanzas: 'Finanzas y contabilidad',
    verServiciosCampo: 'Gestión de servicios de campo',
    verTransporte: 'Gestión de transporte',
    verCalidad: 'Calidad',
    verDocumental: 'Gestión documental',
    verInformes: 'Informes y análisis',
    verEcommerce: 'E-commerce',
    verVentas: 'Ventas',
    cancelarVentas: 'Cancelar ventas',
    verCompras: 'Compras',
    verCadenaSuministro: 'Cadena de suministro',
    verProduccion: 'Producción',
    verAlmacen: 'Almacén',
    verInventario: 'Inventario',
    verProgramacion: 'Programación',
    verProyectos: 'Proyectos',
    verCRM: 'CRM',
    verRRHH: 'RRHH',
    verConfiguracion: 'Configuración',
    crearClientes: 'Crear clientes',
    editarClientes: 'Editar clientes',
    eliminarClientes: 'Eliminar clientes',
    verTodosClientes: 'Ver todos los clientes'
};

var CATEGORIAS_PERMISOS = {
    'Dashboard': ['verDashboard'],
    'Clientes': ['verClientes', 'verNuevoCliente', 'verRutaCampo', 'crearClientes', 'editarClientes', 'eliminarClientes', 'verTodosClientes'],
    'Finanzas': ['verFinanzas'],
    'Servicios Campo': ['verServiciosCampo'],
    'Transporte': ['verTransporte'],
    'Calidad': ['verCalidad'],
    'Documental': ['verDocumental'],
    'Informes': ['verInformes'],
    'E-commerce': ['verEcommerce'],
    'Ventas': ['verVentas', 'cancelarVentas'],
    'Compras': ['verCompras'],
    'Cadena Suministro': ['verCadenaSuministro'],
    'Producción': ['verProduccion'],
    'Almacén': ['verAlmacen'],
    'Inventario': ['verInventario', 'verProgramacion'],
    'Proyectos': ['verProyectos'],
    'CRM': ['verCRM'],
    'RRHH': ['verRRHH'],
    'Configuración': ['verConfiguracion']
};

// ============================================================
// FUNCIONES DE INICIALIZACIÓN DE DATOS
// ============================================================
function initDefaultUsers() {
    var defaults = {
        Marisol: {
            nombre: 'Marisol',
            email: 'marisol@ma-ce.com',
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
        },
        Oscar: {
            nombre: 'Oscar',
            email: 'oscar@ma-ce.com',
            rol: 'Director Comercial',
            estado: 'Activo',
            permisos: (function() {
                var p = {};
                for (var key in PERMISOS_DISPONIBLES) {
                    p[key] = true;
                }
                return p;
            })()
        },
        Mauro: {
            nombre: 'Mauro',
            email: 'mauro@ma-ce.com',
            rol: 'CEO',
            estado: 'Activo',
            permisos: (function() {
                var p = {};
                for (var key in PERMISOS_DISPONIBLES) {
                    p[key] = true;
                }
                return p;
            })()
        },
        'César': {
            nombre: 'César',
            email: 'cesar@ma-ce.com',
            rol: 'CEO',
            estado: 'Activo',
            permisos: (function() {
                var p = {};
                for (var key in PERMISOS_DISPONIBLES) {
                    p[key] = true;
                }
                return p;
            })()
        },
        Jenni: {
            nombre: 'Jenni',
            email: 'jenni@ma-ce.com',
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
        },
        Karina: {
            nombre: 'Karina',
            email: 'karina@ma-ce.com',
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
        },
        Paola: {
            nombre: 'Paola',
            email: 'paola@ma-ce.com',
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
        },
        Diana: {
            nombre: 'Diana',
            email: 'diana@ma-ce.com',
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
        },
        Adolfo: {
            nombre: 'Adolfo',
            email: 'adolfo@ma-ce.com',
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
        },
        Evelyn: {
            nombre: 'Evelyn',
            email: 'evelyn@ma-ce.com',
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
        },
        admin: {
            nombre: 'Administrador',
            email: 'admin@ma-ce.com',
            rol: 'Administrador',
            estado: 'Activo',
            permisos: (function() {
                var p = {};
                for (var key in PERMISOS_DISPONIBLES) {
                    p[key] = true;
                }
                return p;
            })()
        }
    };
    
    var defaultCreds = {
        Marisol: { email: 'marisol@ma-ce.com', password: '1234' },
        Oscar: { email: 'oscar@ma-ce.com', password: '1234' },
        Mauro: { email: 'mauro@ma-ce.com', password: '1234' },
        'César': { email: 'cesar@ma-ce.com', password: '1234' },
        Jenni: { email: 'jenni@ma-ce.com', password: '1234' },
        Karina: { email: 'karina@ma-ce.com', password: '1234' },
        Paola: { email: 'paola@ma-ce.com', password: '1234' },
        Diana: { email: 'diana@ma-ce.com', password: '1234' },
        Adolfo: { email: 'adolfo@ma-ce.com', password: '1234' },
        Evelyn: { email: 'evelyn@ma-ce.com', password: '1234' },
        admin: { email: 'admin@ma-ce.com', password: 'admin123' }
    };
    
    for (var key in defaults) {
        if (!USERS_DB[key]) {
            USERS_DB[key] = defaults[key];
        }
    }
    for (var key in defaultCreds) {
        if (!USER_CREDENTIALS[key]) {
            USER_CREDENTIALS[key] = defaultCreds[key];
        }
    }
}

function getDefaultClientes() {
    return [
        {

            id: 'NC-0001', prefijo: 'Sra', nombre: 'Karla Jiménez', nombreComercial: 'Boutique Karla',
            giro: 'Vestidos', nivelPrecio: 'Distribuidor', estatus: 'Vigente', comportamiento: 'Bueno',
            comentarios: 'Cliente frecuente, compra para eventos de temporada.',
            vendedor: 'Marisol', seguimiento: 'Marisol', nivelCompra: 'Frecuente',
            noTiendas: 1, condicionesPago: 'Con anticipo', lineaCredito: 15000,
            paqueteriaPreferencia: 'Estafeta', factura: 'Sí',
            rfc: 'JIKA850312AB1', razonSocial: 'Karla Jiménez Jiménez',
            regimenFiscal: '612 - Personas Físicas con Actividades Empresariales y Profesionales',
            usoCFDI: 'G01 - Adquisición de mercancías', constanciaFiscal: 'constancia_karla.pdf',
            constanciaBase64: '',
            domicilioFiscal: { calle: 'Av. Vallarta', numero: '1520', colonia: 'Americana', cp: '44100', ciudad: 'Guadalajara', estado: 'Jalisco' },
            celular: '3312345678', correo: 'karla.jimenez@correo.com', oficina: '',
            domicilio: { tipo: 'Casa', calle: 'Av. Vallarta', noExt: '1520', noInt: '', colonia: 'Americana', ciudadMunicipio: 'Guadalajara', cp: '44100', estado: 'Jalisco', pais: 'México', referencias: 'Casa azul' },
            fechaVinculacion: '2023-02-10', ultimaActualizacion: '2026-06-20', origen: 'Referencia',
            volumenCompras: 85000, saldoPendiente: 12000, numPedidos: 12
        },
        {
            id: 'NC-0002', prefijo: 'Dr', nombre: 'Roberto Salcedo', nombreComercial: '',
            giro: 'Telas', nivelPrecio: 'Mayorista', estatus: 'Seguimiento', comportamiento: 'Regular',
            comentarios: 'Solicita ajustes de sastrería a domicilio.',
            vendedor: 'Oscar', seguimiento: 'Oscar', nivelCompra: 'Ocasional',
            noTiendas: 2, condicionesPago: 'Contado', lineaCredito: 40000,
            paqueteriaPreferencia: 'DHL', factura: 'Sí',
            rfc: 'SARO780921XY2', razonSocial: 'Roberto Salcedo Ortiz',
            regimenFiscal: '612 - Personas Físicas con Actividades Empresariales y Profesionales',
            usoCFDI: 'G03 - Gastos en general', constanciaFiscal: 'constancia_roberto.pdf',
            constanciaBase64: '',
            domicilioFiscal: { calle: 'López Cotilla', numero: '885', colonia: 'Chapalita', cp: '45010', ciudad: 'Zapopan', estado: 'Jalisco' },
            celular: '3398765432', correo: 'r.salcedo@correo.com', oficina: '3336987412',
            domicilio: { tipo: 'Oficina', calle: 'López Cotilla', noExt: '885', noInt: '4B', colonia: 'Chapalita', ciudadMunicipio: 'Zapopan', cp: '45010', estado: 'Jalisco', pais: 'México', referencias: 'Torre corporativa' },
            fechaVinculacion: '2022-11-02', ultimaActualizacion: '2026-05-14', origen: 'Personal',
            volumenCompras: 45000, saldoPendiente: 0, numPedidos: 8
        },
        {
            id: 'NC-0003', prefijo: 'Srta', nombre: 'Ana Belén Torres', nombreComercial: '',
            giro: 'Vestidos', nivelPrecio: 'Público', estatus: 'Prospecto', comportamiento: 'Nuevo',
            comentarios: 'Contactada por Instagram, pidió catálogo de novias.',
            vendedor: 'Jenni', seguimiento: 'Jenni', nivelCompra: 'Nuevo',
            noTiendas: 0, condicionesPago: '30 días', lineaCredito: 0,
            paqueteriaPreferencia: 'Sin paquetería', factura: 'No',
            rfc: '', razonSocial: '', regimenFiscal: '', usoCFDI: '',
            constanciaFiscal: '', constanciaBase64: '',
            domicilioFiscal: { calle: '', numero: '', colonia: '', cp: '', ciudad: '', estado: '' },
            celular: '3311122233', correo: '', oficina: '',
            domicilio: { tipo: 'Casa', calle: 'Federalismo', noExt: '210', noInt: '', colonia: 'Moderna', ciudadMunicipio: 'Encarnación de Díaz', cp: '47270', estado: 'Jalisco', pais: 'México', referencias: '' },
            fechaVinculacion: '2026-01-18', ultimaActualizacion: '2026-06-30', origen: 'Instagram',
            volumenCompras: 0, saldoPendiente: 0, numPedidos: 0

        },
        {
            id: 'NC-0004', prefijo: 'EMP', nombre: 'Grupo Eventos del Valle', nombreComercial: 'Eventos del Valle',
            giro: 'Telas', nivelPrecio: 'MELI', estatus: 'Vigente', comportamiento: 'Bueno',
            comentarios: 'Renta uniformes para staff en eventos corporativos.',
            vendedor: 'Mauro', seguimiento: 'Mauro', nivelCompra: 'Frecuente',
            noTiendas: 3, condicionesPago: '45 días', lineaCredito: 80000,
            paqueteriaPreferencia: 'FedEx', factura: 'Sí',
            rfc: 'GEV190504QW3', razonSocial: 'Grupo Eventos del Valle S.A. de C.V.',
            regimenFiscal: '601 - General de Ley Personas Morales',
            usoCFDI: 'G01 - Adquisición de mercancías', constanciaFiscal: 'constancia_eventos.pdf',
            constanciaBase64: '',
            domicilioFiscal: { calle: 'Av. Patria', numero: '3040', colonia: 'Jardines de Guadalupe', cp: '45010', ciudad: 'Zapopan', estado: 'Jalisco' },
            celular: '3345566778', correo: 'contacto@eventosdelvalle.com', oficina: '3312349900',
            domicilio: { tipo: 'Punto de venta', calle: 'Av. Patria', noExt: '3040', noInt: 'Local 12', colonia: 'Jardines de Guadalupe', ciudadMunicipio: 'Zapopan', cp: '45010', estado: 'Jalisco', pais: 'México', referencias: 'Plaza comercial' },
            fechaVinculacion: '2021-07-25', ultimaActualizacion: '2026-04-02', origen: 'Prospección',
            volumenCompras: 120000, saldoPendiente: 35000, numPedidos: 18
        },
        {
            id: 'NC-0005', prefijo: 'Sra', nombre: 'Diana Cervantes', nombreComercial: '',
            giro: 'Vestidos', nivelPrecio: 'Público', estatus: 'No contactar', comportamiento: 'Malo',
            comentarios: 'Pago pendiente de la última entrega, dar seguimiento.',
            vendedor: 'Paola', seguimiento: 'Paola', nivelCompra: 'Ocasional',
            noTiendas: 1, condicionesPago: '60 días', lineaCredito: 8000,
            paqueteriaPreferencia: 'Mensajería', factura: 'No',
            rfc: '', razonSocial: '', regimenFiscal: '', usoCFDI: '',
            constanciaFiscal: '', constanciaBase64: '',
            domicilioFiscal: { calle: '', numero: '', colonia: '', cp: '', ciudad: '', estado: '' },
            celular: '3319988776', correo: 'diana.cerv@correo.com', oficina: '',
            domicilio: { tipo: 'Casa', calle: 'Francisco I. Madero', noExt: '77', noInt: '', colonia: 'Centro', ciudadMunicipio: 'Lagos de Moreno', cp: '47400', estado: 'Jalisco', pais: 'México', referencias: 'Jardín al frente' },
            fechaVinculacion: '2024-03-30', ultimaActualizacion: '2026-06-05', origen: 'Facebook',
            volumenCompras: 20000, saldoPendiente: 15000, numPedidos: 5
        },
        {
            id: 'NC-0006', prefijo: 'Dra', nombre: 'Paola Fregoso', nombreComercial: 'Clínica Fregoso',
            giro: 'Telas', nivelPrecio: 'Distribuidor', estatus: 'Desconocido', comportamiento: 'Regular',
            comentarios: 'Uniformes de bata para personal médico.',
            vendedor: 'Karina', seguimiento: 'Karina', nivelCompra: 'Nuevo',
            noTiendas: 1, condicionesPago: '15 días', lineaCredito: 22000,
            paqueteriaPreferencia: 'UPS', factura: 'Sí',
            rfc: 'FEPA820116MJ4', razonSocial: 'Paola Fregoso Pérez',
            regimenFiscal: '612 - Personas Físicas con Actividades Empresariales y Profesionales',
            usoCFDI: 'G03 - Gastos en general', constanciaFiscal: 'constancia_paola.pdf',
            constanciaBase64: '',
            domicilioFiscal: { calle: 'Av. de las Rosas', numero: '650', colonia: 'Ciudad del Sol', cp: '45010', ciudad: 'Zapopan', estado: 'Jalisco' },
            celular: '3327744551', correo: 'paola.fregoso@correo.com', oficina: '3338451122',
            domicilio: { tipo: 'Oficina', calle: 'Av. de las Rosas', noExt: '650', noInt: '', colonia: 'Ciudad del Sol', ciudadMunicipio: 'Zapopan', cp: '45010', estado: 'Jalisco', pais: 'México', referencias: 'Clínica planta baja' },
            fechaVinculacion: '2023-09-12', ultimaActualizacion: '2026-07-01', origen: 'Atracción',
            volumenCompras: 30000, saldoPendiente: 8000, numPedidos: 6
        }
    ];
}

// =====================
// FUNCIONES DE UTILIDAD
// =====================
function getUsuarios() {
    var result = [];
    for (var key in USERS_DB) {
        if (USERS_DB.hasOwnProperty(key)) {
            result.push({
                id: key,
                nombre: USERS_DB[key].nombre,
                email: USERS_DB[key].email,
                rol: USERS_DB[key].rol,
                estado: USERS_DB[key].estado,
                permisos: USERS_DB[key].permisos
            });
        }
    }
    return result;
}

function getUserPermissions(username) {
    var user = USERS_DB[username];
    if (!user) return null;
    return user.permisos;
}

function hasPermission(username, perm) {
    var user = USERS_DB[username];
    if (!user) return false;
    if (user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador') {
        if (user.permisos[perm] === undefined) return true;
        return user.permisos[perm];
    }
    return user.permisos[perm] || false;
}

function canViewClient(username, clientVendedor) {
    var user = USERS_DB[username];
    if (!user) return false;
    if (user.rol === 'CEO' || user.rol === 'Director Comercial' || user.rol === 'Administrador') return true;
    if (user.permisos.verTodosClientes) return true;
    return clientVendedor === username;
}

function getUserByEmail(email) {
    for (var key in USER_CREDENTIALS) {
        if (USER_CREDENTIALS.hasOwnProperty(key) && USER_CREDENTIALS[key].email) {
            if (USER_CREDENTIALS[key].email.toLowerCase() === email.toLowerCase()) {
                return key;
            }
        }
    }
    return null;
}

function isCEOOrDirector(username) {
    var user = USERS_DB[username];
    if (!user) return false;
    return user.rol === 'CEO' || user.rol === 'Director Comercial';
}

// =======================
// TAREAS Y AUTOMATIZACIÓN
// =======================
var TAREAS = [];
var REGLAS_AUTOMATIZACION = [
    { estatusOrigen: null, estatusDestino: 'Prospecto', dias: 3, tipo: 'seguimiento', descripcion: 'Dar seguimiento a prospecto' },
    { estatusOrigen: null, estatusDestino: 'Seguimiento', dias: 2, tipo: 'seguimiento', descripcion: 'Contactar para avanzar en negociación' },
    { estatusOrigen: null, estatusDestino: 'Vigente', dias: 7, tipo: 'seguimiento', descripcion: 'Revisar satisfacción y oportunidades de upselling' },
    { estatusOrigen: null, estatusDestino: 'No contactar', dias: 15, tipo: 'seguimiento', descripcion: 'Evaluar posible reactivación' },
    { estatusOrigen: null, estatusDestino: 'No vigente', dias: 5, tipo: 'seguimiento', descripcion: 'Contactar para recuperación' }
];

var STAGE_REQUIREMENTS = {
    'Prospecto': {
        nextStage: 'Seguimiento',
        items: [
            { type: 'llamada', count: 1, label: 'Al menos 1 llamada realizada' },
            { type: 'correo', count: 1, label: 'Al menos 1 correo enviado' }
        ]
    },
    'Seguimiento': {
        nextStage: 'Vigente',
        items: [
            { type: 'reunion', count: 1, label: 'Al menos 1 reunión agendada' },
            { type: 'seguimiento', count: 2, label: 'Al menos 2 seguimientos registrados' }
        ]
    },
    'Vigente': {
        nextStage: null,
        items: []
    },
    'No contactar': {
        nextStage: 'Seguimiento',
        items: [
            { type: 'seguimiento', count: 1, label: '1 seguimiento para reactivación' }
        ]
    },
    'No vigente': {
        nextStage: 'Seguimiento',
        items: [
            { type: 'llamada', count: 1, label: 'Llamada de recuperación' }
        ]
    },
    'Desconocido': {
        nextStage: 'Prospecto',
        items: [
            { type: 'correo', count: 1, label: 'Enviar correo de presentación' }
        ]
    }
};

function generarIdTarea() {
    return 'T-' + String(Date.now()).slice(-8) + '-' + String(Math.floor(Math.random() * 1000)).padStart(3, '0');
}

function crearTarea(data) {
    var tarea = {
        id: generarIdTarea(),
        clienteId: data.clienteId || null,
        tipo: data.tipo || 'nota',
        descripcion: data.descripcion || '',
        fecha: data.fecha || new Date().toISOString().slice(0,10),
        completado: data.completado || false,
        fechaCierre: data.fechaCierre || null,
        montoEstimado: data.montoEstimado || null,
        etapa: data.etapa || null,
        vendedor: data.vendedor || currentUser || 'Sistema',
        creadoPor: data.creadoPor || currentUser || 'Sistema',
        createdAt: new Date().toISOString()
    };
    TAREAS.push(tarea);
    guardarTareasEnStorage();
    return tarea;
}

function getTareasPorCliente(clienteId) {
    return TAREAS.filter(t => t.clienteId === clienteId).sort((a,b) => a.fecha.localeCompare(b.fecha) || a.createdAt.localeCompare(b.createdAt));
}

function getTareasPorVendedor(vendedor, completado) {
    var lista = TAREAS.filter(t => t.vendedor === vendedor);
    if (completado !== undefined) {
        lista = lista.filter(t => t.completado === completado);
    }
    return lista.sort((a,b) => a.fecha.localeCompare(b.fecha) || a.createdAt.localeCompare(b.createdAt));
}

function getTareasPendientesVencidas(vendedor) {
    var hoy = new Date().toISOString().slice(0,10);
    return TAREAS.filter(t => t.vendedor === vendedor && !t.completado && t.fecha < hoy);
}

function getTareasVencidasGlobal() {
    var hoy = new Date().toISOString().slice(0,10);
    return TAREAS.filter(t => !t.completado && t.fecha < hoy);
}

function completarTarea(id) {
    var tarea = TAREAS.find(t => t.id === id);
    if (tarea) {
        tarea.completado = true;
        guardarTareasEnStorage();
        return true;
    }
    return false;
}

function eliminarTarea(id) {
    var index = TAREAS.findIndex(t => t.id === id);
    if (index !== -1) {
        TAREAS.splice(index, 1);
        guardarTareasEnStorage();
        return true;
    }
    return false;
}

function generarTareasAutomaticas(cliente, estatusAnterior) {
    if (!cliente) return;
    var hoy = new Date();
    var vendedor = cliente.vendedor || currentUser || 'Sistema';
    var reglas = REGLAS_AUTOMATIZACION.filter(r => r.estatusDestino === cliente.estatus);
    reglas.forEach(function(regla) {
        var fecha = new Date(hoy);
        fecha.setDate(fecha.getDate() + regla.dias);
        var fechaStr = fecha.toISOString().slice(0,10);
        var existe = TAREAS.some(t => t.clienteId === cliente.id && t.tipo === regla.tipo && t.fecha === fechaStr && !t.completado);
        if (!existe) {
            crearTarea({
                clienteId: cliente.id,
                tipo: regla.tipo,
                descripcion: regla.descripcion + ' - Cliente: ' + cliente.nombre,
                fecha: fechaStr,
                vendedor: vendedor,
                montoEstimado: cliente.volumenCompras || 0,
                etapa: STAGE_MAP[cliente.estatus] || 'otros'
            });
        }
    });
}

function getActividadHoyPorVendedor() {
    var hoy = new Date().toISOString().slice(0,10);
    var resultado = {};
    var usuarios = getUsuarios();
    usuarios.forEach(function(u) {
        var tareasHoy = TAREAS.filter(t => t.vendedor === u.id && t.fecha === hoy && t.completado);
        resultado[u.id] = {
            nombre: u.nombre,
            completadas: tareasHoy.length,
            total: TAREAS.filter(t => t.vendedor === u.id && t.fecha === hoy).length
        };
    });
    return resultado;
}

function initDefaultTareas() {
    if (TAREAS.length === 0) {
        var hoy = new Date();
        var mañana = new Date(hoy);
        mañana.setDate(mañana.getDate() + 1);
        var pasado = new Date(hoy);
        pasado.setDate(pasado.getDate() + 2);
        var ejemplos = [
            { clienteId: 'NC-0001', tipo: 'llamada', descripcion: 'Llamada de seguimiento post-venta', fecha: hoy.toISOString().slice(0,10), vendedor: 'Marisol' },
            { clienteId: 'NC-0002', tipo: 'correo', descripcion: 'Enviar cotización actualizada', fecha: mañana.toISOString().slice(0,10), vendedor: 'Oscar' },
            { clienteId: 'NC-0003', tipo: 'reunion', descripcion: 'Reunión para presentar catálogo', fecha: pasado.toISOString().slice(0,10), vendedor: 'Jenni' },
            { clienteId: 'NC-0004', tipo: 'seguimiento', descripcion: 'Seguimiento de pedido grande', fecha: hoy.toISOString().slice(0,10), vendedor: 'Mauro' }
        ];
        ejemplos.forEach(function(e) {
            crearTarea(e);
        });
        guardarTareasEnStorage();
    }
}

// ============================================================
// EXPOSER
// ============================================================
window.getUsuarios = getUsuarios;
window.getUserPermissions = getUserPermissions;
window.hasPermission = hasPermission;
window.canViewClient = canViewClient;
window.getUserByEmail = getUserByEmail;
window.isCEOOrDirector = isCEOOrDirector;
window.USERS_DB = USERS_DB;
window.USER_CREDENTIALS = USER_CREDENTIALS;
window.CLIENTES = CLIENTES;
window.CATALOGOS = CATALOGOS;
window.buscarCodigoPostal = buscarCodigoPostal;
window.initDefaultUsers = initDefaultUsers;
window.getDefaultClientes = getDefaultClientes;
window.PERMISOS_DISPONIBLES = PERMISOS_DISPONIBLES;
window.CATEGORIAS_PERMISOS = CATEGORIAS_PERMISOS;
window.TAREAS = TAREAS;
window.REGLAS_AUTOMATIZACION = REGLAS_AUTOMATIZACION;
window.crearTarea = crearTarea;
window.getTareasPorCliente = getTareasPorCliente;
window.getTareasPorVendedor = getTareasPorVendedor;
window.getTareasPendientesVencidas = getTareasPendientesVencidas;
window.getTareasVencidasGlobal = getTareasVencidasGlobal;
window.completarTarea = completarTarea;
window.eliminarTarea = eliminarTarea;
window.generarTareasAutomaticas = generarTareasAutomaticas;
window.getActividadHoyPorVendedor = getActividadHoyPorVendedor;
window.initDefaultTareas = initDefaultTareas;
window.STAGE_REQUIREMENTS = STAGE_REQUIREMENTS;
window.VENTAS = VENTAS;
window.contadorVentas = contadorVentas;
window.REMISIONES = REMISIONES;
window.contadorRemisiones = contadorRemisiones;
window.CANCELACIONES = CANCELACIONES;
window.PRODUCTOS = PRODUCTOS;
window.getDefaultProductos = getDefaultProductos;
window.generarSKU = generarSKU;
window.generarIdProducto = generarIdProducto;
window.generarIdVariante = generarIdVariante;
window.nuevaVarianteVacia = nuevaVarianteVacia;