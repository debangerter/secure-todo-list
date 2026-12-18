const fs = require('fs');
const { Pool } = require('pg');

const pool = new Pool({
    password: fs.readFileSync('/run/secrets/db_password', 'utf8')
});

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