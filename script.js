const STORAGE_KEY = "pedidosGestion";
const STORAGE_CLIENTES = "clientesGestion";
const STORAGE_MOVIMIENTOS = "movimientosGestion";
const STORAGE_CONFIG = "configuracionGestion";
const estadoClasses = {
    "Entregado": "verde",
    "En tránsito": "amarillo",
    Pendiente: "rojo"
};

let pedidos = [];
let clientes = [];
let movimientos = [];
let configuracion = { resumen: true, persistencia: true, alertas: false };
let filtro = "";

const pedidosIniciales = [
    { id: "PED-1001", pedido: "#1001", cliente: "Juan Pérez", guia: "ABC12345", direccion: "Calle 10 #20-30", estado: "Entregado", valor: 120000 },
    { id: "PED-1002", pedido: "#1002", cliente: "María Gómez", guia: "XYZ78965", direccion: "Carrera 5 #10-15", estado: "En tránsito", valor: 90000 },
    { id: "PED-1003", pedido: "#1003", cliente: "Carlos Ruiz", guia: "AA88774", direccion: "Av. Siempre Viva 742", estado: "Pendiente", valor: 75000 }
];

function init() {
    cargarPedidos();
    cargarClientes();
    cargarMovimientos();
    cargarConfiguracion();
    configurarEventos();
    render();
}

function cargarPedidos() {
    const guardados = localStorage.getItem(STORAGE_KEY);

    if (guardados) {
        try {
            pedidos = JSON.parse(guardados);
        } catch (error) {
            pedidos = [];
        }
    }

    if (!pedidos.length) {
        pedidos = pedidosIniciales;
        guardarPedidos();
    }
}

function guardarPedidos() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pedidos));
}

function guardarClientes() {
    localStorage.setItem(STORAGE_CLIENTES, JSON.stringify(clientes));
}

function guardarMovimientos() {
    localStorage.setItem(STORAGE_MOVIMIENTOS, JSON.stringify(movimientos));
}

function guardarConfiguracion() {
    localStorage.setItem(STORAGE_CONFIG, JSON.stringify(configuracion));
}

function cargarClientes() {
    const guardados = localStorage.getItem(STORAGE_CLIENTES);
    if (guardados) {
        try {
            clientes = JSON.parse(guardados);
        } catch (error) {
            clientes = [];
        }
    }

    if (!clientes.length) {
        clientes = [
            { id: "CLI-1", nombre: "Juan Pérez", telefono: "3001112233", direccion: "Calle 10 #20-30" },
            { id: "CLI-2", nombre: "María Gómez", telefono: "3012223344", direccion: "Carrera 5 #10-15" }
        ];
        guardarClientes();
    }
}

function cargarMovimientos() {
    const guardados = localStorage.getItem(STORAGE_MOVIMIENTOS);
    if (guardados) {
        try {
            movimientos = JSON.parse(guardados);
        } catch (error) {
            movimientos = [];
        }
    }
}

function cargarConfiguracion() {
    const guardados = localStorage.getItem(STORAGE_CONFIG);
    if (guardados) {
        try {
            configuracion = { ...configuracion, ...JSON.parse(guardados) };
        } catch (error) {
            configuracion = { ...configuracion };
        }
    }
}

function configurarEventos() {
    document.getElementById("btnNuevoPedido").addEventListener("click", () => abrirModal());
    document.getElementById("btnCerrarModal").addEventListener("click", cerrarModal);
    document.getElementById("btnCancelarModal").addEventListener("click", cerrarModal);
    document.getElementById("modalOverlay").addEventListener("click", (event) => {
        if (event.target.id === "modalOverlay") {
            cerrarModal();
        }
    });
    document.getElementById("btnCerrarDetalle").addEventListener("click", cerrarDetallePedido);
    document.getElementById("btnCerrarDetalleModal").addEventListener("click", cerrarDetallePedido);
    document.getElementById("modalDetalleOverlay").addEventListener("click", (event) => {
        if (event.target.id === "modalDetalleOverlay") {
            cerrarDetallePedido();
        }
    });
    document.getElementById("btnEditarDesdeDetalle").addEventListener("click", () => {
        const detalleActual = window.__detalleActual;
        if (detalleActual) {
            cerrarDetallePedido();
            if (window.__detalleTipo === "cliente") {
                const pedidoBase = pedidos.find((item) => item.id === detalleActual.id);
                abrirModal(pedidoBase || detalleActual);
            } else {
                abrirModal(detalleActual);
            }
        }
    });

    document.getElementById("formPedido").addEventListener("submit", guardarPedido);
    document.getElementById("searchInput").addEventListener("input", (event) => {
        filtro = event.target.value.trim().toLowerCase();
        render();
    });

    document.getElementById("tablaPedidos").addEventListener("click", manejarAccionesTabla);
    document.getElementById("btnBuscarGuia").addEventListener("click", consultarGuia);
    document.getElementById("guiaTracking").addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            consultarGuia();
        }
    });

    document.getElementById("btnNuevoCliente").addEventListener("click", () => {
        renderClientes();
    });
    document.getElementById("tablaClientes").addEventListener("click", manejarAccionesClientes);
    document.getElementById("btnGuardarConfig").addEventListener("click", guardarCambiosConfig);
    document.getElementById("toggleResumen").checked = configuracion.resumen;
    document.getElementById("togglePersistencia").checked = configuracion.persistencia;
    document.getElementById("toggleAlertas").checked = configuracion.alertas;

    document.querySelectorAll(".sidebar li").forEach((item) => {
        item.addEventListener("click", function () {
            document.querySelectorAll(".sidebar li").forEach((i) => i.classList.remove("active"));
            item.classList.add("active");
            mostrarPanel(item.getAttribute("data-panel"));
        });
    });
}

function mostrarPanel(nombre) {
    document.querySelectorAll(".panel-section").forEach((section) => {
        section.classList.toggle("active", section.id === `panel-${nombre}`);
    });
}

function render() {
    const filtrados = pedidos.filter((pedido) => {
        const texto = `${pedido.pedido} ${pedido.cliente} ${pedido.guia} ${pedido.direccion || ""} ${pedido.estado} ${pedido.valor}`.toLowerCase();
        return texto.includes(filtro);
    });

    renderTabla(filtrados);
    renderClientes();
    renderMovimientos();
    actualizarResumen();
    actualizarEstadisticas();
    aplicarConfiguracion();
}

function renderTabla(lista) {
    const tabla = document.getElementById("tablaPedidos");

    if (!lista.length) {
        tabla.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">No hay pedidos que coincidan con tu búsqueda.</td>
            </tr>
        `;
        return;
    }

    tabla.innerHTML = lista.map((pedido) => `
        <tr>
            <td>${pedido.pedido}</td>
            <td>${pedido.cliente}</td>
            <td>${pedido.guia}</td>
            <td>
                <span class="estado ${estadoClasses[pedido.estado] || "amarillo"}">
                    ${pedido.estado}
                </span>
            </td>
            <td>${formatCurrency(pedido.valor)}</td>
            <td>
                <button class="btn-view" data-id="${pedido.id}" type="button">Ver</button>
                <button class="btn-edit" data-id="${pedido.id}" type="button">Editar</button>
                <button class="btn-delete" data-id="${pedido.id}" type="button">Eliminar</button>
            </td>
        </tr>
    `).join("");
}

function actualizarResumen() {
    const total = pedidos.length;
    const entregados = pedidos.filter((pedido) => pedido.estado === "Entregado").length;
    const transito = pedidos.filter((pedido) => pedido.estado === "En tránsito").length;
    const porRecibir = pedidos
        .filter((pedido) => pedido.estado !== "Entregado")
        .reduce((acumulado, pedido) => acumulado + Number(pedido.valor || 0), 0);

    document.getElementById("totalPedidos").textContent = total;
    document.getElementById("totalTransito").textContent = transito;
    document.getElementById("totalEntregados").textContent = entregados;
    document.getElementById("totalPorRecibir").textContent = formatCurrency(porRecibir);
    document.getElementById("resumenTexto").textContent = `${total} pedido${total !== 1 ? "s" : ""} registrados`;
    document.getElementById("resumenDetalle").innerHTML = `
        <p>Valor total en cartera: <strong>${formatCurrency(pedidos.reduce((sum, pedido) => sum + Number(pedido.valor || 0), 0))}</strong></p>
        <p>Pedidos pendientes o en tránsito: <strong>${transito + (pedidos.filter((pedido) => pedido.estado === "Pendiente").length)}</strong></p>
        <p>Pedidos entregados: <strong>${entregados}</strong></p>
    `;
}

function actualizarEstadisticas() {
    const pendientes = pedidos.filter((pedido) => pedido.estado === "Pendiente").length;
    const transito = pedidos.filter((pedido) => pedido.estado === "En tránsito").length;
    const entregados = pedidos.filter((pedido) => pedido.estado === "Entregado").length;

    document.getElementById("estadisticaPendientes").textContent = pendientes;
    document.getElementById("estadisticaTransito").textContent = transito;
    document.getElementById("estadisticaEntregados").textContent = entregados;
}

function renderClientes() {
    const tabla = document.getElementById("tablaClientes");
    const clientesDesdePedidos = pedidos.reduce((acumulado, pedido) => {
        const existente = acumulado.find((cliente) => cliente.nombre === pedido.cliente);
        if (!existente) {
            acumulado.push({
                id: pedido.id,
                nombre: pedido.cliente,
                pedido: pedido.pedido,
                guia: pedido.guia,
                estado: pedido.estado
            });
        }
        return acumulado;
    }, []);

    if (!clientesDesdePedidos.length) {
        tabla.innerHTML = '<tr><td colspan="4" class="empty-state">Aún no hay clientes en tus pedidos.</td></tr>';
        return;
    }

    tabla.innerHTML = clientesDesdePedidos.map((cliente) => `
        <tr>
            <td>${cliente.nombre}</td>
            <td>${cliente.pedido}</td>
            <td>${cliente.guia}</td>
            <td>
                <button class="btn-view" data-id="${cliente.id}" data-type="cliente" type="button">Ver</button>
            </td>
        </tr>
    `).join("");
}

function renderMovimientos() {
    const lista = document.getElementById("listaMovimientos");
    const ingresos = pedidos.reduce((sum, pedido) => sum + Number(pedido.valor || 0), 0);
    const pagos = ingresos;
    document.getElementById("ingresosTotales").textContent = formatCurrency(ingresos);
    document.getElementById("pagosTotales").textContent = formatCurrency(pagos);
    document.getElementById("saldoTotal").textContent = formatCurrency(ingresos - pagos);

    if (!pedidos.length) {
        lista.innerHTML = '<li class="empty-state">No hay pedidos aún.</li>';
        return;
    }

    lista.innerHTML = pedidos.map((pedido) => `
        <li class="movement-item">
            <span>${pedido.pedido} · ${pedido.cliente}</span>
            <strong>${formatCurrency(pedido.valor)}</strong>
        </li>
    `).join("");
}

function aplicarConfiguracion() {
    const panelInicio = document.getElementById("panel-inicio");
    panelInicio.classList.toggle("hidden-panel", !configuracion.resumen);
    document.getElementById("toggleResumen").checked = configuracion.resumen;
    document.getElementById("togglePersistencia").checked = configuracion.persistencia;
    document.getElementById("toggleAlertas").checked = configuracion.alertas;
}

function agregarCliente() {
    const nombre = prompt("Nombre del cliente");
    if (!nombre) return;
    const telefono = prompt("Teléfono del cliente");
    const direccion = prompt("Dirección del cliente");

    clientes.unshift({ id: `CLI-${Date.now()}`, nombre, telefono: telefono || "", direccion: direccion || "" });
    guardarClientes();
    renderClientes();
}

function manejarAccionesClientes(event) {
    const boton = event.target.closest("button");
    if (!boton) return;

    const id = boton.getAttribute("data-id");
    if (boton.classList.contains("btn-delete")) {
        clientes = clientes.filter((cliente) => cliente.id !== id);
        guardarClientes();
        renderClientes();
    }

    if (boton.classList.contains("btn-view")) {
        const pedido = pedidos.find((item) => item.id === id);
        if (pedido) {
            abrirDetalleCliente(pedido);
        }
    }

    if (boton.classList.contains("btn-edit")) {
        const cliente = clientes.find((item) => item.id === id);
        if (!cliente) return;

        const nombre = prompt("Nombre del cliente", cliente.nombre);
        if (!nombre) return;
        const telefono = prompt("Teléfono del cliente", cliente.telefono);
        const direccion = prompt("Dirección del cliente", cliente.direccion);

        clientes = clientes.map((item) => item.id === id ? { ...item, nombre, telefono: telefono || "", direccion: direccion || "" } : item);
        guardarClientes();
        renderClientes();
    }
}

function guardarMovimiento(event) {
    event.preventDefault();
    const concepto = document.getElementById("movimientoConcepto").value.trim();
    const valor = Number(document.getElementById("movimientoValor").value);
    const tipo = document.getElementById("movimientoTipo").value;

    if (!concepto || !valor) return;

    movimientos.unshift({ id: `MOV-${Date.now()}`, concepto, valor, tipo });
    guardarMovimientos();
    document.getElementById("formMovimiento").reset();
    renderMovimientos();
}

function guardarCambiosConfig() {
    configuracion = {
        resumen: document.getElementById("toggleResumen").checked,
        persistencia: document.getElementById("togglePersistencia").checked,
        alertas: document.getElementById("toggleAlertas").checked
    };
    guardarConfiguracion();
    aplicarConfiguracion();
    alert("Configuración guardada");
}

function abrirModal(pedido = null) {
    const overlay = document.getElementById("modalOverlay");
    const form = document.getElementById("formPedido");

    document.getElementById("pedidoId").value = pedido?.id || "";
    document.getElementById("modalTitle").textContent = pedido ? "Editar pedido" : "Nuevo pedido";
    document.getElementById("pedidoNumero").value = pedido?.pedido || "";
    document.getElementById("clienteNombre").value = pedido?.cliente || "";
    document.getElementById("guiaNumero").value = pedido?.guia || "";
    document.getElementById("estadoPedido").value = pedido?.estado || "Pendiente";
    document.getElementById("direccionPedido").value = pedido?.direccion || "";
    document.getElementById("valorPedido").value = pedido?.valor || "";

    overlay.classList.add("active");
    form.querySelector("input, select").focus();
}

function cerrarModal() {
    document.getElementById("modalOverlay").classList.remove("active");
    document.getElementById("formPedido").reset();
    document.getElementById("pedidoId").value = "";
}

function cerrarDetallePedido() {
    document.getElementById("modalDetalleOverlay").classList.remove("active");
    window.__detalleActual = null;
    window.__detalleTipo = null;
}

function abrirDetallePedido(pedido) {
    if (!pedido) return;

    window.__detalleActual = pedido;
    window.__detalleTipo = "pedido";
    document.getElementById("detalleTitle").textContent = `Detalle de ${pedido.pedido}`;
    document.getElementById("detallePedidoContent").innerHTML = `
        <div class="detail-content-grid">
            <p><strong>Pedido:</strong> ${pedido.pedido}</p>
            <p><strong>Cliente:</strong> ${pedido.cliente}</p>
            <p><strong>Número de guía:</strong> ${pedido.guia}</p>
            <p><strong>Dirección:</strong> ${pedido.direccion || "Sin dirección registrada"}</p>
            <p><strong>Estado:</strong> ${pedido.estado}</p>
            <p><strong>Valor:</strong> ${formatCurrency(pedido.valor)}</p>
        </div>
    `;
    document.getElementById("modalDetalleOverlay").classList.add("active");
}

function abrirDetalleCliente(pedido) {
    if (!pedido) return;

    window.__detalleActual = pedido;
    window.__detalleTipo = "cliente";
    document.getElementById("detalleTitle").textContent = `Datos de ${pedido.cliente}`;
    document.getElementById("detallePedidoContent").innerHTML = `
        <div class="detail-content-grid">
            <p><strong>Cliente:</strong> ${pedido.cliente}</p>
            <p><strong>Pedido:</strong> ${pedido.pedido}</p>
            <p><strong>Número de guía:</strong> ${pedido.guia}</p>
            <p><strong>Dirección:</strong> ${pedido.direccion || "Sin dirección registrada"}</p>
            <p><strong>Estado:</strong> ${pedido.estado}</p>
            <p><strong>Valor:</strong> ${formatCurrency(pedido.valor)}</p>
        </div>
    `;
    document.getElementById("modalDetalleOverlay").classList.add("active");
}

function guardarPedido(event) {
    event.preventDefault();

    const id = document.getElementById("pedidoId").value;
    const nuevoPedido = {
        id: id || `PED-${Date.now()}`,
        pedido: document.getElementById("pedidoNumero").value.trim(),
        cliente: document.getElementById("clienteNombre").value.trim(),
        guia: document.getElementById("guiaNumero").value.trim(),
        direccion: document.getElementById("direccionPedido").value.trim(),
        estado: document.getElementById("estadoPedido").value,
        valor: Number(document.getElementById("valorPedido").value)
    };

    if (!nuevoPedido.pedido || !nuevoPedido.cliente || !nuevoPedido.guia || !nuevoPedido.valor) {
        return;
    }

    if (id) {
        pedidos = pedidos.map((item) => (item.id === id ? nuevoPedido : item));
    } else {
        pedidos.unshift(nuevoPedido);
    }

    guardarPedidos();
    cerrarModal();
    render();
}

function manejarAccionesTabla(event) {
    const boton = event.target.closest("button");

    if (!boton) {
        return;
    }

    const id = boton.getAttribute("data-id");

    if (boton.classList.contains("btn-view")) {
        const pedido = pedidos.find((item) => item.id === id);
        if (pedido) {
            abrirDetallePedido(pedido);
        }
    }

    if (boton.classList.contains("btn-edit")) {
        const pedido = pedidos.find((item) => item.id === id);
        if (pedido) {
            abrirModal(pedido);
        }
    }

    if (boton.classList.contains("btn-delete")) {
        const confirmar = window.confirm("¿Deseas eliminar este pedido?");
        if (confirmar) {
            pedidos = pedidos.filter((item) => item.id !== id);
            guardarPedidos();
            render();
        }
    }
}

function consultarGuia() {
    const input = document.getElementById("guiaTracking");
    const resultado = document.getElementById("resultadoTracking");
    const fallback = document.getElementById("trackingFallback");
    const link = document.getElementById("trackingLink");
    const guia = input.value.trim();

    if (!guia) {
        resultado.innerHTML = '<p class="muted">Escribe una guía para consultar el estado.</p>';
        fallback.classList.remove("active");
        return;
    }

    const guiaUpper = guia.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const pedidoRelacionado = pedidos.find((pedido) => pedido.guia.toUpperCase() === guiaUpper);
    const estado = pedidoRelacionado ? pedidoRelacionado.estado : ["Recibido en origen", "En tránsito", "En ruta de entrega", "Entregado"][guiaUpper.length % 4];
    const valor = pedidoRelacionado ? pedidoRelacionado.valor : 0;
    const cliente = pedidoRelacionado ? pedidoRelacionado.cliente : "Sin pedido asociado";

    resultado.innerHTML = `
        <p><strong>Guía:</strong> ${guiaUpper}</p>
        <p><strong>Transportadora:</strong> Interrapidísimo</p>
        <p><strong>Estado actual:</strong> ${estado}</p>
        <p><strong>Cliente:</strong> ${cliente}</p>
        <p><strong>Valor del pedido:</strong> ${formatCurrency(valor)}</p>
    `;

    link.href = `https://siguetuenvio.interrapidisimo.com/?guia=${encodeURIComponent(guiaUpper)}`;
    fallback.classList.add("active");
}

function formatCurrency(valor) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(valor || 0);
}

init();