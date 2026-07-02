// Lógica de Negocio del Punto de Venta PWA - Ropa
// Desarrollado con modularidad, persistencia local y soporte offline

// --- CONTINUIDAD DE DATOS & CONFIGURACIÓN ---
let cart = {};
let salesHistory = [];

// Precios de costo por defecto (pueden ser modificados por el usuario desde Ajustes)
let costs = {
    Grande: 95.0,  // Venta $145
    Chica: 80.0    // Venta $125
};

// Cargar configuraciones e historial de LocalStorage al iniciar
function initApp() {
    // Cargar costos
    const savedCosts = localStorage.getItem('sales_costs');
    if (savedCosts) {
        costs = JSON.parse(savedCosts);
    }
    
    // Cargar historial de ventas
    const savedHistory = localStorage.getItem('sales_history');
    if (savedHistory) {
        salesHistory = JSON.parse(savedHistory);
    }

    // Inicializar inputs del modal con valores guardados
    document.getElementById('settings-cost-grande').value = costs.Grande;
    document.getElementById('settings-cost-chica').value = costs.Chica;

    renderCatalog();
    renderCart();
    renderStatsAndHistory();
    setupEventListeners();
    updateOnlineStatus();

    // Listener para estado de red
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
}

// Cuidar el estado de red en la UI
function updateOnlineStatus() {
    const badge = document.getElementById('online-status');
    if (navigator.onLine) {
        badge.textContent = "Online - Local DB";
        badge.style.backgroundColor = "rgba(16, 185, 129, 0.15)";
        badge.style.color = "var(--success)";
    } else {
        badge.textContent = "Offline - Modo Local OK";
        badge.style.backgroundColor = "rgba(245, 158, 11, 0.15)";
        badge.style.color = "var(--warning)";
    }
}

// --- RENDERIZADO DEL CATÁLOGO ---
// Actualizamos el display de precios si el usuario cambia el costo por margen
function renderCatalog() {
    // Si queremos mostrar alguna leyenda de ganancias en el catálogo lo haríamos aquí,
    // de lo contrario, los botones vienen pre-definidos en el HTML con su precio.
}

// --- LOGICA DEL CARRITO ---

// Agregar producto al carrito
function addToCart(type, size, price) {
    const key = `${type}-${size}`;
    const cost = type === 'Grande' ? costs.Grande : costs.Chica;
    
    if (cart[key]) {
        cart[key].quantity += 1;
    } else {
        cart[key] = {
            type: type,
            size: size,
            price: parseFloat(price),
            cost: parseFloat(cost),
            quantity: 1
        };
    }
    
    saveCartToSession(); // Guardado temporal opcional
    renderCart();
}

// Cambiar cantidad por botones de +/-
function changeQuantity(key, delta) {
    if (!cart[key]) return;
    
    cart[key].quantity += delta;
    if (cart[key].quantity <= 0) {
        delete cart[key];
    }
    renderCart();
}

// Editar cantidad numéricamente en la pantalla
function setQuantity(key, value) {
    if (!cart[key]) return;
    
    const qty = parseInt(value);
    if (isNaN(qty) || qty <= 0) {
        delete cart[key];
    } else {
        cart[key].quantity = qty;
    }
    renderCart();
}

// Eliminar ítem completo
function removeCartItem(key) {
    if (cart[key]) {
        delete cart[key];
    }
    renderCart();
}

// Vaciar carrito
function clearCart() {
    cart = {};
    renderCart();
}

// Guardar carrito en sessionStorage para evitar pérdida ante recarga accidental
function saveCartToSession() {
    sessionStorage.setItem('temp_cart', JSON.stringify(cart));
}

// Recuperar carrito de sesión
function loadCartFromSession() {
    const temp = sessionStorage.getItem('temp_cart');
    if (temp) {
        cart = JSON.parse(temp);
        renderCart();
    }
}

// Renderizar el carrito de compras en la UI
function renderCart() {
    const container = document.getElementById('cart-items-container');
    const items = Object.keys(cart);
    
    if (items.length === 0) {
        container.innerHTML = `
            <div class="empty-cart-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
                <p>El carrito está vacío.<br>Haz click en las tallas para añadir prendas.</p>
            </div>
        `;
        document.getElementById('txt-total-items').textContent = "0 pzas";
        document.getElementById('txt-total-price').textContent = "$0.00";
        document.getElementById('input-cash-received').value = "";
        document.getElementById('input-cash-received').disabled = true;
        document.getElementById('btn-submit-sale').disabled = true;
        updateChangeMath(0);
        return;
    }

    document.getElementById('input-cash-received').disabled = false;
    container.innerHTML = "";
    
    let totalItems = 0;
    let totalPrice = 0.0;
    
    items.forEach(key => {
        const item = cart[key];
        const itemSubtotal = item.price * item.quantity;
        totalItems += item.quantity;
        totalPrice += itemSubtotal;
        
        const itemEl = document.createElement('div');
        itemEl.className = 'cart-item';
        itemEl.innerHTML = `
            <div class="item-info">
                <div class="item-title">Talla ${item.size} (${item.type})</div>
                <div class="item-subtitle">Precio unitario: $${item.price.toFixed(2)}</div>
            </div>
            <div class="item-controls">
                <button class="btn-qty btn-minus" data-key="${key}">&minus;</button>
                <input type="number" class="qty-input" data-key="${key}" value="${item.quantity}" min="1">
                <button class="btn-qty btn-plus" data-key="${key}">&plus;</button>
            </div>
            <div class="item-subtotal">$${itemSubtotal.toFixed(2)}</div>
            <button class="btn-delete-item" data-key="${key}">
                <!-- Icono de Bote de Basura -->
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
            </button>
        `;
        container.appendChild(itemEl);
    });
    
    document.getElementById('txt-total-items').textContent = `${totalItems} pzas`;
    document.getElementById('txt-total-price').textContent = `$${totalPrice.toFixed(2)}`;
    
    // Volver a calcular cambio
    calculateChange();
}

// --- CALCULADORA DE CAMBIO ---

function calculateChange() {
    const totalPrice = getCartTotalPrice();
    const inputVal = document.getElementById('input-cash-received').value;
    
    if (inputVal === "" || isNaN(parseFloat(inputVal))) {
        updateChangeMath(0, false);
        return;
    }
    
    const cashReceived = parseFloat(inputVal);
    updateChangeMath(cashReceived, true);
}

function updateChangeMath(cashReceived, active = true) {
    const totalPrice = getCartTotalPrice();
    const changeTxt = document.getElementById('txt-change');
    const changeContainer = document.getElementById('change-container');
    const submitBtn = document.getElementById('btn-submit-sale');
    
    if (!active || totalPrice === 0) {
        changeTxt.textContent = "$0.00";
        changeContainer.className = "change-display";
        submitBtn.disabled = true;
        return;
    }
    
    const change = cashReceived - totalPrice;
    changeTxt.textContent = `$${change.toFixed(2)}`;
    
    if (change >= 0) {
        changeContainer.className = "change-display"; // Clase exitosa (verde)
        submitBtn.disabled = false;
    } else {
        changeContainer.className = "change-display negative"; // Clase advertencia (rojo)
        submitBtn.disabled = true;
    }
}

function getCartTotalPrice() {
    let totalPrice = 0.0;
    Object.keys(cart).forEach(key => {
        totalPrice += cart[key].price * cart[key].quantity;
    });
    return totalPrice;
}

function getCartTotalItemsCount() {
    let totalItems = 0;
    Object.keys(cart).forEach(key => {
        totalItems += cart[key].quantity;
    });
    return totalItems;
}

// --- HISTORIAL DE VENTAS Y ESTADÍSTICAS ---

// Guardar la venta en el historial y persistir
function recordSale() {
    const totalPrice = getCartTotalPrice();
    const totalItems = getCartTotalItemsCount();
    const cashReceived = parseFloat(document.getElementById('input-cash-received').value) || totalPrice;
    const change = cashReceived - totalPrice;
    
    // Obtener fecha y hora local formateados de manera premium
    const dateObj = new Date();
    const formattedDate = dateObj.toLocaleDateString('es-MX', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    
    // Calcular costos y ganancias acumuladas
    let totalCost = 0.0;
    const saleItems = [];
    
    Object.keys(cart).forEach(key => {
        const item = cart[key];
        const currentCost = item.type === 'Grande' ? costs.Grande : costs.Chica;
        const subCost = currentCost * item.quantity;
        totalCost += subCost;
        
        saleItems.push({
            type: item.type,
            size: item.size,
            price: item.price,
            cost: parseFloat(currentCost),
            quantity: item.quantity
        });
    });
    
    const totalProfit = totalPrice - totalCost;
    
    // Modelar el registro de la venta
    const newSale = {
        id: 'V-' + Date.now(),
        dateStr: formattedDate,
        dateObj: dateObj.toISOString(),
        items: saleItems,
        totalItems: totalItems,
        totalPrice: totalPrice,
        totalCost: totalCost,
        totalProfit: totalProfit,
        cashReceived: cashReceived,
        change: change
    };
    
    salesHistory.unshift(newSale); // Insertar al inicio de la lista
    localStorage.setItem('sales_history', JSON.stringify(salesHistory));
    
    // Imprimir Ticket si todo está en orden
    printTicket(newSale);
    
    // Resetear UI
    clearCart();
    renderStatsAndHistory();
}

// Eliminar un registro de venta (Mantenimiento del historial)
function deleteSale(saleId) {
    if (confirm("¿Estás seguro de eliminar este registro de venta? El cambio afectará el inventario del Excel.")) {
        salesHistory = salesHistory.filter(sale => sale.id !== saleId);
        localStorage.setItem('sales_history', JSON.stringify(salesHistory));
        renderStatsAndHistory();
    }
}

// Limpiar todo el historial
function clearHistory() {
    if (confirm("¡ATENCIÓN! Esto borrará todas las ventas acumuladas del día de la base de datos local. ¿Continuar?")) {
        salesHistory = [];
        localStorage.removeItem('sales_history');
        renderStatsAndHistory();
    }
}

// Renderizar tabla e indicadores de ganancias
function renderStatsAndHistory() {
    let totalSalesVal = 0.0;
    let totalItemsVal = 0;
    let totalProfitVal = 0.0;
    
    const tbody = document.getElementById('sales-history-tbody');
    
    if (salesHistory.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2.5rem;">
                    No hay ventas registradas. Comienza a vender para ver los registros aquí.
                </td>
            </tr>
        `;
        document.getElementById('txt-stat-sales').textContent = "$0.00";
        document.getElementById('txt-stat-items').textContent = "0";
        document.getElementById('txt-stat-profit').textContent = "$0.00";
        return;
    }
    
    tbody.innerHTML = "";
    
    salesHistory.forEach(sale => {
        totalSalesVal += sale.totalPrice;
        totalItemsVal += sale.totalItems;
        totalProfitVal += sale.totalProfit;
        
        // Crear descripción resumida de lo comprado
        const detailStr = sale.items.map(item => `Talla ${item.size} (${item.quantity})`).join(', ');
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td style="font-weight: 500;">${sale.dateStr}</td>
            <td style="color: var(--text-secondary); max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${detailStr}">${detailStr}</td>
            <td style="font-weight: 600; text-align: center;">${sale.totalItems}</td>
            <td style="font-weight: 700; color: var(--text-primary);">$${sale.totalPrice.toFixed(2)}</td>
            <td style="font-weight: 700; color: var(--success);">$${sale.totalProfit.toFixed(2)}</td>
            <td>
                <button class="btn-delete-sale" data-id="${sale.id}" style="border: none; background: none; padding: 0.25rem;">
                    <!-- SVG bote de basura pequeño -->
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
    
    // Actualizar widgets de la cabecera del historial
    document.getElementById('txt-stat-sales').textContent = `$${totalSalesVal.toFixed(2)}`;
    document.getElementById('txt-stat-items').textContent = totalItemsVal;
    document.getElementById('txt-stat-profit').textContent = `$${totalProfitVal.toFixed(2)}`;
}

// --- IMPRESIÓN DE TICKET ---

function printTicket(sale) {
    const container = document.getElementById('print-ticket-container');
    
    let itemsRows = "";
    sale.items.forEach(item => {
        const subtotal = item.price * item.quantity;
        itemsRows += `
            <tr>
                <td>Talla ${item.size} (${item.type[0]})</td>
                <td style="text-align: center;">${item.quantity}</td>
                <td style="text-align: right;">$${item.price.toFixed(2)}</td>
                <td style="text-align: right;">$${subtotal.toFixed(2)}</td>
            </tr>
        `;
    });
    
    container.innerHTML = `
        <div class="ticket-header">
            <div class="ticket-title">Venta de Ropa</div>
            <div>Puebla Marino</div>
            <div style="font-size: 10px; margin-top: 1mm;">¡Gracias por su compra!</div>
        </div>
        <div class="ticket-info">
            <div><b>Folio:</b> ${sale.id}</div>
            <div><b>Fecha:</b> ${sale.dateStr}</div>
        </div>
        <table class="ticket-table">
            <thead>
                <tr>
                    <th style="text-align: left;">Art.</th>
                    <th style="text-align: center;">Cant</th>
                    <th style="text-align: right;">P.U.</th>
                    <th style="text-align: right;">Total</th>
                </tr>
            </thead>
            <tbody>
                ${itemsRows}
            </tbody>
        </table>
        <div class="ticket-totals">
            <div class="ticket-total-row">
                <span>Total de prendas:</span>
                <span>${sale.totalItems} piezas</span>
            </div>
            <div class="ticket-total-row highlight">
                <span>TOTAL A PAGAR:</span>
                <span>$${sale.totalPrice.toFixed(2)}</span>
            </div>
            <div class="ticket-total-row" style="margin-top: 2mm;">
                <span>Efectivo Recibido:</span>
                <span>$${sale.cashReceived.toFixed(2)}</span>
            </div>
            <div class="ticket-total-row">
                <span>Cambio:</span>
                <span>$${sale.change.toFixed(2)}</span>
            </div>
        </div>
        <div class="ticket-footer">
            <div>Conserve este comprobante para cualquier cambio o aclaración</div>
            <div style="margin-top: 2mm; font-size: 8px;">PWA Ventas v1.0.0</div>
        </div>
    `;
    
    // Llamar a impresión estándar del navegador
    setTimeout(() => {
        window.print();
    }, 250);
}

// --- CONEXIÓN / EXPORTACIÓN EXCEL CON SHEETJS ---

function exportSalesToExcel() {
    if (salesHistory.length === 0) {
        alert("No hay ventas registradas para exportar.");
        return;
    }
    
    // 1. Estructurar Hoja 1: "Historial Detallado"
    const detailedData = [];
    
    salesHistory.forEach(sale => {
        sale.items.forEach(item => {
            detailedData.push({
                "Folio Venta": sale.id,
                "Fecha y Hora": sale.dateStr,
                "Categoría": item.type,
                "Talla": item.size,
                "Cantidad": item.quantity,
                "Precio de Venta ($)": item.price,
                "Total Venta ($)": item.price * item.quantity,
                "Costo Unitario ($)": item.cost,
                "Costo Total ($)": item.cost * item.quantity,
                "Ganancia Neta ($)": (item.price - item.cost) * item.quantity
            });
        });
    });
    
    // Crear libro de Excel
    const wb = XLSX.utils.book_new();
    
    // Crear Hoja 1
    const wsDetailed = XLSX.utils.json_to_sheet(detailedData);
    XLSX.utils.book_append_sheet(wb, wsDetailed, "Historial de Ventas");
    
    // 2. Estructurar Hoja 2: "Resumen y Métricas"
    // Agrupar piezas por talla
    const sizeStats = {};
    let grandTotalItems = 0;
    let grandTotalPrice = 0;
    let grandTotalCost = 0;
    let grandTotalProfit = 0;
    
    salesHistory.forEach(sale => {
        sale.items.forEach(item => {
            const key = `${item.type}-${item.size}`;
            if (!sizeStats[key]) {
                sizeStats[key] = {
                    type: item.type,
                    size: item.size,
                    qty: 0,
                    sales: 0.0,
                    cost: 0.0,
                    profit: 0.0
                };
            }
            const itemPriceTotal = item.price * item.quantity;
            const itemCostTotal = item.cost * item.quantity;
            
            sizeStats[key].qty += item.quantity;
            sizeStats[key].sales += itemPriceTotal;
            sizeStats[key].cost += itemCostTotal;
            sizeStats[key].profit += (itemPriceTotal - itemCostTotal);
            
            grandTotalItems += item.quantity;
            grandTotalPrice += itemPriceTotal;
            grandTotalCost += itemCostTotal;
            grandTotalProfit += (itemPriceTotal - itemCostTotal);
        });
    });
    
    const summaryData = Object.keys(sizeStats).map(key => {
        const item = sizeStats[key];
        return {
            "Tipo": item.type,
            "Talla": item.size,
            "Piezas Vendidas": item.qty,
            "Total Ingesos ($)": item.sales,
            "Total Costos ($)": item.cost,
            "Ganancia Total ($)": item.profit
        };
    });
    
    // Añadir fila de totales generales al final
    summaryData.push({}); // Fila vacía para separación
    summaryData.push({
        "Tipo": "TOTAL GENERAL",
        "Talla": "",
        "Piezas Vendidas": grandTotalItems,
        "Total Ingesos ($)": grandTotalPrice,
        "Total Costos ($)": grandTotalCost,
        "Ganancia Total ($)": grandTotalProfit
    });
    
    // Crear Hoja 2
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Consolidado de Ganancias");
    
    // Ajustar anchos de columnas automáticamente para estética óptima
    [wsDetailed, wsSummary].forEach(ws => {
        const range = XLSX.utils.decode_range(ws['!ref']);
        const colsWidth = [];
        for (let C = range.s.r; C <= range.e.c; ++C) {
            let maxLen = 12; // Valor base
            for (let R = range.s.r; R <= range.e.r; ++R) {
                const cell = ws[XLSX.utils.encode_cell({r: R, c: C})];
                if (cell && cell.v) {
                    const strLen = cell.v.toString().length;
                    if (strLen > maxLen) maxLen = strLen;
                }
            }
            colsWidth.push({wch: maxLen + 3});
        }
        ws['!cols'] = colsWidth;
    });
    
    // Guardar el archivo Excel
    XLSX.writeFile(wb, `Reporte_Inventario_Ventas_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

// --- REGISTRO DE EVENTOS - BINDINGS ---

function setupEventListeners() {
    // Configurar selección de tallas
    document.querySelectorAll('.btn-size-selector').forEach(btn => {
        btn.addEventListener('click', function() {
            const type = this.getAttribute('data-type');
            const size = this.getAttribute('data-size');
            const price = this.getAttribute('data-price');
            addToCart(type, size, price);
        });
    });

    // Inputs dinámicos en el carrito
    document.getElementById('cart-items-container').addEventListener('click', function(e) {
        let target = e.target;
        // Subir si dimos click al svg/hijo
        while (target && target !== this) {
            if (target.classList.contains('btn-minus')) {
                changeQuantity(target.getAttribute('data-key'), -1);
                return;
            }
            if (target.classList.contains('btn-plus')) {
                changeQuantity(target.getAttribute('data-key'), 1);
                return;
            }
            if (target.classList.contains('btn-delete-item')) {
                removeCartItem(target.getAttribute('data-key'));
                return;
            }
            target = target.parentNode;
        }
    });

    document.getElementById('cart-items-container').addEventListener('change', function(e) {
        if (e.target.classList.contains('qty-input')) {
            setQuantity(e.target.getAttribute('data-key'), e.target.value);
        }
    });

    // Vaciar carrito
    document.getElementById('btn-clear-cart').addEventListener('click', clearCart);

    // Calculadora: cambio en tiempo real y billetes rápidos
    const cashInput = document.getElementById('input-cash-received');
    cashInput.addEventListener('input', calculateChange);
    
    document.querySelectorAll('.btn-quick-cash').forEach(btn => {
        btn.addEventListener('click', function() {
            const amount = this.getAttribute('data-amount');
            const totalPrice = getCartTotalPrice();
            
            if (amount === 'exact') {
                cashInput.value = totalPrice.toFixed(2);
            } else {
                cashInput.value = amount;
            }
            calculateChange();
        });
    });

    // Realizar Venta (Cobro e Impresión)
    document.getElementById('btn-submit-sale').addEventListener('click', recordSale);

    // Gestión del Historial
    document.getElementById('sales-history-tbody').addEventListener('click', function(e) {
        let target = e.target;
        while (target && target !== this) {
            if (target.classList.contains('btn-delete-sale')) {
                deleteSale(target.getAttribute('data-id'));
                return;
            }
            target = target.parentNode;
        }
    });
    
    document.getElementById('btn-clear-history').addEventListener('click', clearHistory);
    
    // Exportar Excel
    document.getElementById('btn-export-excel').addEventListener('click', exportSalesToExcel);

    // --- MANEJO DE MODAL AJUSTES ---
    const modal = document.getElementById('settings-modal');
    
    document.getElementById('btn-open-settings').addEventListener('click', () => {
        modal.classList.add('active');
    });

    const closeModalFunc = () => {
        modal.classList.remove('active');
    };

    document.getElementById('btn-close-settings').addEventListener('click', closeModalFunc);
    document.getElementById('btn-cancel-settings').addEventListener('click', closeModalFunc);
    
    document.getElementById('btn-save-settings').addEventListener('click', () => {
        const costGrande = parseFloat(document.getElementById('settings-cost-grande').value);
        const costChica = parseFloat(document.getElementById('settings-cost-chica').value);
        
        if (isNaN(costGrande) || isNaN(costChica) || costGrande < 0 || costChica < 0) {
            alert("Los costos ingresados no son válidos.");
            return;
        }
        
        costs.Grande = costGrande;
        costs.Chica = costChica;
        
        // Persistir costos configurados
        localStorage.setItem('sales_costs', JSON.stringify(costs));
        
        // Recalcular ganancias del historial actual utilizando nuevos costos si aplica
        // Para mayor claridad del usuario, refrescamos el renderizador
        // Si queremos actualizar los costos pasados en la sesión les aplicamos el mapping:
        salesHistory = salesHistory.map(sale => {
            let updatedCostTotal = 0.0;
            sale.items = sale.items.map(item => {
                const cleanCost = item.type === 'Grande' ? costs.Grande : costs.Chica;
                item.cost = cleanCost;
                updatedCostTotal += cleanCost * item.quantity;
                return item;
            });
            sale.totalCost = updatedCostTotal;
            sale.totalProfit = sale.totalPrice - updatedCostTotal;
            return sale;
        });
        
        localStorage.setItem('sales_history', JSON.stringify(salesHistory));
        
        renderStatsAndHistory();
        renderCart(); // Asegurar costos reflejados
        closeModalFunc();
        alert("Ajustes guardados e historial actualizado.");
    });
}

// Iniciar aplicación
document.addEventListener('DOMContentLoaded', initApp);
