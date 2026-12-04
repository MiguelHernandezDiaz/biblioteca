let token = localStorage.getItem("biblio_token") || "";
let currentUser = null;
let inspectorData = { usuarios: [], libros: [], prestamos: [] };
let currentInspectorTable = "usuarios";

function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function showMsg(text) {
  const box = document.getElementById("msg-box");
  box.textContent = text;
  box.classList.remove("hidden");
  setTimeout(() => box.classList.add("hidden"), 4500);
}

function authHeaders() {
  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`,
  };
}

function switchAuthTab(tab) {
  const isLogin = tab === "login";
  document.getElementById("tab-login").classList.toggle("active", isLogin);
  document.getElementById("tab-register").classList.toggle("active", !isLogin);
  document.getElementById("login-form").classList.toggle("hidden", !isLogin);
  document.getElementById("register-form").classList.toggle("hidden", isLogin);
}

function switchView(viewName) {
  const views = ["catalogo", "prestamos", "admin", "inspector"];
  views.forEach((v) => {
    document.getElementById(`view-${v}`).classList.toggle("hidden", v !== viewName);
    document.getElementById(`nav-${v}`).classList.toggle("active", v === viewName);
  });

  if (viewName === "catalogo") cargarCatalogo();
  if (viewName === "prestamos") cargarPrestamos();
  if (viewName === "admin" && currentUser?.rol === "admin") {
    cargarAdminInventario();
    cargarAdminUsuarios();
  }
  if (viewName === "inspector" && currentUser?.rol === "admin") {
    cargarInspector();
  }
}

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await fetch("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: document.getElementById("login-email").value.trim(),
      password: document.getElementById("login-pass").value,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "Credenciales inválidas");
    return;
  }
  token = data.access_token;
  localStorage.setItem("biblio_token", token);
  initSession();
});

document.getElementById("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const p1 = document.getElementById("reg-pass").value;
  const p2 = document.getElementById("reg-pass2").value;
  if (p1 !== p2) {
    showMsg("Las contraseñas no coinciden");
    return;
  }
  const res = await fetch("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nombre: document.getElementById("reg-nombre").value.trim(),
      email: document.getElementById("reg-email").value.trim(),
      password: p1,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "No se pudo completar el registro");
    return;
  }
  token = data.access_token;
  localStorage.setItem("biblio_token", token);
  showMsg("Cuenta de lector creada correctamente");
  initSession();
});

function logout() {
  token = "";
  currentUser = null;
  localStorage.removeItem("biblio_token");
  document.getElementById("auth-screen").classList.remove("hidden");
  document.getElementById("app-screen").classList.add("hidden");
  document.getElementById("btn-logout").classList.add("hidden");
  document.getElementById("user-badge").textContent = "Invitado";
}

async function initSession() {
  if (!token) {
    logout();
    return;
  }
  const res = await fetch("/auth/me", { headers: authHeaders() });
  if (!res.ok) {
    logout();
    return;
  }
  currentUser = await res.json();
  const isAdmin = currentUser.rol === "admin";

  document.getElementById("user-badge").textContent = `${currentUser.nombre} (${currentUser.rol})`;
  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("app-screen").classList.remove("hidden");
  document.getElementById("btn-logout").classList.remove("hidden");

  // Control estrictamente basado en rol (RBAC en interfaz)
  document.getElementById("nav-admin").classList.toggle("hidden", !isAdmin);
  document.getElementById("nav-inspector").classList.toggle("hidden", !isAdmin);
  document.getElementById("admin-loan-box").classList.toggle("hidden", !isAdmin);
  document.getElementById("prestamos-subtitle").textContent = isAdmin
    ? "Vista global de todos los préstamos registrados en el sistema."
    : "Consulta exclusivamente tus préstamos activos y registra su devolución.";

  switchView("catalogo");
}

function renderCoverHtml(url, titulo, small = false) {
  const safeTitle = escapeHtml(titulo);
  const cls = small ? "thumb-sm" : "book-cover";
  if (!url) {
    return small ? "—" : `<div class="book-fallback">${safeTitle.slice(0, 28)}</div>`;
  }
  return `<img src="${escapeHtml(url)}" alt="Portada de ${safeTitle}" class="${cls}"
    onerror="this.outerHTML='<div class=&quot;book-fallback&quot;>${safeTitle.slice(0, 24)}</div>'" />`;
}

// ==================== CATÁLOGO DISPONIBLE ====================

async function cargarCatalogo() {
  const res = await fetch("/libros/");
  const libros = await res.json();
  const grid = document.getElementById("catalog-grid");

  if (!libros.length) {
    grid.innerHTML = `<p class="muted">No hay ejemplares disponibles en este momento.</p>`;
    return;
  }

  grid.innerHTML = libros
    .map(
      (l) => `
      <article class="book-card">
        <div class="book-top">
          ${renderCoverHtml(l.portada_url, l.titulo, false)}
          <div class="book-info">
            <h3>${escapeHtml(l.titulo)}</h3>
            <p class="book-author">${escapeHtml(l.autor)}</p>
            <p class="book-isbn">ISBN: ${escapeHtml(l.isbn)}</p>
            <span class="badge badge-ok">${l.copias_disponibles} de ${l.copias_totales} disp.</span>
          </div>
        </div>
        <div class="book-bottom">
          <span class="text-emerald" style="font-size:0.85rem; font-weight:600;">Disponible</span>
          <button class="btn btn-primary" onclick="solicitarPrestamoDirecto(${l.id})">Solicitar Préstamo</button>
        </div>
      </article>`
    )
    .join("");
}

async function solicitarPrestamoDirecto(libroId) {
  const res = await fetch("/prestamos/", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ libro_id: libroId, dias_prestamo: 7 }),
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "No se pudo solicitar el préstamo");
    return;
  }
  showMsg("Préstamo registrado por 7 días");
  cargarCatalogo();
}

// ==================== PRÉSTAMOS ====================

async function cargarPrestamos() {
  if (currentUser?.rol === "admin") {
    await prepararFormularioPrestamoAdmin();
  }
  const res = await fetch("/prestamos/", { headers: authHeaders() });
  if (!res.ok) return;
  const prestamos = await res.json();
  const tbody = document.getElementById("prestamos-tbody");

  if (!prestamos.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="muted">No hay préstamos registrados.</td></tr>`;
    return;
  }

  tbody.innerHTML = prestamos
    .map((p) => {
      const devuelto = Boolean(p.fecha_devolucion);
      const estado = devuelto
        ? `<span class="badge badge-ok">Devuelto (${escapeHtml(p.fecha_devolucion)})</span>`
        : `<span class="badge badge-warn">Activo</span>`;
      const accion = devuelto
        ? "—"
        : `<button class="btn btn-amber btn-sm" onclick="devolverPrestamo(${p.id})">Devolver Libro</button>`;
      return `
        <tr>
          <td>${p.id}</td>
          <td>${escapeHtml(p.libro_titulo || `Libro #${p.libro_id}`)}</td>
          <td>${escapeHtml(p.usuario_nombre || `Usuario #${p.usuario_id}`)}</td>
          <td>${escapeHtml(p.fecha_prestamo)}</td>
          <td>${escapeHtml(p.fecha_limite)}</td>
          <td>${estado}</td>
          <td>${accion}</td>
        </tr>`;
    })
    .join("");
}

async function prepararFormularioPrestamoAdmin() {
  const [resLibros, resUsers] = await Promise.all([
    fetch("/libros/"),
    fetch("/usuarios/", { headers: authHeaders() }),
  ]);
  if (resLibros.ok) {
    const libros = await resLibros.json();
    document.getElementById("prestamo-libro").innerHTML = libros
      .map((l) => `<option value="${l.id}">${escapeHtml(l.titulo)} (${l.copias_disponibles} disp.)</option>`)
      .join("");
  }
  if (resUsers.ok) {
    const users = await resUsers.json();
    document.getElementById("prestamo-usuario").innerHTML = users
      .filter((u) => u.activo)
      .map((u) => `<option value="${u.id}">${escapeHtml(u.nombre)} (${escapeHtml(u.email)})</option>`)
      .join("");
  }
}

document.getElementById("prestamo-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await fetch("/prestamos/", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      libro_id: parseInt(document.getElementById("prestamo-libro").value, 10),
      usuario_id: parseInt(document.getElementById("prestamo-usuario").value, 10),
      dias_prestamo: parseInt(document.getElementById("prestamo-dias").value, 10),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "Error al registrar préstamo");
    return;
  }
  showMsg("Préstamo registrado correctamente");
  cargarPrestamos();
});

async function devolverPrestamo(id) {
  const res = await fetch(`/prestamos/${id}/devolver`, { method: "PUT", headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "No se pudo devolver el ejemplar");
    return;
  }
  showMsg("Libro devuelto y stock actualizado");
  cargarPrestamos();
}

// ==================== ADMINISTRACIÓN (SOLO ADMIN) ====================

function actualizarPreviewPortada() {
  const url = document.getElementById("libro-portada").value.trim();
  const box = document.getElementById("cover-preview-box");
  if (!url) {
    box.classList.add("hidden");
    return;
  }
  document.getElementById("cover-preview-img").src = url;
  document.getElementById("cover-preview-text").textContent = url;
  box.classList.remove("hidden");
}

async function buscarISBN() {
  const isbn = document.getElementById("isbn-search").value.trim();
  if (!isbn) return;
  showMsg("Consultando Open Library por ISBN...");
  const res = await fetch(`/libros/buscar-isbn/${encodeURIComponent(isbn)}`);
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "ISBN no encontrado");
    return;
  }
  document.getElementById("libro-titulo").value = data.titulo;
  document.getElementById("libro-autor").value = data.autor;
  document.getElementById("libro-isbn").value = data.isbn;
  document.getElementById("libro-portada").value = data.portada_url || "";
  actualizarPreviewPortada();
  showMsg(`Metadatos y portada cargados desde ${data.fuente}`);
}

document.getElementById("libro-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await fetch("/libros/", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      titulo: document.getElementById("libro-titulo").value.trim(),
      autor: document.getElementById("libro-autor").value.trim(),
      isbn: document.getElementById("libro-isbn").value.trim(),
      copias_totales: parseInt(document.getElementById("libro-copias").value, 10),
      portada_url: document.getElementById("libro-portada").value.trim() || null,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "No se pudo guardar el libro");
    return;
  }
  e.target.reset();
  document.getElementById("cover-preview-box").classList.add("hidden");
  showMsg("Libro registrado en el catálogo");
  cargarAdminInventario();
});

async function cargarAdminInventario() {
  const res = await fetch("/libros/?todos=true");
  const libros = await res.json();
  const tbody = document.getElementById("admin-libros-tbody");

  tbody.innerHTML = libros
    .map((l) => {
      const estado = l.activo
        ? `<span class="badge badge-ok">Activo</span>`
        : `<span class="badge badge-off">Inactivo</span>`;
      return `
        <tr>
          <td>${renderCoverHtml(l.portada_url, l.titulo, true)}</td>
          <td><strong>${escapeHtml(l.titulo)}</strong><br><span class="muted">${escapeHtml(l.autor)}</span></td>
          <td>${escapeHtml(l.isbn)}</td>
          <td>${l.copias_disponibles} / ${l.copias_totales}</td>
          <td>${estado}</td>
          <td class="actions-cell">
            <button class="btn btn-secondary btn-sm" onclick='abrirModalLibro(${JSON.stringify(l)})'>Editar</button>
            <button class="btn btn-danger btn-sm" onclick="eliminarLibro(${l.id})">Eliminar</button>
          </td>
        </tr>`;
    })
    .join("");
}

function abrirModalLibro(libro) {
  document.getElementById("edit-libro-id").value = libro.id;
  document.getElementById("edit-libro-titulo").value = libro.titulo;
  document.getElementById("edit-libro-autor").value = libro.autor;
  document.getElementById("edit-libro-isbn").value = libro.isbn;
  document.getElementById("edit-libro-totales").value = libro.copias_totales;
  document.getElementById("edit-libro-disponibles").value = libro.copias_disponibles;
  document.getElementById("edit-libro-portada").value = libro.portada_url || "";
  document.getElementById("edit-libro-activo").checked = Boolean(libro.activo);
  document.getElementById("modal-edit-libro").classList.remove("hidden");
}

document.getElementById("edit-libro-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("edit-libro-id").value;
  const res = await fetch(`/libros/${id}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify({
      titulo: document.getElementById("edit-libro-titulo").value.trim(),
      autor: document.getElementById("edit-libro-autor").value.trim(),
      isbn: document.getElementById("edit-libro-isbn").value.trim(),
      copias_totales: parseInt(document.getElementById("edit-libro-totales").value, 10),
      copias_disponibles: parseInt(document.getElementById("edit-libro-disponibles").value, 10),
      portada_url: document.getElementById("edit-libro-portada").value.trim(),
      activo: document.getElementById("edit-libro-activo").checked,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "Error al actualizar libro");
    return;
  }
  cerrarModal("modal-edit-libro");
  showMsg("Libro actualizado correctamente");
  cargarAdminInventario();
});

async function eliminarLibro(id) {
  const res = await fetch(`/libros/${id}`, { method: "DELETE", headers: authHeaders() });
  if (!res.ok) {
    const data = await res.json();
    showMsg(data.detail || "No se pudo eliminar el libro");
    return;
  }
  showMsg("Libro eliminado del inventario");
  cargarAdminInventario();
}

document.getElementById("usuario-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await fetch("/usuarios/", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      nombre: document.getElementById("user-nombre").value.trim(),
      email: document.getElementById("user-email").value.trim(),
      password: document.getElementById("user-pass").value,
      rol: document.getElementById("user-rol").value,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "Error al crear usuario");
    return;
  }
  e.target.reset();
  showMsg("Usuario registrado correctamente");
  cargarAdminUsuarios();
});

async function cargarAdminUsuarios() {
  const res = await fetch("/usuarios/", { headers: authHeaders() });
  if (!res.ok) return;
  const usuarios = await res.json();
  const tbody = document.getElementById("admin-usuarios-tbody");

  tbody.innerHTML = usuarios
    .map((u) => {
      const estado = u.activo
        ? `<span class="badge badge-ok">Activo</span>`
        : `<span class="badge badge-off">Inactivo</span>`;
      return `
        <tr>
          <td>${u.id}</td>
          <td>${escapeHtml(u.nombre)}</td>
          <td>${escapeHtml(u.email)}</td>
          <td><span class="tag">${escapeHtml(u.rol)}</span></td>
          <td>${estado}</td>
          <td>
            <button class="btn btn-secondary btn-sm" onclick='abrirModalUsuario(${JSON.stringify(u)})'>Editar</button>
          </td>
        </tr>`;
    })
    .join("");
}

function abrirModalUsuario(user) {
  document.getElementById("edit-user-id").value = user.id;
  document.getElementById("edit-user-nombre").value = user.nombre;
  document.getElementById("edit-user-email").value = user.email;
  document.getElementById("edit-user-rol").value = user.rol;
  document.getElementById("edit-user-pass").value = "";
  document.getElementById("edit-user-activo").checked = Boolean(user.activo);
  document.getElementById("modal-edit-usuario").classList.remove("hidden");
}

document.getElementById("edit-user-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("edit-user-id").value;
  const payload = {
    nombre: document.getElementById("edit-user-nombre").value.trim(),
    email: document.getElementById("edit-user-email").value.trim(),
    rol: document.getElementById("edit-user-rol").value,
    activo: document.getElementById("edit-user-activo").checked,
  };
  const nuevaPass = document.getElementById("edit-user-pass").value;
  if (nuevaPass) payload.password = nuevaPass;

  const res = await fetch(`/usuarios/${id}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "Error al actualizar usuario");
    return;
  }
  cerrarModal("modal-edit-usuario");
  showMsg("Usuario actualizado correctamente");
  cargarAdminUsuarios();
});

function cerrarModal(modalId) {
  document.getElementById(modalId).classList.add("hidden");
}

// ==================== INSPECTOR POSTGRESQL ====================

async function cargarInspector() {
  const res = await fetch("/sistema/tablas", { headers: authHeaders() });
  if (!res.ok) return;
  inspectorData = await res.json();
  renderizarTablaInspector();
}

function seleccionarTablaInspector(tabla) {
  currentInspectorTable = tabla;
  ["usuarios", "libros", "prestamos"].forEach((t) => {
    const btn = document.getElementById(`insp-btn-${t}`);
    btn.className = t === tabla ? "btn btn-cyan" : "btn btn-secondary";
  });
  renderizarTablaInspector();
}

function renderizarTablaInspector() {
  const filtro = document.getElementById("inspector-search").value.trim().toLowerCase();
  const rows = inspectorData[currentInspectorTable] || [];
  const filtrados = filtro
    ? rows.filter((r) => JSON.stringify(r).toLowerCase().includes(filtro))
    : rows;

  document.getElementById("inspector-count").textContent =
    `Mostrando ${filtrados.length} de ${rows.length} registros en ${currentInspectorTable}`;

  const thead = document.getElementById("inspector-thead");
  const tbody = document.getElementById("inspector-tbody");

  if (!filtrados.length) {
    thead.innerHTML = "";
    tbody.innerHTML = `<tr><td class="muted">Sin registros para mostrar.</td></tr>`;
    return;
  }

  const cols = Object.keys(filtrados[0]);
  thead.innerHTML = `<tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>`;
  tbody.innerHTML = filtrados
    .map((row) => `<tr>${cols.map((c) => `<td>${escapeHtml(row[c])}</td>`).join("")}</tr>`)
    .join("");
}

async function crearCuenta() {
  const nombre = document.getElementById("reg-nombre").value;
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;

  const res = await fetch("/usuarios/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre, email, password })
  });
  const data = await res.json();
  alert(res.ok ? "Cuenta creada con éxito" : "Error: " + data.detail);
}

async function iniciarSesion() {
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;

  const res = await fetch("/login/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (res.ok) {
    alert("Bienvenido, " + data.nombre);
  } else {
    alert("Error: " + data.detail);
  }
}

initSession();