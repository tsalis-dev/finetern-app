INSERT INTO schema_migrations (version,status) VALUES ('007_account_settings','applying');

ALTER TABLE users
    ADD session_version INT UNSIGNED NOT NULL DEFAULT 0,
    ADD activity_badge_enabled BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE schema_migrations SET status='applied',completed_at=CURRENT_TIMESTAMP WHERE version='007_account_settings';
