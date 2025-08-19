const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcrypt');


const SECRET_PASSWORD = "ElSupa"; 

router.post('/', async (req, res) => {
  try {
    const { nombre, correo, contrasena, rol, secretPassword } = req.body;

    if (secretPassword !== SECRET_PASSWORD) {
      return res.status(403).json({
        success: false,
        message: "Contraseña secreta incorrecta"
      });
    }

    if (!nombre || !correo || !contrasena || !rol) {
      return res.status(400).json({
        success: false,
        message: "Todos los campos son requeridos"
      });
    }

    const hashedPassword = await bcrypt.hash(contrasena, 10);
    const [result] = await db.query(
      'INSERT INTO usuarios (nombre, correo, contrasena, rol, fecha_creacion) VALUES (?, ?, ?, ?, NOW())',
      [nombre, correo, hashedPassword, rol]
    );

    res.status(201).json({
      success: true,
      message: "Usuario registrado exitosamente",
      userId: result.insertId
    });

  } catch (error) {
    console.error('Error al registrar usuario:', error);
    res.status(500).json({
      success: false,
      message: "Error al registrar el usuario"
    });
  }
});

module.exports = router;