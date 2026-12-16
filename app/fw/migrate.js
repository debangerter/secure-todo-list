const fs = require('fs');
const path = require('path');
const db = require('./db');

const initialData = fs.readFileSync(path.join(__dirname, '../migrations/001_initial_data.sql'), 'utf8');

async function migrate() {
    const client = await db.connectDB();

    try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock($1)', [183022024]);

        const result = await client.query(`
            SELECT NOT EXISTS (SELECT 1 FROM security.users)
                AND NOT EXISTS (SELECT 1 FROM security.roles)
                AND NOT EXISTS (SELECT 1 FROM security.permissions) AS is_empty
        `);

        if (result.rows[0].is_empty) {
            await client.query(initialData);
        }

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

module.exports = migrate;