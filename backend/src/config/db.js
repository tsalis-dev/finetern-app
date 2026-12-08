const mysql = require('mysql2/promise');
require('dotenv').config({ path: require('node:path').join(__dirname, '../../.env'), quiet: true });

function parseBoolean(value) {
  if (value === undefined || value === null || value === '') return null;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'require', 'required'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'disable', 'disabled'].includes(normalized)) return false;
  return null;
}

function getDbConfig(env = process.env) {
  const urlString = env.DATABASE_URL || env.MYSQL_URL || env.MYSQL_PUBLIC_URL;
  let host = env.DB_HOST || env.MYSQLHOST || 'localhost';
  let port = Number(env.DB_PORT || env.MYSQLPORT) || 3306;
  let user = env.DB_USER || env.MYSQLUSER || 'root';
  let password = env.DB_PASS ?? env.MYSQLPASSWORD ?? '';
  let database = env.DB_NAME || env.MYSQLDATABASE || 'finetern_db';
  let urlSsl = null;

  if (urlString && !env.DB_HOST) {
    try {
      const parsed = new URL(urlString);
      host = parsed.hostname || host;
      port = Number(parsed.port) || port;
      user = decodeURIComponent(parsed.username || user);
      password = decodeURIComponent(parsed.password || password);
      const dbPath = parsed.pathname.replace(/^\/+/, '');
      if (dbPath) database = decodeURIComponent(dbPath);
      const sslMode = parsed.searchParams.get('ssl-mode') || parsed.searchParams.get('sslmode') || parsed.searchParams.get('ssl');
      urlSsl = parseBoolean(sslMode);
    } catch {
      // Fallback to discrete env vars if URL is malformed.
    }
  }

  const sslEnabled = parseBoolean(env.DB_SSL) ?? urlSsl ?? false;
  const rejectUnauthorized = parseBoolean(env.DB_SSL_REJECT_UNAUTHORIZED);
  const ssl = sslEnabled
    ? { rejectUnauthorized: rejectUnauthorized ?? true }
    : undefined;

  return {
    host,
    port,
    user,
    password,
    database,
    ...(ssl ? { ssl } : {}),
  };
}

const baseConfig = getDbConfig();
const pool = mysql.createPool({
  ...baseConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
});

/**
 * Memverifikasi konektivitas ke database MySQL
 */
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    await connection.query('SELECT 1 + 1 AS result');
    connection.release();
    return {
      connected: true,
      message: 'MySQL pool successfully connected to ' + baseConfig.database,
    };
  } catch (error) {
    return {
      connected: false,
      message: error.message,
    };
  }
}

module.exports = {
  getDbConfig,
  pool,
  testConnection,
};
