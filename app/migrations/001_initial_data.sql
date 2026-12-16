INSERT INTO security.roles (id, title)
VALUES
    (gen_random_uuid(), 'User'),
    (gen_random_uuid(), 'Admin');

INSERT INTO security.users (username, password)
VALUES
    ('admin1', 'Awesome.Pass34'),
    ('user1', 'Amazing.Pass23');

INSERT INTO security.permissions (userid, roleid)
SELECT users.id, roles.id
FROM security.users AS users
JOIN security.roles AS roles ON roles.title = 'Admin'
WHERE users.username = 'admin1';

INSERT INTO security.permissions (userid, roleid)
SELECT users.id, roles.id
FROM security.users AS users
JOIN security.roles AS roles ON roles.title = 'User'
WHERE users.username = 'user1';