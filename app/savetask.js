const db = require('./fw/db');

async function getHtml(req) {
    let html = '';
    let taskId = '';

    // see if the id exists in the database
    if (db.isUuid(req.body.id)) {
        taskId = req.body.id;
        let stmt = await db.executeStatement('SELECT id FROM config.tasks WHERE id = $1', [taskId]);
        if (stmt.length === 0) {
            taskId = '';
        }
    }

    if (req.body.title !== undefined && req.body.state !== undefined){
        let state = req.body.state;
        let title = req.body.title;
        let userid = req.cookies.userid;

        if (!db.isUuid(userid)) {
            html += "<span class='info info-error'>No update was made</span>";
        } else if (taskId === ''){
            await db.executeStatement(
                'INSERT INTO config.tasks (title, state, userid) VALUES ($1, $2, $3)',
                [title, state, userid]
            );
        } else {
            await db.executeStatement(
                'UPDATE config.tasks SET title = $1, state = $2 WHERE id = $3',
                [title, state, taskId]
            );
        }

        if (db.isUuid(userid)) {
            html += "<span class='info info-success'>Update successfull</span>";
        }
    } else {
        html += "<span class='info info-error'>No update was made</span>";
    }

    return html;
}

module.exports = { html: getHtml }