const fs = require('fs');
const db = require('./db');
const {hashPassword} = require('../security/crypt');

const adminName = process.env.ADMIN_NAME;

async function initializeData() {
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
            const adminPassword = fs.readFileSync('/run/secrets/admin_password', 'utf8');

            if (adminName === undefined || adminName === '' || adminPassword === undefined || adminPassword === '') {
                throw new Error('ADMIN_NAME and ADMIN_PASSWORD environment variables must be set');
            }

            // create roles
            await client.query(`
                INSERT INTO security.roles (id, title) VALUES
                    (gen_random_uuid(), 'User'),
                    (gen_random_uuid(), 'Admin');
            `);

            // create admin user
            await client.query(`
                INSERT INTO security.users (username, password) VALUES
                    ($1, $2);
            `, [adminName, await hashPassword(adminPassword)]);

            // set admin role
            await client.query(`
                INSERT INTO security.permissions (userid, roleid)
                SELECT users.id, roles.id
                FROM security.users AS users
                JOIN security.roles AS roles ON roles.title = 'Admin'
                WHERE users.username = $1;
            `, [adminName]);
        }

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

module.exports = initializeData;