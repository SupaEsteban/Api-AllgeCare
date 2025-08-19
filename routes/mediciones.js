const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/current', async (req, res) => {
  try {
    const [latest] = await pool.query(`
      SELECT 
        ph_valor AS ph,
        temperatura_valor AS temp,
        luz_presente AS light
      FROM mediciones
      ORDER BY fecha_registro DESC
      LIMIT 1
    `);

    if (latest.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'No se encontraron datos' 
      });
    }

    res.json({
      success: true,
      ...latest[0]
    });

  } catch (error) {
    console.error('Error al obtener datos actuales:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener datos actuales',
      error: error.message
    });
  }
});

const buildQuery = (type, range, limit = 24) => {
  const columnMap = {
    ph: 'ph_valor',
    temp: 'temperatura_valor',
    light: 'luz_presente'
  };
  
  const column = columnMap[type];
  if (!column) {
    throw new Error(`Tipo de dato no válido: ${type}`);
  }

  let selectFields = '';
  let groupBy = '';
  let orderBy = 'fecha_registro DESC';

  switch(range) {
    case 'day':
      selectFields = `AVG(${column}) AS valor, HOUR(fecha_registro) AS hora`;
      groupBy = 'GROUP BY HOUR(fecha_registro)';
      orderBy = 'hora ASC';
      break;
    case 'week':
      selectFields = `AVG(${column}) AS valor, DATE_FORMAT(fecha_registro, '%W') AS dia, DATE(fecha_registro) AS fecha`;
      groupBy = 'GROUP BY DAY(fecha_registro)';
      orderBy = 'fecha ASC';
      break;
    case 'month':
      selectFields = `AVG(${column}) AS valor, CONCAT('Semana ', numero_semana) AS semana`;
      groupBy = 'GROUP BY numero_semana';
      orderBy = 'numero_semana ASC';
      break;
    default:
      selectFields = `${column} AS valor, DATE_FORMAT(fecha_registro, '%H:%i') AS hora`;
      break;
  }

  return {
    query: `SELECT ${selectFields} FROM mediciones ${groupBy} ORDER BY ${orderBy} LIMIT ?`,
    params: [parseInt(limit)]
  };
};

router.get('/:type', async (req, res) => {
  const { type } = req.params;
  const { rango = 'hours', limite = 24 } = req.query;

  try {
    const validTypes = ['ph', 'temp', 'light'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Tipo de dato no válido' 
      });
    }

    const { query, params } = buildQuery(type, rango, limite);
    const [rows] = await pool.query(query, params);

    if (rango === 'day') {
      const hoursData = Array(24).fill(null);
      
      rows.forEach(row => {
        hoursData[row.hora] = {
          valor: row.valor,
          hora: `${row.hora.toString().padStart(2, '0')}:00`
        };
      });

      const result = hoursData.map((hourData, index) => {
        return hourData ? {
          valor: hourData.valor,
          hora: hourData.hora
        } : {
          valor: null,
          hora: `${index.toString().padStart(2, '0')}:00`
        };
      }).filter(Boolean);

      return res.json({
        success: true,
        data: result
      });
    }

    res.json({
      success: true,
      data: rows
    });

  } catch (error) {
    console.error(`Error al obtener datos históricos de ${type}:`, error);
    res.status(500).json({ 
      success: false, 
      message: `Error al obtener datos de ${type}`,
      error: error.message
    });
  }
});

module.exports = router;