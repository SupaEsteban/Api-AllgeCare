const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const [alertas] = await db.query(`
      SELECT id, fecha_alerta, hora_alerta, comentarios, ph_valor, luz_detectada, temperatura 
      FROM alertas 
      ORDER BY fecha_alerta DESC, hora_alerta DESC 
      LIMIT ? OFFSET ?
    `, [parseInt(limit), parseInt(offset)]);

    const [[{ total }]] = await db.query('SELECT COUNT(*) as total FROM alertas');

    res.json({
      success: true,
      data: alertas,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total
      }
    });
  } catch (error) {
    console.error('Error al obtener alertas:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener las alertas' 
    });
  }
});

router.get('/ultimas', authMiddleware, async (req, res) => {
  try {
    const { limit = 5 } = req.query;

    const [alertas] = await db.query(`
      SELECT id, fecha_alerta, hora_alerta, comentarios, ph_valor, luz_detectada, temperatura 
      FROM alertas 
      ORDER BY fecha_alerta DESC, hora_alerta DESC 
      LIMIT ?
    `, [parseInt(limit)]);

    res.json({
      success: true,
      data: alertas
    });
  } catch (error) {
    console.error('Error al obtener últimas alertas:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener las últimas alertas' 
    });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query(`
      DELETE FROM alertas 
      WHERE id = ?
    `, [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Alerta no encontrada' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Alerta eliminada correctamente' 
    });
  } catch (error) {
    console.error('Error al eliminar alerta:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al eliminar la alerta' 
    });
  }
});

module.exports = router;