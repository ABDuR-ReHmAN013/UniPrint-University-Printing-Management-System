ALTER TABLE support_queries ADD COLUMN requester_id uuid REFERENCES users(id);
ALTER TABLE support_queries ADD COLUMN reply varchar(2000);
CREATE INDEX support_by_requester ON support_queries(requester_id, id DESC);
