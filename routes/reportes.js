const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { jsPDF } = require('jspdf');
const autoTable = require('jspdf-autotable');

router.post('/generar', async (req, res) => {
  const { tipo } = req.body;

  try {
    if (!['diario', 'semanal', 'mensual'].includes(tipo)) {
      return res.status(400).json({ success: false, message: 'Tipo de reporte no válido' });
    }

    let datos;
    switch (tipo) {
      case 'diario':
        datos = await getDatosDiarios();
        break;
      case 'semanal':
        datos = await getDatosSemanales();
        break;
      case 'mensual':
        datos = await getDatosMensuales();
        break;
    }

    if (!datos || datos.length === 0) {
      return res.status(404).json({ success: false, message: 'No se encontraron datos' });
    }

    const pdfBuffer = generarPDF(datos, tipo);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=reporte_${tipo}.pdf`);
    res.send(pdfBuffer);

  } catch (error) {
    console.error('Error generando reporte:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error generando reporte',
      error: error.message 
    });
  }
});

async function getDatosDiarios() {
  const [rows] = await pool.query(`
    SELECT 
      DATE_FORMAT(fecha_registro, '%Y-%m-%d %H:%i') as fecha,
      ph_valor as ph,
      temperatura_valor as temperatura,
      luz_presente as luz
    FROM mediciones
    WHERE fecha_registro >= DATE_SUB(NOW(), INTERVAL 1 DAY)
    ORDER BY fecha_registro ASC
  `);
  return rows;
}

async function getDatosSemanales() {
  const [rows] = await pool.query(`
    SELECT 
      DATE_FORMAT(fecha_registro, '%Y-%m-%d') as fecha,
      AVG(ph_valor) as ph_promedio,
      AVG(temperatura_valor) as temperatura_promedio,
      AVG(luz_presente) as luz_promedio
    FROM mediciones
    WHERE fecha_registro >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    GROUP BY DATE(fecha_registro)
    ORDER BY fecha_registro ASC
  `);
  return rows;
}

async function getDatosMensuales() {
  const [rows] = await pool.query(`
    SELECT 
      CONCAT('Semana ', WEEK(fecha_registro)) as semana,
      AVG(ph_valor) as ph_promedio,
      AVG(temperatura_valor) as temperatura_promedio,
      AVG(luz_presente) as luz_promedio,
      MIN(DATE(fecha_registro)) as fecha_inicio,
      MAX(DATE(fecha_registro)) as fecha_fin
    FROM mediciones
    WHERE fecha_registro >= DATE_SUB(NOW(), INTERVAL 1 MONTH)
    GROUP BY WEEK(fecha_registro)
    ORDER BY fecha_registro ASC
  `);
  return rows;
}

function generarPDF(datos, tipo) {
  const doc = new jsPDF();
  
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 120, 108);
  doc.setFontSize(20);
  
  const titulos = {
    diario: 'Reporte Diario (Últimas 24 horas)',
    semanal: 'Reporte Semanal (Últimos 7 días)',
    mensual: 'Reporte Mensual (Últimos 30 días)'
  };
  
  doc.text(titulos[tipo], 105, 20, { align: 'center' });
  
  doc.setFontSize(12);
  doc.setTextColor(100, 100, 100);
  doc.text(`Generado el: ${new Date().toLocaleDateString()}`, 105, 30, { align: 'center' });
  
  autoTable(doc, {
    head: [getEncabezados(tipo)],
    body: prepararDatosParaTabla(datos, tipo),
    startY: 40,
    theme: 'grid',
    headStyles: {
      fillColor: [44, 120, 108],
      textColor: 255,
      fontStyle: 'bold'
    },
    styles: {
      cellPadding: 5,
      fontSize: 10,
      valign: 'middle'
    }
  });

  // Pie de página
  const pageCount = doc.internal.getNumberOfPages();
  for(let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text(
      `Página ${i} de ${pageCount}`,
      doc.internal.pageSize.width - 15,
      doc.internal.pageSize.height - 10,
      { align: 'right' }
    );
  }

  return doc.output('arraybuffer');
}

function getEncabezados(tipo) {
  const encabezados = {
    diario: ['Fecha/Hora', 'pH', 'Temperatura (°C)', 'Luz'],
    semanal: ['Fecha', 'pH Promedio', 'Temp. Promedio', 'Luz Promedio'],
    mensual: ['Semana', 'pH Promedio', 'Temp. Promedio', 'Luz Promedio', 'Periodo']
  };
  return encabezados[tipo];
}

function prepararDatosParaTabla(datos, tipo) {
  return datos.map(item => {
    const formatValue = (value, decimals) => 
      value !== null && value !== undefined ? value.toFixed(decimals) : 'N/A';

    if (tipo === 'diario') {
      return [
        item.fecha,
        formatValue(item.ph, 2),
        formatValue(item.temperatura, 1),
        item.luz ? 'Encendida' : 'Apagada'
      ];
    } else if (tipo === 'semanal') {
      return [
        item.fecha,
        formatValue(item.ph_promedio, 2),
        formatValue(item.temperatura_promedio, 1),
        formatValue(item.luz_promedio, 2)
      ];
    } else {
      return [
        item.semana,
        formatValue(item.ph_promedio, 2),
        formatValue(item.temperatura_promedio, 1),
        formatValue(item.luz_promedio, 2),
        `${item.fecha_inicio} a ${item.fecha_fin}`
      ];
    }
  });
}

router.get('/:tipo', async (req, res) => {
  const { tipo } = req.params;

  try {
    if (!['diario', 'semanal', 'mensual'].includes(tipo)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Tipo de reporte no válido' 
      });
    }

    let datos;
    switch (tipo) {
      case 'diario':
        datos = await getDatosDiarios();
        break;
      case 'semanal':
        datos = await getDatosSemanales();
        break;
      case 'mensual':
        datos = await getDatosMensuales();
        break;
    }

    res.json({
      success: true,
      data: datos
    });

  } catch (error) {
    console.error('Error obteniendo datos para reporte:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error obteniendo datos',
      error: error.message 
    });
  }
});

module.exports = router;