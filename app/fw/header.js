const login = require('../login');
const db = require('../fw/db');

async function getHtml(req) {
    let content = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TBZ 'Secure' App</title>
    <link rel="stylesheet" href="/style.css" />
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.4.0/jquery.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jquery-validate/1.19.1/jquery.validate.min.js"></script>
</head>
<body>
    <header>
        <div>This is the insecure m183 test app</div>`;

    let id = 0;
    let roleTitle = '';
    if(db.isUuid(req.cookies.userid)) {
        id = req.cookies.userid;
        let stmt = await db.executeStatement(`
            SELECT roles.title AS role_title
            FROM security.users AS users
            INNER JOIN security.permissions AS permissions ON users.id = permissions.userid
            INNER JOIN security.roles AS roles ON permissions.roleid = roles.id
            WHERE users.id = $1
        `, [id]);
        console.log(stmt);

        // load role from db
        if(stmt.length > 0) {
            roleTitle = stmt[0].role_title;
        }

        content += `
        <nav>
            <ul>
                <li><a href="/">Tasks</a></li>`;
        if(roleTitle === 'Admin') {
            content += `
                <li><a href="/admin/users">User List</a></li>`;
        }
        content += `
                <li><form method="post" action="/logout" style="display:inline"><button type="submit">Logout</button></form></li>
            </ul>
        </nav>`;
    }

    content += `
    </header>
    <main>`;

    return content;
}

module.exports = getHtml;