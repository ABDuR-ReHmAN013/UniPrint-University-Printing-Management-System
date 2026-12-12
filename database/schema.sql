CREATE TYPE user_role AS ENUM ('student','operator');
CREATE TYPE order_state AS ENUM ('Pending','Accepted','Printing','Ready for pickup','Collected','Rejected','Cancelled');
CREATE TABLE users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), full_name text NOT NULL, enrollment_number text UNIQUE,
 email text NOT NULL UNIQUE CHECK(email=lower(email)), password_hash text NOT NULL, role user_role NOT NULL,
 version integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(role='operator' OR enrollment_number IS NOT NULL)
);
CREATE TABLE sessions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users, expires_at timestamptz NOT NULL);
CREATE TABLE reset_tokens(token_hash text PRIMARY KEY,user_id uuid NOT NULL REFERENCES users,expires_at timestamptz NOT NULL);
CREATE TABLE documents(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), student_id uuid NOT NULL REFERENCES users, original_name text NOT NULL,
 storage_key uuid NOT NULL UNIQUE, mime_type text NOT NULL CHECK(mime_type='application/pdf'), file_size integer NOT NULL CHECK(file_size BETWEEN 1 AND 20971520),
 page_count integer NOT NULL CHECK(page_count>0),created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE pricing(id serial PRIMARY KEY,printing_mode text NOT NULL CHECK(printing_mode IN ('Black & white','Colour')),paper_size text NOT NULL CHECK(paper_size IN ('A4','A3')),
 price_per_page numeric(10,2) NOT NULL CHECK(price_per_page>=0),active boolean NOT NULL DEFAULT true,updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(printing_mode,paper_size));
CREATE TABLE binding_prices(binding text PRIMARY KEY, amount numeric(10,2) NOT NULL CHECK(amount>=0));
CREATE SEQUENCE order_numbers;
CREATE TABLE orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),order_number text NOT NULL UNIQUE DEFAULT ('UP-'||nextval('order_numbers')),
 student_id uuid NOT NULL REFERENCES users, document_id uuid NOT NULL REFERENCES documents, operator_id uuid REFERENCES users, request_id uuid NOT NULL,
 status order_state NOT NULL DEFAULT 'Pending',copies integer NOT NULL CHECK(copies BETWEEN 1 AND 100),paper_size text NOT NULL,printing_mode text NOT NULL,
 paper_sides text NOT NULL CHECK(paper_sides IN ('Single-sided','Double-sided')),page_range text NOT NULL,orientation text NOT NULL CHECK(orientation IN ('Portrait','Landscape')),
 pickup_location text NOT NULL,binding text NOT NULL REFERENCES binding_prices,special_instructions text NOT NULL DEFAULT '', printed_pages integer NOT NULL CHECK(printed_pages>0),
 sheets integer NOT NULL CHECK(sheets>0),total_amount numeric(12,2) NOT NULL CHECK(total_amount>=0),pickup_code text UNIQUE,pickup_attempts integer NOT NULL DEFAULT 0,
 retry_after timestamptz,rejection_reason text,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),collected_at timestamptz,
 UNIQUE(student_id,request_id));
CREATE TABLE payments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),order_id uuid NOT NULL UNIQUE REFERENCES orders,amount numeric(12,2) NOT NULL CHECK(amount>=0),
 payment_method text NOT NULL DEFAULT 'Pay on collection',payment_status text NOT NULL DEFAULT 'Received',received_by uuid NOT NULL REFERENCES users,paid_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE order_status_history(id bigserial PRIMARY KEY,order_id uuid NOT NULL REFERENCES orders,previous_status order_state,new_status order_state NOT NULL,changed_by uuid NOT NULL REFERENCES users,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE notifications(id bigserial PRIMARY KEY,user_id uuid NOT NULL REFERENCES users,message text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),read_at timestamptz);
CREATE INDEX orders_student ON orders(student_id,created_at DESC);
CREATE INDEX queue_status ON orders(status,created_at);
CREATE INDEX history_order ON order_status_history(order_id,created_at);
CREATE INDEX notification_user ON notifications(user_id,created_at DESC);
CREATE INDEX payment_date ON payments(paid_at);
CREATE INDEX document_age ON documents(created_at);
CREATE INDEX orders_document ON orders(document_id);
CREATE TABLE support_queries (
  id bigserial PRIMARY KEY,
  email varchar(254) NOT NULL,
  subject varchar(120) NOT NULL,
  message varchar(2000) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE INDEX support_open ON support_queries(id) WHERE resolved_at IS NULL;
ALTER TABLE support_queries ADD COLUMN requester_id uuid REFERENCES users(id);
ALTER TABLE support_queries ADD COLUMN reply varchar(2000);
CREATE INDEX support_by_requester ON support_queries(requester_id, id DESC);
