-- The source IDs are preserved on import. Timestamps are ISO-8601 in UTC.
-- Credentials, article passwords, sessions and drafts never enter public DTOs.
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 5000;
PRAGMA temp_store = MEMORY;
PRAGMA cache_size = -4096;
PRAGMA wal_autocheckpoint = 256;

CREATE TABLE IF NOT EXISTS roles(id INTEGER PRIMARY KEY, name TEXT NOT NULL, color TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, account TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password TEXT NOT NULL, headImage TEXT NOT NULL DEFAULT '', nickName TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '' COLLATE NOCASE UNIQUE, url TEXT NOT NULL DEFAULT '',
  introduce TEXT NOT NULL DEFAULT '', roleId INTEGER NOT NULL REFERENCES roles(id),
  registerTime TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  passwordVersion INTEGER NOT NULL DEFAULT 0
);
-- Active/anonymous comments use NULL author IDs; IP/UA records expire.
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY, articleId INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  commentId INTEGER NOT NULL DEFAULT 0, content TEXT NOT NULL, userId INTEGER,
  nickName TEXT NOT NULL, headImage TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '', agent TEXT NOT NULL DEFAULT '',
  createTime TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  examine INTEGER NOT NULL DEFAULT 0 CHECK(examine IN (0,1)), top INTEGER NOT NULL DEFAULT 0 CHECK(top IN (0,1))
);
CREATE INDEX IF NOT EXISTS comment_threads ON comments(articleId,commentId,examine,id);
CREATE INDEX IF NOT EXISTS comment_admin ON comments(examine,id);
CREATE TABLE IF NOT EXISTS configures (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, introduce TEXT NOT NULL DEFAULT '',
  value TEXT NOT NULL DEFAULT '', isPublic INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS links (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, url TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '', target TEXT NOT NULL DEFAULT '_blank', visible INTEGER NOT NULL DEFAULT 1,
  createTime TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS article_classify (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, alias TEXT NOT NULL UNIQUE,
  introduce TEXT NOT NULL DEFAULT '', parentId INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS article_tag(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, alias TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL UNIQUE, content TEXT NOT NULL, images TEXT NOT NULL DEFAULT '',
  introduction TEXT NOT NULL DEFAULT '', author INTEGER NOT NULL REFERENCES users(id),
  views INTEGER NOT NULL DEFAULT 0 CHECK(views >= 0), isDraft INTEGER NOT NULL DEFAULT 1 CHECK(isDraft IN (0,1)),
  pageName TEXT, password TEXT NOT NULL DEFAULT '', classifyId INTEGER NOT NULL REFERENCES article_classify(id),
  createTime TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updateTime TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  publishedAt TEXT, -- NULL for legacy published posts and drafts; explicit for new saves.
  publishRequested INTEGER NOT NULL DEFAULT 0, -- AI/recovery saves cannot publish.
  seoTitle TEXT NOT NULL DEFAULT '', seoDescription TEXT NOT NULL DEFAULT '', coverAlt TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS article_slug ON articles(pageName) WHERE pageName IS NOT NULL AND pageName <> '';
CREATE INDEX IF NOT EXISTS article_public ON articles(isDraft,createTime,id);
CREATE INDEX IF NOT EXISTS article_category ON articles(classifyId,isDraft,id);
CREATE TABLE IF NOT EXISTS article_mid_tag(
  articleId INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  tagId INTEGER NOT NULL REFERENCES article_tag(id), PRIMARY KEY(articleId,tagId)
);
CREATE INDEX IF NOT EXISTS article_tags ON article_mid_tag(tagId,articleId);
CREATE TABLE IF NOT EXISTS article_revisions (
  id INTEGER PRIMARY KEY, articleId INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  authorId INTEGER NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, introduction TEXT NOT NULL,
  pageName TEXT NOT NULL, createdTime TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS article_revision_lookup ON article_revisions(articleId,id);
CREATE TABLE IF NOT EXISTS menu_group(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, mark TEXT NOT NULL UNIQUE, createdTime TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE TABLE IF NOT EXISTS menus(
  id INTEGER PRIMARY KEY, groupId INTEGER NOT NULL, name TEXT NOT NULL UNIQUE,
  url TEXT NOT NULL DEFAULT '', parentId INTEGER NOT NULL DEFAULT 0,
  createdTime TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS menu_parent ON menus(parentId,id);
CREATE TABLE IF NOT EXISTS logs(
  id INTEGER PRIMARY KEY, method TEXT NOT NULL, className TEXT NOT NULL DEFAULT '', fucntionName TEXT NOT NULL DEFAULT '',
  uri TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', query TEXT NOT NULL DEFAULT '',
  userId INTEGER, createdTime TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS log_time ON logs(createdTime);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY, userId INTEGER NOT NULL DEFAULT 0, readerEmail TEXT, readerArticleId INTEGER, unlockKey TEXT,
  csrf TEXT NOT NULL, expiresAt INTEGER NOT NULL, createdAt INTEGER NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS sessions_expire ON sessions(expiresAt);
CREATE TABLE IF NOT EXISTS rate_limits(key TEXT PRIMARY KEY, count INTEGER NOT NULL, resetsAt INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS challenges (
  id TEXT PRIMARY KEY, tokenHash TEXT NOT NULL, purpose TEXT NOT NULL, subject TEXT NOT NULL, payload TEXT,
  userId INTEGER, codeHash TEXT NOT NULL, expiresAt INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0
);
-- Article content is written only through transactions that remove earlier secrets.
CREATE VIRTUAL TABLE IF NOT EXISTS article_search USING fts5(title, introduction, content, content='articles', content_rowid='id', tokenize='unicode61 remove_diacritics 2', prefix='2 3 4');
CREATE TRIGGER IF NOT EXISTS articles_insert_fts AFTER INSERT ON articles BEGIN
  INSERT INTO article_search(rowid,title,introduction,content) VALUES(new.id,new.title,new.introduction,new.content);
END;
CREATE TRIGGER IF NOT EXISTS articles_delete_fts AFTER DELETE ON articles BEGIN
  INSERT INTO article_search(article_search,rowid,title,introduction,content) VALUES('delete',old.id,old.title,old.introduction,old.content);
END;
CREATE TRIGGER IF NOT EXISTS articles_update_fts AFTER UPDATE OF title,introduction,content ON articles BEGIN
  INSERT INTO article_search(article_search,rowid,title,introduction,content) VALUES('delete',old.id,old.title,old.introduction,old.content);
  INSERT INTO article_search(rowid,title,introduction,content) VALUES(new.id,new.title,new.introduction,new.content);
END;
CREATE TABLE IF NOT EXISTS featured(
  slot TEXT PRIMARY KEY, articleId INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  asset TEXT NOT NULL, shortHeading TEXT NOT NULL DEFAULT '', badge TEXT NOT NULL DEFAULT '', enabled INTEGER NOT NULL DEFAULT 1,
  updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS reader_sessions(id TEXT PRIMARY KEY,csrf TEXT NOT NULL,readerEmail TEXT NOT NULL,readerArticleId INTEGER NOT NULL,unlockKey TEXT,expiresAt INTEGER NOT NULL);
