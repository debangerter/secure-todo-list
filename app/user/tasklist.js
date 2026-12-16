const db = require('../fw/db');

async function getHtml(req) {
    let html = `
    <section id="list">
        <a href="edit">Create Task</a>
        <table>
            <tr>
                <th>ID</th>
                <th>Description</th>
                <th>State</th>
                <th></th>
            </tr>
    `;

    let result = [];
    if (db.isUuid(req.cookies.userid)) {
        result = await db.executeStatement(
            'SELECT id, title, state FROM config.tasks WHERE userid = $1',
            [req.cookies.userid]
        );
    }
    console.log(result);
    result.forEach(function(row) {
        html += `
            <tr>
                <td>`+row.id+`</td>
                <td class="wide">`+row.title+`</td>
                <td>`+ucfirst(row.state)+`</td>
                <td>
                    <a href="edit?id=`+row.id+`">edit</a> | <a href="delete?id=`+row.id+`">delete</a>
                </td>
            </tr>`;
    });

    html += `
        </table>
    </section>`;

    return html;
}

function ucfirst(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}

module.exports = {
    html: getHtml
}