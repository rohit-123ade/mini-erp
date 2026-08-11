-- Passwords for all demo users are:
-- Admin@123 / Sales@123 / Warehouse@123 / Accounts@123
-- These bcrypt hashes are demo-only credentials.

INSERT INTO users(name,email,password_hash,role) VALUES
('Admin User','admin@gmail.com','$2b$10$1eY9Q4bM0Q3Q3y9hY8K1AOmjM5Y7j2g4v6Xk4y9tG6f0r6J5q1f9e','ADMIN'),
('Sales User','sales@gmail.com','$2b$10$1eY9Q4bM0Q3Q3y9hY8K1AOmjM5Y7j2g4v6Xk4y9tG6f0r6J5q1f9e','SALES'),
('Warehouse User','warehouse@gmail.com','$2b$10$1eY9Q4bM0Q3Q3y9hY8K1AOmjM5Y7j2g4v6Xk4y9tG6f0r6J5q1f9e','WAREHOUSE'),
('Accounts User','accounts@gmail.com','$2b$10$1eY9Q4bM0Q3Q3y9hY8K1AOmjM5Y7j2g4v6Xk4y9tG6f0r6J5q1f9e','ACCOUNTS')
ON CONFLICT (email) DO NOTHING;

INSERT INTO customers(customer_name,mobile,email,business_name,customer_type,address,status,notes)
VALUES
('Rahul Traders','9876543210','rahul@example.com','Rahul Traders','Wholesale','Bengaluru, Karnataka','Active','Demo customer'),
('City Retail','9876501234','city@example.com','City Retail Store','Retail','Bengaluru, Karnataka','Lead','Initial lead')
ON CONFLICT DO NOTHING;

INSERT INTO products(product_name,sku,category,unit_price,current_stock,minimum_stock,warehouse_location)
VALUES
('Laptop Pro 14','LAP-001','Electronics',55000,50,10,'WH-A1'),
('Wireless Mouse','MOU-001','Accessories',800,100,20,'WH-A2'),
('Keyboard','KEY-001','Accessories',1500,60,10,'WH-A2')
ON CONFLICT (sku) DO NOTHING;