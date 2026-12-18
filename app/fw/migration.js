const fs = require('fs');
const path = require('path');
const db = require('./db');

const initialSchema = fs.readFileSync(path.join(__dirname, '../migrations/01_schema.sql'), 'utf8');

async function initializeSchema() {
    const client = await db.connectDB();

    try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock($1)', [183022024]);

        await client.query(initialSchema);

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        await client.release();
    }
}

module.exports = initializeSchema;