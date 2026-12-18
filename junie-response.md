My recommendation: **Keycloak** for OIDC and **Caddy with an mkcert certificate** for HTTPS. Both run as extra containers in `docker-compose/compose.app.yml`, cost nothing and need no real domain. Hostnames ending in `.localhost` (`todo.localhost`, `auth.localhost`) point to `127.0.0.1` in Chrome, Edge and Firefox without editing the hosts file. I haven't changed any project files or run this setup.

**1. OIDC: Keycloak**

**Why Keycloak:**
- It's the most widely documented free identity provider and runs as one container.
- It has an admin UI, roles, and RP-initiated logout (signing out of Keycloak when you log out of the app).
- A realm file can be imported at startup, so the demo is reproducible.
- Features like brute-force protection, password policy and one-time-password MFA can each be switched on in a single step.

| Option | Verdict for your demo |
|---|---|
| **Keycloak** | Recommended. Simplest full-featured setup, with roles built in. Uses about 0.5–1 GB RAM. |
| Authentik | Nice UI, but several containers (server, worker, Postgres). |
| Zitadel | Modern, but needs its own database and is fussy about hostnames and TLS. |
| Authelia / Dex | Lightweight, but users live in YAML files, with groups instead of real role management. |
| mock-oauth2-server | Testing only, so it doesn't show real hardening. |

**Login flow (backend-for-frontend)**

The browser never sees a token. Express does the Authorization Code flow with PKCE as a confidential client. After login it stores only a small user object in a server-side session.

```
Browser ──https──▶ Caddy ──▶ web (Express)  ──https (via Caddy)──▶ Keycloak
   ▲  only an opaque, HttpOnly, Secure session cookie
```

**What the session binds to**

These are the ID-token claims you'll get from the realm config below:

```json
{
  "iss": "https://auth.localhost/realms/todo",
  "sub": "8f1c2e4a-…-uuid",
  "aud": "todo-web",
  "azp": "todo-web",
  "exp": 1766070000, "iat": 1766069700, "auth_time": 1766069700,
  "sid": "…keycloak session id…",
  "preferred_username": "alice",
  "email": "alice@todo.localhost",
  "roles": ["user"]
}
```

The session then holds:

```js
req.session.user = { id: claims.sub, username: claims.preferred_username, roles: claims.roles ?? [] };
req.session.idToken = tokens.id_token; // only needed as id_token_hint for logout
```

- **Identity is `sub`, not the username.** Keycloak user IDs are UUIDs, so `config.tasks.userid uuid` keeps working as it is.
- **Coarse-grained authorization** uses roles from the token: `user` and `admin`.
- **Fine-grained authorization** stays in the app, because the identity provider can't know who owns which task. Always check ownership in the query, e.g. `UPDATE config.tasks … WHERE id = $1 AND userid = $2`, with `$2 = req.session.user.id`.

**Effect on your current code and schema**

- **Cookie login goes away:** the `username` and `userid` cookies, `activeUserSession()` in `app/app.js`, and the password check in `app/login.js`. This fixes #3 in your `fixes.md` (forged cookies).
- **Passwords:** `argon2`, `security/crypt.js`, `security.users.password`, `security.roles` and `security.permissions` become obsolete, because Keycloak now owns credentials and roles. This fixes #4.
- **User list:** keep a slim `security.users(id uuid PRIMARY KEY, username)`, filled at login (`INSERT … ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username`), so `/admin/users` still has something to list.
- **Header:** `app/fw/header.js` reads `req.session.user.roles` instead of querying the database.
- **Admin seeding:** creating the admin in `fw/seeder.js` moves into the realm import.
- **Fixed for free by Keycloak:** #14 (brute force), #16 (username enumeration, since it shows a generic error) and CSRF on the login form.

**Realm file: `docker-compose/keycloak/todo-realm.json`**

```json
{
  "realm": "todo",
  "enabled": true,
  "sslRequired": "external",
  "bruteForceProtected": true,
  "failureFactor": 5,
  "passwordPolicy": "length(12) and notUsername",
  "roles": { "realm": [ { "name": "user" }, { "name": "admin" } ] },
  "clients": [{
    "clientId": "todo-web",
    "protocol": "openid-connect",
    "publicClient": false,
    "secret": "${TODO_CLIENT_SECRET}",
    "standardFlowEnabled": true,
    "implicitFlowEnabled": false,
    "directAccessGrantsEnabled": false,
    "redirectUris": ["https://todo.localhost/auth/callback"],
    "webOrigins": ["https://todo.localhost"],
    "attributes": {
      "pkce.code.challenge.method": "S256",
      "post.logout.redirect.uris": "https://todo.localhost/"
    },
    "protocolMappers": [{
      "name": "realm-roles-flat",
      "protocol": "openid-connect",
      "protocolMapper": "oidc-usermodel-realm-role-mapper",
      "config": {
        "claim.name": "roles", "multivalued": "true", "jsonType.label": "String",
        "id.token.claim": "true", "access.token.claim": "true", "userinfo.token.claim": "true"
      }
    }]
  }],
  "users": [
    { "username": "admin", "enabled": true, "email": "admin@todo.localhost", "emailVerified": true,
      "firstName": "Ada", "lastName": "Admin", "realmRoles": ["admin", "user"],
      "credentials": [{ "type": "password", "value": "${ADMIN_PASSWORD}", "temporary": false }] },
    { "username": "alice", "enabled": true, "email": "alice@todo.localhost", "emailVerified": true,
      "firstName": "Alice", "lastName": "Demo", "realmRoles": ["user"],
      "credentials": [{ "type": "password", "value": "${ALICE_PASSWORD}", "temporary": false }] }
  ]
}
```

- **Placeholders:** Keycloak replaces `${VAR}` placeholders in import files with environment variables. That keeps secrets out of git, which addresses #8.
- **Profile fields:** `firstName`, `lastName` and `email` are filled in so Keycloak's user-profile check doesn't force an "update profile" screen on first login.
- **Roles claim:** the protocol mapper puts a flat `roles` array into the ID token, which is easier to read than the default `realm_access.roles`.
- **Optional MFA:** add `"requiredActions": ["CONFIGURE_TOTP"]` to a user. It's a strong hardening point to show in the demo.

**2. TLS termination: Caddy with an mkcert certificate**

- **mkcert** creates a local certificate authority (CA) that your Windows machine and browsers trust, so you get a green lock with no warnings.
- **Caddy** is a reverse proxy that needs about 10 lines of config. It redirects HTTP to HTTPS automatically and can add security headers (#19).
- After the project, remove it with `mkcert -uninstall`. Nothing is registered anywhere.

**One-time setup (PowerShell):**
```powershell
winget install FiloSottile.mkcert
mkcert -install
mkdir docker-compose\certs
mkcert -cert-file docker-compose\certs\localhost.pem -key-file docker-compose\certs\localhost-key.pem todo.localhost auth.localhost
Copy-Item "$(mkcert -CAROOT)\rootCA.pem" docker-compose\certs\
```

- Add `docker-compose/certs/` to `.gitignore`.
- Never copy `rootCA-key.pem` anywhere.
- If Firefox still warns, set `security.enterprise_roots.enabled = true` in `about:config`.

**`docker-compose/caddy/Caddyfile`:**
```
todo.localhost {
	tls /certs/localhost.pem /certs/localhost-key.pem
	reverse_proxy web:3000
	header {
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options "nosniff"
		X-Frame-Options "DENY"
		Referrer-Policy "strict-origin-when-cross-origin"
		-Server
	}
}

auth.localhost {
	tls /certs/localhost.pem /certs/localhost-key.pem
	reverse_proxy keycloak:8080
}
```
**3. Changes to `docker-compose/compose.app.yml`**

```yaml
  caddy:
    image: docker.io/caddy:2-alpine
    container_name: m183-lb2-proxy
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./caddy/Caddyfile:/etc/caddy/Caddyfile:ro
      - ./certs:/certs:ro
    networks:
      frontend:
        aliases: [todo.localhost, auth.localhost]   # containers resolve these to Caddy too

  keycloak:
    image: quay.io/keycloak/keycloak:26.4           # pin the current version
    container_name: m183-lb2-idp
    command: ["start-dev", "--import-realm"]
    environment:
      KC_HOSTNAME: https://auth.localhost
      KC_PROXY_HEADERS: xforwarded
      KC_HTTP_ENABLED: "true"
      KC_BOOTSTRAP_ADMIN_USERNAME: kcadmin
      KC_BOOTSTRAP_ADMIN_PASSWORD: ${KC_ADMIN_PASSWORD}
      TODO_CLIENT_SECRET: ${TODO_CLIENT_SECRET}
      ADMIN_PASSWORD: ${ADMIN_PASSWORD}
      ALICE_PASSWORD: ${ALICE_PASSWORD}
    volumes:
      - ./keycloak/todo-realm.json:/opt/keycloak/data/import/todo-realm.json:ro
    networks: [frontend]

  web:
    # … existing config …
    environment:
      # … existing vars …
      OIDC_ISSUER: https://auth.localhost/realms/todo
      OIDC_CLIENT_ID: todo-web
      OIDC_CLIENT_SECRET: ${TODO_CLIENT_SECRET}
      APP_BASE_URL: https://todo.localhost
      NODE_EXTRA_CA_CERTS: /certs/rootCA.pem         # Node trusts the mkcert CA
    volumes:
      - ./certs/rootCA.pem:/certs/rootCA.pem:ro
    # remove "ports: 80:3000" – the app is only reachable through Caddy
```

- **Network aliases:** the `web` container resolves `auth.localhost` to Caddy. So the browser and the backend use the same issuer URL, `https://auth.localhost/realms/todo`, and token `iss` checks pass with no hacks.
- **`start-dev` storage:** Keycloak keeps its data inside the container, and the realm is re-imported on a fresh start. That's fine for a demo.
- **Secrets:** put `TODO_CLIENT_SECRET`, `KC_ADMIN_PASSWORD`, etc. in your `.env`. This matches your `setup_guide.md`.

**4. Express integration (`openid-client` v6)**

Install with `npm i openid-client`. On current Node, `require` works even though the package is ES-module based. Otherwise use `await import(...)`.

```js
// app.js – session hardening (fixes #13)
app.set('trust proxy', 1);                       // behind Caddy, so req.secure is true
app.use(session({
    name: '__Host-sid',
    secret: fs.readFileSync('/run/secrets/session_secret', 'utf8').trim(),
    resave: false,
    saveUninitialized: false,
    cookie: { secure: true, httpOnly: true, sameSite: 'lax', maxAge: 30 * 60 * 1000 }
}));
```

```js
// auth.js
const client = require('openid-client');
const base = process.env.APP_BASE_URL;
let cfg;
const config = () => (cfg ??= client.discovery(
    new URL(process.env.OIDC_ISSUER), process.env.OIDC_CLIENT_ID, process.env.OIDC_CLIENT_SECRET
).catch(e => { cfg = undefined; throw e; }));

async function login(req, res) {
    const verifier = client.randomPKCECodeVerifier();
    const state = client.randomState();
    req.session.oidc = { verifier, state };
    const url = client.buildAuthorizationUrl(await config(), {
        redirect_uri: `${base}/auth/callback`,
        scope: 'openid profile email',
        code_challenge: await client.calculatePKCECodeChallenge(verifier),
        code_challenge_method: 'S256',
        state
    });
    req.session.save(() => res.redirect(url.href));
}

async function callback(req, res, next) {
    const { verifier, state } = req.session.oidc ?? {};
    if (!verifier) return res.redirect('/login');
    const tokens = await client.authorizationCodeGrant(await config(),
        new URL(req.originalUrl, base), { pkceCodeVerifier: verifier, expectedState: state });
    const c = tokens.claims();
    req.session.regenerate(err => {                // prevents session fixation
        if (err) return next(err);
        req.session.user = { id: c.sub, username: c.preferred_username, roles: Array.isArray(c.roles) ? c.roles : [] };
        req.session.idToken = tokens.id_token;
        req.session.save(()

 => res.redirect('/'));
    });
}

async function logout(req, res) {
    const idToken = req.session.idToken;
    const url = client.buildEndSessionUrl(await config(),
        { id_token_hint: idToken, post_logout_redirect_uri: `${base}/` });
    req.session.destroy(() => { res.clearCookie('__Host-sid'); res.redirect(url.href); });
}

const requireLogin = (req, res, next) => req.session.user ? next() : res.redirect('/login');
const requireRole = role => (req, res, next) =>
    req.session.user?.roles.includes(role) ? next() : res.status(403).send('Forbidden');

module.exports = { login, callback, logout, requireLogin, requireRole };
```

```js
// routes
app.get('/login', auth.login);
app.get('/auth/callback', auth.callback);
app.post('/logout', auth.logout);
app.get('/admin/users', auth.requireLogin, auth.requireRole('admin'), async (req, res) => { /* … */ });
app.post('/savetask', auth.requireLogin, async (req, res) => { /* use req.session.user.id */ });
app.post('/search', auth.requireLogin, /* … */);
```

Express 4 doesn't catch rejected promises, so wrap the async handlers in `try/catch` and call `next(err)`.

**Things to watch out for**

- **Hostnames:** always open `https://todo.localhost`, never `localhost:3000`. The redirect URI and cookies are tied to that hostname.
- **Keycloak admin console:** it's at `https://auth.localhost/admin`. Log in with `kcadmin` and your `KC_ADMIN_PASSWORD`.
- **Internal traffic:** the hop between Caddy and `web` is plain HTTP inside the Docker network. That's standard TLS termination; your `db` network is already `internal: true`.
- **Zero-cert fallback:** if you'd rather skip mkcert, Caddy's `tls internal` also works. But browsers will warn, and the non-root `web` container can't easily read Caddy's CA file. That breaks the backend's HTTPS calls to Keycloak, so mkcert is less work overall.
- **Cleanup after the project:** run `mkcert -uninstall` and `docker compose down -v`. Nothing else needs to be cancelled.

Each of these changes maps to a row in `fixes.md`: #3, #4, #11, #13, #14, #15, #16 and #19.