CREATE TABLE support_queries (
  id bigserial PRIMARY KEY,
  email varchar(254) NOT NULL,
  subject varchar(120) NOT NULL,
  message varchar(2000) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE INDEX support_open ON support_queries(id) WHERE resolved_at IS NULL;
