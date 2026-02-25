const express = require('express');
const hbs = require('hbs');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// 1. Archivos estáticos (public/)
app.use(express.static(path.join(__dirname, 'public')));

// 2. Middlewares para formularios
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Configuración Handlebars
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// Registro de partials → busca en views/partials/*.hbs
hbs.registerPartials(path.join(__dirname, 'views', 'partials'));

// Helper eq (ya lo tenías)
hbs.registerHelper('eq', function (a, b) {
    return a === b;
});

// Rutas principales
app.get('/', (req, res) => res.render('home'));
app.get('/login', (req, res) => res.render('login'));
app.get('/register', (req, res) => res.render('register'));

// Dashboard
app.get('/dashboard', (req, res) => {
    let data = { tareas: [] };
    try {
        const dataPath = path.join(__dirname, 'data.json');
        const dataRaw = fs.readFileSync(dataPath, 'utf-8');
        data = JSON.parse(dataRaw);
    } catch (err) {
        console.error('Error leyendo data.json:', err);
    }

    const listas = {
        backlog: data.tareas.filter(t => t.estado === 'Backlog'),
        doing: data.tareas.filter(t => t.estado === 'Doing'),
        review: data.tareas.filter(t => t.estado === 'Review'),
        done: data.tareas.filter(t => t.estado === 'Done')
    };

    res.render('dashboard', { listas, tareas: data.tareas });
});

// Crear nueva tarjeta
app.post('/nueva-tarjeta', (req, res) => {
  const dataPath = path.join(__dirname, 'data.json');
  let data = { tareas: [] };

  try {
    const raw = fs.readFileSync(dataPath, 'utf-8');
    data = JSON.parse(raw);
  } catch (err) {
    console.error('Error leyendo data.json:', err);
  }

  const nuevaTarjeta = {
    id: Date.now().toString().slice(-6),
    titulo: req.body.titulo?.trim() || 'Tarea sin título',
    descripcion: req.body.descripcion?.trim() || '',
    prioridad: req.body.prioridad || 'Prioridad',
    tag: req.body.tag || 'Tipo',
    estado: req.body.estado || 'Backlog',
    fecha_creacion: new Date().toLocaleDateString('es-CL'),
    fecha_inicio: null,
    fecha_fin: null,
    autor: req.body.autor?.trim() || 'Anónimo',
    responsable: req.body.responsable?.trim() || 'Sin asignar'
  };

  data.tareas.push(nuevaTarjeta);

  try {
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
    console.log('Tarea creada:', nuevaTarjeta);
  } catch (err) {
    console.error('Error guardando data.json:', err);
  }

  res.redirect('/dashboard');
});

// Eliminar
app.post('/eliminar-tarjeta/:id', (req, res) => {
    const dataPath = path.join(__dirname, 'data.json');
    let data = { tareas: [] };
    try {
        const dataRaw = fs.readFileSync(dataPath, 'utf-8');
        data = JSON.parse(dataRaw);
    } catch (err) {}

    data.tareas = data.tareas.filter(t => t.id !== req.params.id);
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');

    res.redirect('/dashboard');
});

// Editar - mostrar formulario
app.get('/editar-tarjeta/:id', (req, res) => {
    const dataPath = path.join(__dirname, 'data.json');
    let data = { tareas: [] };
    try {
        const dataRaw = fs.readFileSync(dataPath, 'utf-8');
        data = JSON.parse(dataRaw);
    } catch (err) {}

    const tarea = data.tareas.find(t => t.id === req.params.id);
    if (!tarea) return res.redirect('/dashboard');

    res.render('editar', { tarea });
});

// Procesar edición
app.post('/actualizar-tarjeta/:id', (req, res) => {
    const dataPath = path.join(__dirname, 'data.json');
    let data = { tareas: [] };
    try {
        const dataRaw = fs.readFileSync(dataPath, 'utf-8');
        data = JSON.parse(dataRaw);
    } catch (err) {}

    const index = data.tareas.findIndex(t => t.id === req.params.id);
    if (index !== -1) {
        data.tareas[index] = {
            ...data.tareas[index],
            titulo: req.body.titulo,
            descripcion: req.body.descripcion,
            estado: req.body.estado,
            prioridad: req.body.prioridad
        };
        fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
    }

    res.redirect('/dashboard');
});

// Registro
app.post('/register', (req, res) => {
    const usuariosPath = path.join(__dirname, 'usuarios.json');
    let usuarios = [];
    try {
        const raw = fs.readFileSync(usuariosPath, 'utf-8');
        usuarios = JSON.parse(raw);
    } catch (err) {}

    const nuevoUsuario = {
        id: Date.now().toString(),
        nombre: req.body.nombre,
        email: req.body.email,
        password: req.body.password  
    };

    usuarios.push(nuevoUsuario);
    fs.writeFileSync(usuariosPath, JSON.stringify(usuarios, null, 2), 'utf-8');

    res.redirect('/login');
});

// Login (simulado)
app.post('/login', (req, res) => {
    res.redirect('/dashboard');
});

app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
});

app.post('/mover-tarjeta', (req, res) => {
  const { id, nuevoEstado } = req.body;

  const dataPath = path.join(__dirname, 'data.json');
  let data = { tareas: [] };
  try {
    data = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  } catch (e) {}

  const tarea = data.tareas.find(t => t.id === id);
  if (tarea) {
    tarea.estado = nuevoEstado;
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
    res.status(200).json({ success: true });
  } else {
    res.status(404).json({ success: false });
  }
});