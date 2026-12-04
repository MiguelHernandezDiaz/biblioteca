import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';

type UserRole = 'admin' | 'lector';

interface UsuarioRecord {
  id: number;
  nombre: string;
  email: string;
  passwordHash: string;
  rol: UserRole;
  activo: boolean;
  creado_en: string;
}

interface LibroRecord {
  id: number;
  titulo: string;
  autor: string;
  isbn: string;
  copias_totales: number;
  copias_disponibles: number;
  portada_url: string | null;
  activo: boolean;
  creado_en: string;
}

interface PrestamoRecord {
  id: number;
  libro: number;
  usuario: number;
  fecha_prestamo: string;
  fecha_limite: string;
  fecha_devolucion: string | null;
  estado: 'activo' | 'devuelto';
}

interface TokenPayload {
  sub: number;
  email: string;
  rol: UserRole;
  jti: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  currentUser?: UsuarioRecord;
  tokenPayload?: TokenPayload;
}

const PORT = 3000;
const HOST = '0.0.0.0';
const SECRET_KEY = process.env.SECRET_KEY || crypto.randomBytes(32).toString('hex');

const usuarios: UsuarioRecord[] = [];
const libros: LibroRecord[] = [];
const prestamos: PrestamoRecord[] = [];
const revokedTokenIds = new Set<string>();

let nextUsuarioId = 1;
let nextLibroId = 1;
let nextPrestamoId = 1;

function normalizeEmail(email: unknown): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function normalizeIsbn(isbn: unknown): string {
  return String(isbn ?? '').replace(/[^0-9Xx]/g, '').toUpperCase();
}

function sanitizeCoverUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;

  if (storedHash.startsWith('pbkdf2_sha256$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 4) return false;
    const iterations = Number(parts[1]);
    const salt = parts[2];
    const expectedB64 = parts[3];
    if (!Number.isFinite(iterations) || iterations <= 0 || !salt || !expectedB64) return false;

    const derived = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
    const expectedBuf = Buffer.from(expectedB64, 'base64');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  }

  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const salt = parts[1];
    const expectedHex = parts[2];
    if (!salt || !expectedHex) return false;

    const derived = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  }

  return false;
}

function createAccessToken(user: UsuarioRecord, expiresInSeconds = 86400): string {
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    rol: user.rol,
    jti: crypto.randomUUID(),
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  };
  const b64Payload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SECRET_KEY)
    .update(b64Payload)
    .digest('base64url');
  return `${b64Payload}.${signature}`;
}

function verifyAccessToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64Payload, providedSig] = parts;
  if (!b64Payload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SECRET_KEY)
    .update(b64Payload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(b64Payload, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.sub || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (revokedTokenIds.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function sanitizeUser(u: UsuarioRecord) {
  return {
    id: u.id,
    nombre: u.nombre,
    email: u.email,
    rol: u.rol,
    activo: u.activo,
    creado_en: u.creado_en,
  };
}

function serializePrestamo(p: PrestamoRecord) {
  const libro = libros.find((l) => l.id === p.libro);
  const usuario = usuarios.find((u) => u.id === p.usuario);
  return {
    id: p.id,
    libro: p.libro,
    libro_titulo: libro?.titulo ?? `Libro #${p.libro}`,
    usuario: p.usuario,
    usuario_nombre: usuario?.nombre ?? `Usuario #${p.usuario}`,
    fecha_prestamo: p.fecha_prestamo,
    fecha_limite: p.fecha_limite,
    fecha_devolucion: p.fecha_devolucion,
    estado: p.estado,
  };
}

function seedFromInitialData(): void {
  const fixturePath = path.join(process.cwd(), 'datos_iniciales.json');
  if (fs.existsSync(fixturePath)) {
    try {
      const raw = fs.readFileSync(fixturePath, 'utf8');
      const items = JSON.parse(raw) as Array<{
        model: string;
        pk: number;
        fields: Record<string, unknown>;
      }>;

      for (const item of items) {
        if (item.model === 'app.usuario') {
          const email = normalizeEmail(item.fields.email);
          const rol: UserRole = item.fields.rol === 'admin' ? 'admin' : 'lector';
          usuarios.push({
            id: Number(item.pk),
            nombre: String(item.fields.nombre ?? 'Usuario'),
            email,
            passwordHash: String(item.fields.password ?? ''),
            rol,
            activo: Boolean(item.fields.activo ?? true),
            creado_en: String(item.fields.creado_en ?? new Date().toISOString()),
          });
          nextUsuarioId = Math.max(nextUsuarioId, Number(item.pk) + 1);
        } else if (item.model === 'app.libro') {
          const isbn = normalizeIsbn(item.fields.isbn);
          libros.push({
            id: Number(item.pk),
            titulo: String(item.fields.titulo ?? ''),
            autor: String(item.fields.autor ?? ''),
            isbn,
            copias_totales: Number(item.fields.copias_totales ?? 1),
            copias_disponibles: Number(item.fields.copias_disponibles ?? 1),
            portada_url: sanitizeCoverUrl(item.fields.portada_url),
            activo: Boolean(item.fields.activo ?? true),
            creado_en: String(item.fields.creado_en ?? new Date().toISOString()),
          });
          nextLibroId = Math.max(nextLibroId, Number(item.pk) + 1);
        } else if (item.model === 'app.prestamo') {
          const estado = item.fields.estado === 'devuelto' ? 'devuelto' : 'activo';
          prestamos.push({
            id: Number(item.pk),
            libro: Number(item.fields.libro),
            usuario: Number(item.fields.usuario),
            fecha_prestamo: String(item.fields.fecha_prestamo ?? new Date().toISOString()),
            fecha_limite: String(item.fields.fecha_limite ?? new Date().toISOString()),
            fecha_devolucion: item.fields.fecha_devolucion ? String(item.fields.fecha_devolucion) : null,
            estado,
          });
          nextPrestamoId = Math.max(nextPrestamoId, Number(item.pk) + 1);
        }
      }
    } catch (err) {
      console.warn('No se pudo cargar datos_iniciales.json:', err);
    }
  }

  const envAdminEmail = normalizeEmail(process.env.ADMIN_EMAIL);
  const envAdminPass = process.env.ADMIN_PASSWORD;
  if (envAdminEmail && envAdminPass) {
    const existing = usuarios.find((u) => u.email === envAdminEmail);
    if (existing) {
      existing.passwordHash = hashPassword(envAdminPass);
      existing.rol = 'admin';
      existing.activo = true;
    } else {
      usuarios.push({
        id: nextUsuarioId++,
        nombre: 'Administrador Biblioteca',
        email: envAdminEmail,
        passwordHash: hashPassword(envAdminPass),
        rol: 'admin',
        activo: true,
        creado_en: new Date().toISOString(),
      });
    }
  }

  const envLectorEmail = normalizeEmail(process.env.LECTOR_EMAIL);
  const envLectorPass = process.env.LECTOR_PASSWORD;
  if (envLectorEmail && envLectorPass) {
    const existing = usuarios.find((u) => u.email === envLectorEmail);
    if (existing) {
      existing.passwordHash = hashPassword(envLectorPass);
      existing.activo = true;
    } else {
      usuarios.push({
        id: nextUsuarioId++,
        nombre: 'Estudiante Lector',
        email: envLectorEmail,
        passwordHash: hashPassword(envLectorPass),
        rol: 'lector',
        activo: true,
        creado_en: new Date().toISOString(),
      });
    }
  }
}

function getAuthTokenFromReq(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = getAuthTokenFromReq(req);
  if (!token) {
    res.status(401).json({ error: 'Debes iniciar sesión.' });
    return;
  }
  const payload = verifyAccessToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sesión inválida o expirada.' });
    return;
  }
  const user = usuarios.find((u) => u.id === payload.sub && u.activo);
  if (!user) {
    res.status(401).json({ error: 'Usuario inactivo o no encontrado.' });
    return;
  }
  req.currentUser = user;
  req.tokenPayload = payload;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.currentUser || req.currentUser.rol !== 'admin') {
      res.status(403).json({ error: 'Acceso exclusivo para administradores.' });
      return;
    }
    next();
  });
}

seedFromInitialData();

const app = express();
app.use(express.json());
app.use('/assets', express.static(path.join(process.cwd(), 'public', 'assets')));
app.use(express.static(path.join(process.cwd(), 'public')));

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', servicio: 'biblioteca-api' });
});

app.get('/', (_req: Request, res: Response) => {
  res.sendFile(path.join(process.cwd(), 'public', 'index.html'));
});

// ==================== AUTENTICACIÓN Y REGISTRO ====================

app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ ok: false, error: 'Debes ingresar correo y contraseña.' });
    return;
  }

  const usuario = usuarios.find((u) => u.email === email && u.activo);
  if (!usuario || !verifyPassword(password, usuario.passwordHash)) {
    res.status(401).json({ ok: false, error: 'Correo o contraseña incorrectos.' });
    return;
  }

  const accessToken = createAccessToken(usuario);
  res.json({ ok: true, user: sanitizeUser(usuario), access_token: accessToken });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const nombre = typeof req.body?.nombre === 'string' ? req.body.nombre.trim() : '';
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!nombre || !email || !password) {
    res.status(400).json({ ok: false, error: 'Completa tu nombre, correo y contraseña.' });
    return;
  }
  if (password.length < 4) {
    res.status(400).json({ ok: false, error: 'La contraseña debe tener al menos 4 caracteres.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ ok: false, error: 'Ingresa un correo electrónico válido.' });
    return;
  }
  if (usuarios.some((u) => u.email === email)) {
    res.status(400).json({ ok: false, error: 'Este correo ya está registrado.' });
    return;
  }

  const nuevo: UsuarioRecord = {
    id: nextUsuarioId++,
    nombre,
    email,
    passwordHash: hashPassword(password),
    rol: 'lector',
    activo: true,
    creado_en: new Date().toISOString(),
  };
  usuarios.push(nuevo);

  const accessToken = createAccessToken(nuevo);
  res.status(201).json({ ok: true, user: sanitizeUser(nuevo), access_token: accessToken });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const token = getAuthTokenFromReq(req);
  if (token) {
    const payload = verifyAccessToken(token);
    if (payload?.jti) {
      revokedTokenIds.add(payload.jti);
    }
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', (req: AuthenticatedRequest, res: Response) => {
  const token = getAuthTokenFromReq(req);
  if (!token) {
    res.status(401).json({ authenticated: false });
    return;
  }
  const payload = verifyAccessToken(token);
  if (!payload) {
    res.status(401).json({ authenticated: false });
    return;
  }
  const usuario = usuarios.find((u) => u.id === payload.sub && u.activo);
  if (!usuario) {
    res.status(401).json({ authenticated: false });
    return;
  }
  res.json({ authenticated: true, user: sanitizeUser(usuario) });
});

// ==================== GESTIÓN DE USUARIOS (SOLO ADMIN) ====================

app.get('/api/usuarios', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const ordered = [...usuarios].sort((a, b) => a.id - b.id).map(sanitizeUser);
  res.json(ordered);
});

app.post('/api/usuarios', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const nombre = typeof req.body?.nombre === 'string' ? req.body.nombre.trim() : '';
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const rol: UserRole = req.body?.rol === 'admin' ? 'admin' : 'lector';

  if (!nombre || !email || !password) {
    res.status(400).json({ error: 'Nombre, correo y contraseña son obligatorio.' });
    return;
  }
  if (password.length < 4) {
    res.status(400).json({ error: 'La contraseña debe tener al menos 4 caracteres.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
    return;
  }
  if (usuarios.some((u) => u.email === email)) {
    res.status(400).json({ error: 'Ya existe un usuario con ese correo.' });
    return;
  }

  const nuevo: UsuarioRecord = {
    id: nextUsuarioId++,
    nombre,
    email,
    passwordHash: hashPassword(password),
    rol,
    activo: true,
    creado_en: new Date().toISOString(),
  };
  usuarios.push(nuevo);
  res.status(201).json(sanitizeUser(nuevo));
});

app.patch('/api/usuarios/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const usuario = usuarios.find((u) => u.id === id);
  if (!usuario) {
    res.status(404).json({ error: 'Usuario no encontrado.' });
    return;
  }

  const actual = req.currentUser!;
  if (usuario.id === actual.id) {
    if (req.body?.activo === false || (req.body?.rol && req.body.rol !== 'admin')) {
      res.status(400).json({
        error: 'No puedes desactivar o quitar el rol admin de tu propia cuenta.',
      });
      return;
    }
  }

  if (typeof req.body?.email === 'string') {
    const emailNorm = normalizeEmail(req.body.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      res.status(400).json({ error: 'Correo electrónico inválido.' });
      return;
    }
    if (usuarios.some((u) => u.email === emailNorm && u.id !== id)) {
      res.status(400).json({ error: 'Ese correo ya pertenece a otro usuario.' });
      return;
    }
    usuario.email = emailNorm;
  }

  if (typeof req.body?.nombre === 'string' && req.body.nombre.trim()) {
    usuario.nombre = req.body.nombre.trim();
  }
  if (req.body?.rol === 'admin' || req.body?.rol === 'lector') {
    usuario.rol = req.body.rol;
  }
  if (typeof req.body?.activo === 'boolean') {
    usuario.activo = req.body.activo;
  }
  if (typeof req.body?.password === 'string' && req.body.password.trim()) {
    if (req.body.password.length < 4) {
      res.status(400).json({ error: 'La contraseña debe tener al menos 4 caracteres.' });
      return;
    }
    usuario.passwordHash = hashPassword(req.body.password);
  }

  res.json(sanitizeUser(usuario));
});

// ==================== CATÁLOGO, OPEN LIBRARY Y EDICIÓN DE LIBROS ====================

app.get('/api/libros/buscar-isbn/:isbn', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const isbn = normalizeIsbn(req.params.isbn);
  if (!isbn || !/^[0-9Xx]{4,20}$/.test(isbn)) {
    res.status(400).json({ error: 'ISBN inválido.' });
    return;
  }

  const coverFallback = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;

  try {
    const olUrl = `https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(isbn)}&format=json&jscmd=data`;
    const olRes = await fetch(olUrl, { signal: AbortSignal.timeout(5000) });
    if (olRes.ok) {
      const olData = (await olRes.json()) as Record<
        string,
        {
          title?: string;
          authors?: Array<{ name?: string }>;
          cover?: { large?: string; medium?: string; small?: string };
        }
      >;
      const info = olData[`ISBN:${isbn}`];
      if (info) {
        const autor = (info.authors ?? []).map((a) => a.name).filter(Boolean).join(', ');
        const portada =
          sanitizeCoverUrl(info.cover?.large) ||
          sanitizeCoverUrl(info.cover?.medium) ||
          sanitizeCoverUrl(info.cover?.small) ||
          coverFallback;
        res.json({
          found: true,
          fuente: 'Open Library',
          isbn,
          titulo: info.title || '',
          autor,
          portada_url: portada,
        });
        return;
      }
    }
  } catch {
    // fallback below
  }

  try {
    const gbUrl = `https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(isbn)}`;
    const gbRes = await fetch(gbUrl, { signal: AbortSignal.timeout(5000) });
    if (gbRes.ok) {
      const gbData = (await gbRes.json()) as {
        items?: Array<{
          volumeInfo?: {
            title?: string;
            authors?: string[];
            imageLinks?: { thumbnail?: string };
          };
        }>;
      };
      const first = gbData.items?.[0]?.volumeInfo;
      if (first) {
        const rawThumb = first.imageLinks?.thumbnail?.replace(/^http:\/\//, 'https://');
        res.json({
          found: true,
          fuente: 'Google Books',
          isbn,
          titulo: first.title || '',
          autor: (first.authors ?? []).join(', '),
          portada_url: sanitizeCoverUrl(rawThumb) || coverFallback,
        });
        return;
      }
    }
  } catch {
    // fallback below
  }

  res.json({
    found: false,
    fuente: 'Open Library',
    isbn,
    titulo: '',
    autor: '',
    portada_url: coverFallback,
  });
});

app.get('/api/libros', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const actual = req.currentUser!;
  const incluirTodos = req.query.todos === '1' && actual.rol === 'admin';
  const result = (incluirTodos
    ? libros
    : libros.filter((l) => l.activo && l.copias_disponibles > 0)
  )
    .slice()
    .sort((a, b) => a.id - b.id);
  res.json(result);
});

app.post('/api/libros', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const titulo = typeof req.body?.titulo === 'string' ? req.body.titulo.trim() : '';
  const autor = typeof req.body?.autor === 'string' ? req.body.autor.trim() : '';
  const isbn = normalizeIsbn(req.body?.isbn);
  const copiasTotales = Number(req.body?.copias_totales ?? 1);

  if (!titulo || !autor || !isbn) {
    res.status(400).json({ error: 'Título, autor e ISBN son obligatorios.' });
    return;
  }
  if (!Number.isInteger(copiasTotales) || copiasTotales < 1) {
    res.status(400).json({ error: 'Las copias totales deben ser al menos 1.' });
    return;
  }
  if (libros.some((l) => l.isbn === isbn)) {
    res.status(400).json({ error: 'Ya existe un libro registrado con ese ISBN.' });
    return;
  }

  const portada = sanitizeCoverUrl(req.body?.portada_url) || `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
  const nuevo: LibroRecord = {
    id: nextLibroId++,
    titulo,
    autor,
    isbn,
    copias_totales: copiasTotales,
    copias_disponibles: copiasTotales,
    portada_url: portada,
    activo: true,
    creado_en: new Date().toISOString(),
  };
  libros.push(nuevo);
  res.status(201).json(nuevo);
});

app.patch('/api/libros/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const libro = libros.find((l) => l.id === id);
  if (!libro) {
    res.status(404).json({ error: 'Libro no encontrado.' });
    return;
  }

  if (typeof req.body?.isbn === 'string') {
    const isbnNorm = normalizeIsbn(req.body.isbn);
    if (!isbnNorm) {
      res.status(400).json({ error: 'El ISBN no puede estar vacío.' });
      return;
    }
    if (libros.some((l) => l.isbn === isbnNorm && l.id !== id)) {
      res.status(400).json({ error: 'Otro libro ya tiene ese ISBN.' });
      return;
    }
    const oldIsbn = libro.isbn;
    libro.isbn = isbnNorm;
    if (
      oldIsbn !== isbnNorm &&
      (!req.body?.portada_url || (libro.portada_url && libro.portada_url.includes('covers.openlibrary.org')))
    ) {
      libro.portada_url = `https://covers.openlibrary.org/b/isbn/${isbnNorm}-L.jpg`;
    }
  }

  if (typeof req.body?.titulo === 'string' && req.body.titulo.trim()) {
    libro.titulo = req.body.titulo.trim();
  }
  if (typeof req.body?.autor === 'string' && req.body.autor.trim()) {
    libro.autor = req.body.autor.trim();
  }
  if (req.body?.portada_url !== undefined) {
    libro.portada_url =
      sanitizeCoverUrl(req.body.portada_url) || `https://covers.openlibrary.org/b/isbn/${libro.isbn}-L.jpg`;
  }
  if (typeof req.body?.activo === 'boolean') {
    libro.activo = req.body.activo;
  }

  const nuevasTotales =
    req.body?.copias_totales !== undefined ? Number(req.body.copias_totales) : libro.copias_totales;
  const nuevasDisp =
    req.body?.copias_disponibles !== undefined
      ? Number(req.body.copias_disponibles)
      : Math.min(libro.copias_disponibles, nuevasTotales);

  if (!Number.isInteger(nuevasTotales) || nuevasTotales < 0 || !Number.isInteger(nuevasDisp) || nuevasDisp < 0) {
    res.status(400).json({ error: 'Cantidad de copias inválida.' });
    return;
  }
  if (nuevasDisp > nuevasTotales) {
    res.status(400).json({ error: 'Las copias disponibles no pueden superar las copias totales.' });
    return;
  }

  libro.copias_totales = nuevasTotales;
  libro.copias_disponibles = nuevasDisp;
  res.json(libro);
});

// ==================== PRÉSTAMOS Y DEVOLUCIONES ====================

app.get('/api/prestamos', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const actual = req.currentUser!;
  const activos = prestamos
    .filter((p) => p.estado === 'activo' && (actual.rol === 'admin' || p.usuario === actual.id))
    .sort((a, b) => new Date(b.fecha_prestamo).getTime() - new Date(a.fecha_prestamo).getTime())
    .map(serializePrestamo);
  res.json(activos);
});

app.post('/api/prestamos', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const actual = req.currentUser!;
  const libroId = Number(req.body?.libro_id);
  const diasRaw = Number(req.body?.dias ?? 7);
  const dias = Math.max(1, Math.min(Number.isFinite(diasRaw) ? Math.trunc(diasRaw) : 7, 90));
  const targetUserId =
    actual.rol === 'admin' && req.body?.usuario_id ? Number(req.body.usuario_id) : actual.id;

  const libro = libros.find((l) => l.id === libroId && l.activo);
  if (!libro) {
    res.status(404).json({ error: 'Libro no encontrado.' });
    return;
  }
  if (libro.copias_disponibles <= 0) {
    res.status(400).json({ error: 'No quedan copias disponibles de este libro.' });
    return;
  }

  const usuarioDestino = usuarios.find((u) => u.id === targetUserId && u.activo);
  if (!usuarioDestino) {
    res.status(404).json({ error: 'Usuario no encontrado.' });
    return;
  }

  libro.copias_disponibles -= 1;
  const ahora = new Date();
  const limite = new Date(ahora.getTime() + dias * 86400 * 1000);
  const nuevo: PrestamoRecord = {
    id: nextPrestamoId++,
    libro: libro.id,
    usuario: usuarioDestino.id,
    fecha_prestamo: ahora.toISOString(),
    fecha_limite: limite.toISOString(),
    fecha_devolucion: null,
    estado: 'activo',
  };
  prestamos.push(nuevo);
  res.status(201).json(serializePrestamo(nuevo));
});

app.post('/api/prestamos/:id/devolver', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const actual = req.currentUser!;
  const id = Number(req.params.id);
  const prestamo = prestamos.find((p) => p.id === id && p.estado === 'activo');
  if (!prestamo) {
    res.status(404).json({ error: 'Préstamo activo no encontrado.' });
    return;
  }
  if (actual.rol !== 'admin' && prestamo.usuario !== actual.id) {
    res.status(403).json({ error: 'No autorizado para devolver este préstamo.' });
    return;
  }

  prestamo.estado = 'devuelto';
  prestamo.fecha_devolucion = new Date().toISOString();

  const libro = libros.find((l) => l.id === prestamo.libro);
  if (libro) {
    libro.copias_disponibles = Math.min(libro.copias_totales, libro.copias_disponibles + 1);
  }

  res.json({ ok: true, mensaje: 'Libro devuelto correctamente.' });
});

// ==================== INSPECTOR (SOLO ADMIN) ====================

app.get('/api/sistema/tablas', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const filasUsuarios = [...usuarios]
    .sort((a, b) => a.id - b.id)
    .map((u) => ({
      id: u.id,
      nombre: u.nombre,
      email: u.email,
      rol: u.rol,
      activo: u.activo,
    }));

  const filasLibros = [...libros]
    .sort((a, b) => a.id - b.id)
    .map((l) => ({
      id: l.id,
      titulo: l.titulo,
      autor: l.autor,
      isbn: l.isbn,
      copias_totales: l.copias_totales,
      copias_disponibles: l.copias_disponibles,
      portada_url: l.portada_url,
      activo: l.activo,
    }));

  const filasPrestamos = [...prestamos]
    .sort((a, b) => a.id - b.id)
    .map((p) => ({
      id: p.id,
      libro_id: p.libro,
      usuario_id: p.usuario,
      fecha_prestamo: p.fecha_prestamo,
      fecha_limite: p.fecha_limite,
      fecha_devolucion: p.fecha_devolucion,
      estado: p.estado,
    }));

  res.json({
    tablas: {
      usuarios: { total: filasUsuarios.length, filas: filasUsuarios },
      libros: { total: filasLibros.length, filas: filasLibros },
      prestamos: { total: filasPrestamos.length, filas: filasPrestamos },
    },
  });
});

app.listen(PORT, HOST, () => {
  console.log(`Biblioteca server running at http://${HOST}:${PORT}`);
});
