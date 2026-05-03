const AUTH0_CONFIG = {
  domain:   'dev-mu4wyginjwnvg4ke.us.auth0.com',      
  clientId: '6MnbYXbaEa34ADvW7vFU49QA33HDfoM2'         
};

let auth0Client = null;

// ─── INICIALIZAR AUTH0 ─────────────────────────────────────────────
async function initAuth0() {
  try {
    auth0Client = await auth0.createAuth0Client({
      domain:   AUTH0_CONFIG.domain,
      clientId: AUTH0_CONFIG.clientId,
      authorizationParams: {
        redirect_uri: window.location.origin
      }
    });

    // Manejar callback después del login
    if (window.location.search.includes('code=') &&
        window.location.search.includes('state=')) {
      await auth0Client.handleRedirectCallback();
      window.history.replaceState({}, document.title, '/');
    }

    await actualizarUI();
  } catch (err) {
    console.warn('Auth0 no configurado aún. Modo demo activo.', err.message);
    modoDemo(); //
  }
}


function modoDemo() {
  const btnLogin = document.getElementById('btnLogin');
  const userInfo = document.getElementById('userInfo');
  const welcomeMsg = document.getElementById('welcomeMsg');

  btnLogin.querySelector('.btn-login').onclick = () => {
    const nombre = prompt('Modo demo: ingresa tu nombre para simular login') || 'Usuario Demo';
    sessionStorage.setItem('demoUser', nombre);
    btnLogin.classList.add('hidden');
    userInfo.classList.remove('hidden');
    welcomeMsg.textContent = `¡Hola, ${nombre}! 👋`;
  };

  
  const demoUser = sessionStorage.getItem('demoUser');
  if (demoUser) {
    btnLogin.classList.add('hidden');
    userInfo.classList.remove('hidden');
    welcomeMsg.textContent = `¡Hola, ${demoUser}! 👋`;
  }

  document.querySelector('.btn-logout').onclick = () => {
    sessionStorage.clear();
    btnLogin.classList.remove('hidden');
    userInfo.classList.add('hidden');
    renderizarCarrito();
  };
}

// ─── LOGIN / LOGOUT ────────────────────────────────────────────────
async function login() {
  if (!auth0Client) return;
  await auth0Client.loginWithRedirect();
}

async function logout() {
  if (!auth0Client) return;
  sessionStorage.clear();
  renderizarCarrito();
  await auth0Client.logout({
    logoutParams: { returnTo: window.location.origin }
  });
}

// ─── ACTUALIZAR UI SEGÚN SESIÓN AUTH0 ─────────────────────────────
async function actualizarUI() {
  if (!auth0Client) return;
  const isAuthenticated = await auth0Client.isAuthenticated();
  const btnLogin = document.getElementById('btnLogin');
  const userInfo = document.getElementById('userInfo');
  const welcomeMsg = document.getElementById('welcomeMsg');

  if (isAuthenticated) {
    const user = await auth0Client.getUser();
    btnLogin.classList.add('hidden');
    userInfo.classList.remove('hidden');
    welcomeMsg.textContent = `¡Hola, ${user.name || user.email}! 👋`;
  } else {
    btnLogin.classList.remove('hidden');
    userInfo.classList.add('hidden');
  }
}

// ─── SESSION STORAGE: CARRITO ──────────────────────────────────────
const STORAGE_KEY = 'sportystyle_carrito';

function obtenerCarrito() {
  const data = sessionStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

function guardarCarrito(carrito) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(carrito));
}

// ─── AGREGAR AL CARRITO ────────────────────────────────────────────
function agregarAlCarrito(btn) {
  const card = btn.closest('.card');
  const id     = card.dataset.id;
  const nombre = card.dataset.nombre;
  const precio = parseInt(card.dataset.precio);

  let carrito = obtenerCarrito();
  const existente = carrito.find(p => p.id === id);

  if (existente) {
    existente.cantidad += 1;
  } else {
    carrito.push({ id, nombre, precio, cantidad: 1 });
  }

  guardarCarrito(carrito);
  actualizarBadge();
  renderizarCarrito();
  mostrarToast(`✓ "${nombre}" agregado al carrito`);
}

// ─── RENDERIZAR CARRITO ────────────────────────────────────────────
function renderizarCarrito() {
  const carrito = obtenerCarrito();
  const carritoVacio  = document.getElementById('carritoVacio');
  const carritoItems  = document.getElementById('carritoItems');
  const carritoTotal  = document.getElementById('carritoTotal');
  const totalPrecio   = document.getElementById('totalPrecio');

  if (carrito.length === 0) {
    carritoVacio.classList.remove('hidden');
    carritoItems.classList.add('hidden');
    carritoTotal.classList.add('hidden');
    return;
  }

  carritoVacio.classList.add('hidden');
  carritoItems.classList.remove('hidden');
  carritoTotal.classList.remove('hidden');

  let total = 0;
  carritoItems.innerHTML = '';

  carrito.forEach(item => {
    total += item.precio * item.cantidad;
    const div = document.createElement('div');
    div.classList.add('carrito-item');
    div.innerHTML = `
      <div class="item-info">
        <strong>${item.nombre}</strong>
        <span>$${item.precio.toLocaleString('es-CL')} c/u</span>
      </div>
      <div class="item-controls">
        <button class="qty-btn" onclick="cambiarCantidad('${item.id}', -1)">−</button>
        <span class="qty-num">${item.cantidad}</span>
        <button class="qty-btn" onclick="cambiarCantidad('${item.id}', 1)">+</button>
      </div>
      <span class="item-precio">$${(item.precio * item.cantidad).toLocaleString('es-CL')}</span>
      <button class="btn-eliminar" onclick="eliminarItem('${item.id}')" title="Eliminar">✕</button>
    `;
    carritoItems.appendChild(div);
  });

  totalPrecio.textContent = `$${total.toLocaleString('es-CL')}`;
  actualizarBadge();
}

// ─── CAMBIAR CANTIDAD ──────────────────────────────────────────────
function cambiarCantidad(id, delta) {
  let carrito = obtenerCarrito();
  const item = carrito.find(p => p.id === id);
  if (!item) return;

  item.cantidad += delta;
  if (item.cantidad <= 0) {
    carrito = carrito.filter(p => p.id !== id);
  }

  guardarCarrito(carrito);
  renderizarCarrito();
}

// ─── ELIMINAR ITEM ─────────────────────────────────────────────────
function eliminarItem(id) {
  let carrito = obtenerCarrito().filter(p => p.id !== id);
  guardarCarrito(carrito);
  renderizarCarrito();
}

// ─── BADGE CONTADOR ────────────────────────────────────────────────
function actualizarBadge() {
  const carrito = obtenerCarrito();
  const total = carrito.reduce((acc, p) => acc + p.cantidad, 0);
  document.getElementById('cartCount').textContent = total;
}

// ─── MOSTRAR FORMULARIO ────────────────────────────────────────────
function mostrarFormulario() {
  const carrito = obtenerCarrito();
  if (carrito.length === 0) {
    mostrarToast('⚠️ Tu carrito está vacío');
    return;
  }
  document.getElementById('formularioPago').classList.remove('hidden');
  document.getElementById('formularioPago').scrollIntoView({ behavior: 'smooth' });
}

// ─── VALIDACIONES ──────────────────────────────────────────────────
function validarFormulario() {
  let valido = true;

  const nombre    = document.getElementById('fNombre');
  const direccion = document.getElementById('fDireccion');
  const email     = document.getElementById('fEmail');
  const telefono  = document.getElementById('fTelefono');

  // Limpiar errores previos
  ['fNombre','fDireccion','fEmail','fTelefono'].forEach(id => {
    document.getElementById(id).classList.remove('input-error');
  });
  ['errNombre','errDireccion','errEmail','errTel'].forEach(id => {
    document.getElementById(id).textContent = '';
  });

  // Nombre
  if (nombre.value.trim().length < 3) {
    mostrarError(nombre, 'errNombre', 'Ingresa tu nombre completo (mínimo 3 caracteres)');
    valido = false;
  }

  // Dirección
  if (direccion.value.trim().length < 5) {
    mostrarError(direccion, 'errDireccion', 'Ingresa una dirección válida');
    valido = false;
  }

  // Email: debe contener @ y un punto después
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.value.trim())) {
    mostrarError(email, 'errEmail', 'Ingresa un correo válido (ej: usuario@gmail.com)');
    valido = false;
  }

  // Teléfono: solo números, entre 8 y 12 dígitos
  const telRegex = /^[0-9]{8,12}$/;
  if (!telRegex.test(telefono.value.trim())) {
    mostrarError(telefono, 'errTel', 'Solo números, entre 8 y 12 dígitos (ej: 56912345678)');
    valido = false;
  }

  return valido;
}

function mostrarError(input, errId, msg) {
  input.classList.add('input-error');
  document.getElementById(errId).textContent = msg;
}

// ─── CONFIRMAR PAGO ────────────────────────────────────────────────
function confirmarPago() {
  if (!validarFormulario()) return;

  const nombre    = document.getElementById('fNombre').value.trim();
  const direccion = document.getElementById('fDireccion').value.trim();
  const email     = document.getElementById('fEmail').value.trim();
  const carrito   = obtenerCarrito();

  let totalFinal = carrito.reduce((acc, p) => acc + p.precio * p.cantidad, 0);

  // Construir resumen
  let resumenHTML = `<strong>Cliente:</strong> ${nombre}<br>`;
  resumenHTML += `<strong>Envío a:</strong> ${direccion}<br>`;
  resumenHTML += `<strong>Email:</strong> ${email}<br><br>`;
  resumenHTML += `<strong>Productos:</strong><br>`;
  carrito.forEach(p => {
    resumenHTML += `&nbsp;&nbsp;• ${p.nombre} × ${p.cantidad} — $${(p.precio * p.cantidad).toLocaleString('es-CL')}<br>`;
  });
  resumenHTML += `<br><strong>Total pagado:</strong> $${totalFinal.toLocaleString('es-CL')}`;

  document.getElementById('confirmNombre').textContent = `Tu pedido está en camino, ${nombre} 🚀`;
  document.getElementById('confirmResumen').innerHTML = resumenHTML;

  // Limpiar Session Storage
  sessionStorage.removeItem(STORAGE_KEY);

  // Mostrar confirmación y ocultar el resto
  document.getElementById('formularioPago').classList.add('hidden');
  document.getElementById('section-carrito');
  document.getElementById('confirmacion').classList.remove('hidden');
  document.getElementById('confirmacion').scrollIntoView({ behavior: 'smooth' });

  actualizarBadge();
}

// ─── VOLVER AL INICIO ──────────────────────────────────────────────
function volverInicio() {
  document.getElementById('confirmacion').classList.add('hidden');
  renderizarCarrito();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── TOAST NOTIFICACIÓN ────────────────────────────────────────────
let toastTimer = null;
function mostrarToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 2800);
}

// ─── INICIALIZAR APP ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initAuth0();
  renderizarCarrito();
});
