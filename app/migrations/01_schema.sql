CREATE SCHEMA IF NOT EXISTS security;

CREATE SCHEMA IF NOT EXISTS config;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE t.typname = 'task_state' AND n.nspname = 'config'
    ) THEN
        CREATE TYPE config.task_state AS ENUM ('open', 'in progress', 'done');
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS security.permissions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    userid uuid NOT NULL,
    roleid uuid NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS security.roles (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    title varchar(255) NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS config.tasks (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    title varchar(255) NOT NULL,
    userid uuid NOT NULL,
    state config.task_state NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS security.users (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    username varchar(255) NOT NULL UNIQUE,
    password varchar(255) NOT NULL,
    PRIMARY KEY (id)
);