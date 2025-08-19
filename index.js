const express = require('express');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const cors = require('cors');
app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

const authRoutes = require('./routes/auth');
const medicionesRoutes = require('./routes/mediciones'); 
const reportesRoutes = require('./routes/reportes'); 
const alertasRoutes = require('./routes/alertas'); 
const usuariosRoutes = require('./routes/usuarios'); 


const authMiddleware = require('./middleware/authMiddleware');

app.use('/api/auth', authRoutes);
app.use('/api/mediciones', authMiddleware, medicionesRoutes); 
app.use('/api/reportes', reportesRoutes); 
app.use('/api/alertas', alertasRoutes); 
app.use('/api/usuarios', usuariosRoutes);

app.get('/api/status', (req, res) => {
  res.json({ 
    status: 'online',
    serverTime: new Date().toISOString(),
    routesAvailable: [
      '/api/auth/login',
      '/api/auth/test',
      '/api/mediciones/current',
      '/api/mediciones/:type'
    ]
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log('🔍 Rutas disponibles:');
});