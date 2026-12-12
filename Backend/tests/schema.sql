-- Run after migrating a disposable database. All test rows are rolled back.
BEGIN;
DO $test$
DECLARE
 student_id uuid;
 operator_id uuid;
 doc_id uuid;
 order_id uuid;
BEGIN
 INSERT INTO users(full_name,enrollment_number,email,password_hash,role)
 VALUES('Schema student',gen_random_uuid()::text,gen_random_uuid()||'@example.edu','test-hash','student') RETURNING id INTO student_id;
 INSERT INTO users(full_name,email,password_hash,role)
 VALUES('Schema operator',gen_random_uuid()||'@example.edu','test-hash','operator') RETURNING id INTO operator_id;
 BEGIN
  INSERT INTO users(full_name,email,password_hash,role) VALUES('Missing enrollment',gen_random_uuid()||'@example.edu','test','student');
  RAISE EXCEPTION 'Missing student enrollment was accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
  INSERT INTO users(full_name,enrollment_number,email,password_hash,role) SELECT full_name,enrollment_number,email,password_hash,role FROM users WHERE id=student_id;
  RAISE EXCEPTION 'Duplicate account was accepted';
 EXCEPTION WHEN unique_violation THEN NULL; END;
 INSERT INTO documents(student_id,original_name,storage_key,mime_type,file_size,page_count)
 VALUES(student_id,'Test.pdf',gen_random_uuid(),'application/pdf',1000,3) RETURNING id INTO doc_id;
 INSERT INTO binding_prices VALUES('Schema test',0);
 INSERT INTO orders(student_id,document_id,request_id,copies,paper_size,printing_mode,paper_sides,page_range,orientation,pickup_location,binding,printed_pages,sheets,total_amount)
 VALUES(student_id,doc_id,gen_random_uuid(),2,'A4','Colour','Double-sided','All','Portrait','Test centre','Schema test',6,4,90.00) RETURNING id INTO order_id;
 BEGIN
  UPDATE orders SET copies=0 WHERE id=order_id;
  RAISE EXCEPTION 'Zero copies were accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 INSERT INTO payments(order_id,amount,received_by) VALUES(order_id,90.00,operator_id);
 BEGIN
  INSERT INTO payments(order_id,amount,received_by) VALUES(order_id,90.00,operator_id);
  RAISE EXCEPTION 'Duplicate payment was accepted';
 EXCEPTION WHEN unique_violation THEN NULL; END;
END $test$;
ROLLBACK;
