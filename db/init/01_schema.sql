\getenv database_password DB_PWD
\getenv user_name DB_USER
\if :{?database_password}
\else
\echo 'DB_PWD is required to initialize the todo-list role'
\quit 1
\endif
\if :{?user_name}
\else
\echo 'DB_USER is required to initialize the todo-list role'
\quit 1
\endif

CREATE ROLE :'user_name' LOGIN PASSWORD :'database_password';
CREATE SCHEMA config AUTHORIZATION :'user_name';
CREATE SCHEMA security AUTHORIZATION :'user_name';
ALTER ROLE :'user_name' SET search_path TO config, security;

SET ROLE :'user_name';

CREATE TYPE config.task_state AS ENUM ('open', 'in progress', 'done');

CREATE TABLE security.permissions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    userid uuid NOT NULL,
    roleid uuid NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE security.roles (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    title varchar(255) NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE config.tasks (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    title varchar(255) NOT NULL,
    userid uuid NOT NULL,
    state config.task_state NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE security.users (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    username varchar(255) NOT NULL UNIQUE,
    password varchar(255) NOT NULL,
    PRIMARY KEY (id)
);