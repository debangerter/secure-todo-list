const { Pool } = require('pg');

const dbConfig = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PWD,
    database: process.env.DB_NAME
}

const pool = new Pool(dbConfig);

async function connectDB() {
    return pool.connect();
}

// TODO: Noch besser vor SQL-Injection schützen
async function executeStatement(statement, params = []) {
    const result = await pool.query(statement, params);
    return result.rows;
}

function isUuid(value) {
    return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

module.exports = { connectDB, executeStatement, isUuid };