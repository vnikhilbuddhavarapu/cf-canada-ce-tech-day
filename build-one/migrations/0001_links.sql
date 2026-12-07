-- slug is the primary key, so the database itself refuses a second link with the same slug.
CREATE TABLE links (
	slug TEXT PRIMARY KEY,
	url TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	expires_at INTEGER,
	clicks INTEGER NOT NULL DEFAULT 0
);

-- Lets the hourly cleanup find expired links without scanning every row.
CREATE INDEX links_expires_at ON links (expires_at) WHERE expires_at IS NOT NULL;
