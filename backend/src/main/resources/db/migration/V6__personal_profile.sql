ALTER TABLE users ADD COLUMN first_name VARCHAR(80) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN last_name VARCHAR(120) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN email VARCHAR(254) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN job_title VARCHAR(120) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN photo BYTEA;
ALTER TABLE users ADD COLUMN photo_version BIGINT NOT NULL DEFAULT 0;
UPDATE users SET first_name=split_part(name,' ',1),last_name=substring(name from position(' ' in name)+1);
CREATE TABLE user_preferences (
 user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 theme VARCHAR(10) NOT NULL DEFAULT 'system' CHECK(theme IN ('light','dark','system')),
 nav_collapsed BOOLEAN NOT NULL DEFAULT FALSE,
 nav_groups TEXT NOT NULL DEFAULT '[]',
 milestone_alerts BOOLEAN NOT NULL DEFAULT TRUE,
 change_alerts BOOLEAN NOT NULL DEFAULT TRUE
);
INSERT INTO user_preferences(user_id) SELECT id FROM users;
