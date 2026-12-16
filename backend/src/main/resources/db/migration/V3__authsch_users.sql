-- V3: Migrate users table from temporary local password auth to AuthSCH OIDC

ALTER TABLE users ADD COLUMN email VARCHAR(255);
ALTER TABLE users DROP COLUMN password_hash;
