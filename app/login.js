const {verifyPassword} = require('./security/crypt')
const db = require('./fw/db');

async function handleLogin(req, res) {
    let msg = '';
    let user = { 'username': '', 'userid': 0 };

    if(req.method === 'POST' && req.body && typeof req.body.username === 'string' && typeof req.body.password === 'string') {
        // Get username and password from the form and call the validateLogin
        let result = await validateLogin(req.body.username, req.body.password);

        if(result.valid) {
            // Login is correct. Store user information to be returned.
            user.username = req.body.username;
            user.userid = result.userId;
            msg = result.msg;
        } else {
            msg = result.msg;
        }
    }

    return { 'html': msg + getHtml(), 'user': user };
}

function startUserSession(res, user) {
    console.log('login valid... start user session now for userid '+user.userid);
    res.cookie('username', user.username);
    res.cookie('userid', user.userid);
    res.redirect('/');
}

async function validateLogin (username, password) {
    let result = { valid: false, msg: 'Login incorrect', userId: 0 };

    // Connect to the database
    try {
        const results = await db.executeStatement(
            'SELECT id, username, password FROM security.users WHERE username = $1',
            [username]
        );

        if(results.length > 0) {
            // Bind the result variables
            let db_id = results[0].id;
            let hash = results[0].password;

            // Verify the password
            if (await verifyPassword(hash, password)) {
                result.userId = db_id;
                result.valid = true;
                result.msg = 'Login successful';
            }
            // else {
            //     // Password is incorrect
            //     result.msg = 'Incorrect password';
            // }
        }
        // else {
        //     // Username does not exist
        //     result.msg = 'Username does not exist';
        // }

        // console.log(results); // results contains rows returned by server
        // console.log(fields); // fields contains extra meta data about results, if available
    } catch (err) {
        console.log(err);
    }
    
    return result;
}

function getHtml() {
    return `
    <h2>Login</h2>

    <form id="form" method="post" action="/login">
        <div class="form-group">
            <label for="username">Username</label>
            <input type="text" class="form-control size-medium" name="username" id="username">
        </div>
        <div class="form-group">
            <label for="password">Password</label>
            <input type="password" class="form-control size-medium" name="password" id="password">
        </div>
        <div class="form-group">
            <label for="submit" ></label>
            <input id="submit" type="submit" class="btn size-auto" value="Login" />
        </div>
    </form>`;
}

module.exports = {
    handleLogin: handleLogin,
    startUserSession: startUserSession
};