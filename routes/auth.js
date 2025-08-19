const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'secreto_para_desarrollo';
const JWT_EXPIRES_IN = '8h';

router.post('/login', async (req, res) => {
  const { correo, password } = req.body;

router.get('/test', (req, res) => {
  res.json({ 
    success: true,
    message: 'Ruta de prueba funcionando',
    environment: process.env.NODE_ENV,
    dbHost: process.env.DB_HOST 
  });
});

  try {
    const [users] = await pool.query(
      'SELECT id, nombre, correo FROM usuarios WHERE correo = ? AND contrasena = ?',
      [correo, password]
    );

    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Correo o contraseña incorrectos' 
      });
    }

    const user = users[0];
    const token = jwt.sign(
      { id: user.id, email: user.correo },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        nombre: user.nombre,
        correo: user.correo
      }
    });

  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error en el servidor' 
    });
  }
});

router.get('/verify', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Token no proporcionado' 
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const [users] = await pool.query(
      'SELECT id FROM usuarios WHERE id = ?',
      [decoded.id]
    );

    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Usuario no encontrado' 
      });
    }

    res.json({ 
      success: true, 
      user: decoded 
    });

  } catch (error) {
    console.error('Error verificando token:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Token expirado' 
      });
    }
    
    res.status(401).json({ 
      success: false, 
      message: 'Token inválido' 
    });
  }
});

// Logout
router.post('/logout', (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Sesión cerrada exitosamente'
    });
  } catch (error) {
    console.error('Error en logout:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cerrar sesión'
    });
  }
}); 


module.exports = router;