const db = require('../../fw/db');

async function search(req) {
    if (!db.isUuid(req.query.userid) || req.query.terms === undefined){
        return "Not enough information to search";
    }

    let userid = req.query.userid;
    let terms = req.query.terms;
    let result = '';

    let stmt = await db.executeStatement(
        'SELECT id, title, state FROM config.tasks WHERE userid = $1 AND title ILIKE $2',
        [userid, `%${terms}%`]
    );
    if (stmt.length > 0) {
        stmt.forEach(function(row) {
            result += row.title+' ('+row.state+')<br />';
        });
    }

    return result;
}

module.exports = {
    search: search
};