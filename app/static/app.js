let token = localStorage.getItem("biblio_token") || "";

function showMsg(text) {
  const box = document.getElementById("msg-box");
  box.textContent = text;
  box.classList.remove("hidden");
  setTimeout(() => box.classList.add("hidden"), 4500);
}

function authHeaders() {
  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
  };
}

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-pass").value;

  const res = await fetch("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "Error al iniciar sesión");
    return;
  }
  token = data.access_token;
  localStorage.setItem("biblio_token", token);
  initSession();
});

function logout() {
  token = "";
  localStorage.removeItem("biblio_token");
  document.getElementById("login-section").classList.remove("hidden");
  document.getElementById("app-section").classList.add("hidden");
  document.getElementById("btn-logout").classList.add("hidden");
  document.getElementById("user-badge").textContent = "Invitado";
}

async function initSession() {
  await cargarLibros();
  if (!token) return;

  const res = await fetch("/auth/me", { headers: authHeaders() });
  if (!res.ok) {
    logout();
    return;
  }
  const user = await res.json();
  document.getElementById("user-badge").textContent = `${user.nombre} (${user.rol})`;
  document.getElementById("login-section").classList.add("hidden");
  document.getElementById("app-section").classList.remove("hidden");
  document.getElementById("btn-logout").classList.remove("hidden");

  await Promise.all([cargarUsuarios(), cargarPrestamos()]);
}

async function buscarISBN() {
  const isbn = document.getElementById("isbn-search").value.trim();
  if (!isbn) return;
  showMsg("Consultando Open Library / Google Books...");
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
  showMsg(`Datos cargados desde ${data.fuente}`);
}

document.getElementById("libro-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    titulo: document.getElementById("libro-titulo").value,
    autor: document.getElementById("libro-autor").value,
    isbn: document.getElementById("libro-isbn").value,
    copias_totales: parseInt(document.getElementById("libro-copias").value, 10),
    portada_url: document.getElementById("libro-portada").value || null
  };
  const res = await fetch("/libros/", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "No se pudo guardar el libro");
    return;
  }
  e.target.reset();
  showMsg("Libro registrado correctamente");
  cargarLibros();
});

async function cargarLibros() {
  const res = await fetch("/libros/");
  const libros = await res.json();
  const tbody = document.getElementById("libros-tbody");
  const select = document.getElementById("prestamo-libro");
  tbody.innerHTML = "";
  select.innerHTML = "";

  libros.forEach((l) => {
    const img = l.portada_url
      ? `<img src="${l.portada_url}" class="cover-thumb" alt="Portada" />`
      : "—";
    const badge = l.copias_disponibles > 0
      ? `<span class="badge badge-ok">${l.copias_disponibles} / ${l.copias_totales}</span>`
      : `<span class="badge badge-warn">0 / ${l.copias_totales}</span>`;
    const delBtn = token
      ? `<button class="danger" onclick="eliminarLibro(${l.id})">Eliminar</button>`
      : "—";

    tbody.innerHTML += `
      <tr>
        <td>${img}</td>
        <td>${l.id}</td>
        <td>${l.titulo}</td>
        <td>${l.autor}</td>
        <td>${l.isbn}</td>
        <td>${badge}</td>
        <td>${delBtn}</td>
      </tr>`;

    if (l.copias_disponibles > 0) {
      select.innerHTML += `<option value="${l.id}">${l.titulo} (${l.copias_disponibles} disp.)</option>`;
    }
  });
}

async function eliminarLibro(id) {
  const res = await fetch(`/libros/${id}`, { method: "DELETE", headers: authHeaders() });
  if (res.ok) {
    showMsg("Libro eliminado");
    cargarLibros();
  }
}

async function cargarUsuarios() {
  const res = await fetch("/usuarios/", { headers: authHeaders() });
  if (!res.ok) return;
  const usuarios = await res.json();
  const select = document.getElementById("prestamo-usuario");
  select.innerHTML = usuarios.map((u) => `<option value="${u.id}">${u.nombre} (${u.email})</option>`).join("");
}

document.getElementById("prestamo-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    libro_id: parseInt(document.getElementById("prestamo-libro").value, 10),
    usuario_id: parseInt(document.getElementById("prestamo-usuario").value, 10),
    dias_prestamo: parseInt(document.getElementById("prestamo-dias").value, 10)
  };
  const res = await fetch("/prestamos/", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    showMsg(data.detail || "Error al crear préstamo");
    return;
  }
  showMsg("Préstamo registrado");
  await Promise.all([cargarLibros(), cargarPrestamos()]);
});

async function cargarPrestamos() {
  const res = await fetch("/prestamos/", { headers: authHeaders() });
  if (!res.ok) return;
  const prestamos = await res.json();
  const tbody = document.getElementById("prestamos-tbody");
  tbody.innerHTML = prestamos.map((p) => {
    const devuelto = Boolean(p.fecha_devolucion);
    const estado = devuelto
      ? `<span class="badge badge-ok">Devuelto (${p.fecha_devolucion})</span>`
      : `<span class="badge badge-warn">Activo</span>`;
    const accion = devuelto
      ? "—"
      : `<button class="secondary" onclick="devolverPrestamo(${p.id})">Devolver</button>`;
    return `
      <tr>
        <td>${p.id}</td>
        <td>${p.libro_id}</td>
        <td>${p.usuario_id}</td>
        <td>${p.fecha_prestamo}</td>
        <td>${p.fecha_limite}</td>
        <td>${estado}</td>
        <td>${accion}</td>
      </tr>`;
  }).join("");
}

async function devolverPrestamo(id) {
  const res = await fetch(`/prestamos/${id}/devolver`, { method: "PUT", headers: authHeaders() });
  if (res.ok) {
    showMsg("Libro devuelto correctamente");
    await Promise.all([cargarLibros(), cargarPrestamos()]);
  }
}

initSession();
