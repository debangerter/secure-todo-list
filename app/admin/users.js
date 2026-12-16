const db = require('../fw/db');

async function getHtml() {
    let html = '';
    let result = await db.executeStatement(`
        SELECT users.id, users.username, users.password, roles.title
        FROM security.users AS users
        INNER JOIN security.permissions AS permissions ON users.id = permissions.userid
        INNER JOIN security.roles AS roles ON permissions.roleid = roles.id
        ORDER BY users.username
    `);

    html += `
    <h2>User List</h2>

    <table>
        <tr>
            <th>ID</th>
            <th>Username</th>
            <th>Role</th>
        </tr>`;

    result.map(function (record) {
        html += `<tr><td>`+record.id+`</td><td>`+record.username+`</td><td>`+record.title+`</td><input type='hidden' name='password' value='`+record.password+`' /></tr>`;
    });

    html += `
    </table>`;

    return html;
}

module.exports = { html: getHtml };