const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function testConnection() {
  let connection;
  try {
    connection = await pool.getConnection();
    console.log('✅ Conexión exitosa a la base de datos');
    
    const [rows] = await connection.query('SHOW TABLES LIKE "usuarios"');
    if (rows.length === 0) {
      console.error('❌ La tabla "usuarios" no existe en la base de datos');
    } else {
      console.log('✅ Tabla "usuarios" encontrada');
    }
    
  } catch (err) {
    console.error('❌ Error de conexión a la base de datos:', err.message);
    console.error('Detalles de conexión usados:', {
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      database: process.env.DB_NAME
    });
  } finally {
    if (connection) connection.release();
  }
}

testConnection();

module.exports = pool;