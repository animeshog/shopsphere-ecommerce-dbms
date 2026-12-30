USE ecommerce_db;

INSERT INTO Categories (category_id, category_name, description) VALUES
(1,'Electronics','Computers, audio and personal electronics'),
(2,'Home & Kitchen','Useful appliances and home essentials'),
(3,'Books','Learning, business and leisure reading'),
(4,'Fashion','Clothing and accessories'),
(5,'Sports & Outdoors','Fitness and outdoor equipment');

INSERT INTO Customers (customer_id,name,email,phone,city,created_at) VALUES
(1,'Aarav Sharma','aarav.sharma@example.com','9876501001','Mumbai','2025-01-05 10:15:00'),
(2,'Diya Patel','diya.patel@example.com','9876501002','Ahmedabad','2025-01-12 11:20:00'),
(3,'Kabir Verma','kabir.verma@example.com','9876501003','Delhi','2025-02-02 09:00:00'),
(4,'Ananya Iyer','ananya.iyer@example.com','9876501004','Bengaluru','2025-02-15 14:30:00'),
(5,'Ishaan Gupta','ishaan.gupta@example.com','9876501005','Mumbai','2025-03-01 08:45:00'),
(6,'Meera Nair','meera.nair@example.com','9876501006','Kochi','2025-03-14 16:10:00'),
(7,'Reyansh Singh','reyansh.singh@example.com','9876501007','Jaipur','2025-04-04 12:00:00'),
(8,'Sara Khan','sara.khan@example.com','9876501008','Hyderabad','2025-04-20 13:15:00'),
(9,'Arjun Rao','arjun.rao@example.com','9876501009','Bengaluru','2025-05-07 10:25:00'),
(10,'Kiara Joshi','kiara.joshi@example.com','9876501010','Pune','2025-05-22 15:40:00'),
(11,'Vivaan Das','vivaan.das@example.com','9876501011','Kolkata','2025-06-03 09:35:00'),
(12,'Aadhya Reddy','aadhya.reddy@example.com','9876501012','Hyderabad','2025-06-18 17:05:00'),
(13,'Advait Kulkarni','advait.kulkarni@example.com','9876501013','Pune','2025-07-01 11:50:00'),
(14,'Myra Chawla','myra.chawla@example.com','9876501014','Chandigarh','2025-07-16 10:00:00'),
(15,'Rohan Mehta','rohan.mehta@example.com','9876501015','Mumbai','2025-08-02 14:15:00'),
(16,'Zoya Ali','zoya.ali@example.com','9876501016','Lucknow','2025-08-19 08:20:00'),
(17,'Atharv Bose','atharv.bose@example.com','9876501017','Kolkata','2025-09-05 12:45:00'),
(18,'Tara Menon','tara.menon@example.com','9876501018','Kochi','2025-09-23 16:30:00'),
(19,'Neil Fernandes','neil.fernandes@example.com','9876501019','Goa','2025-10-11 09:10:00'),
(20,'Ira Kapoor','ira.kapoor@example.com','9876501020','Delhi','2025-11-06 13:55:00');

INSERT INTO Products (product_id,product_name,price,stock,category_id) VALUES
(1,'Wireless Headphones',2499.00,42,1),
(2,'USB-C Hub',1799.00,28,1),
(3,'Laptop Stand',1299.00,35,1),
(4,'Bluetooth Speaker',3299.00,18,1),
(5,'Smart Watch',5499.00,14,1),
(6,'Desk Lamp',899.00,50,2),
(7,'Steel Water Bottle',599.00,70,2),
(8,'Coffee Maker',3999.00,12,2),
(9,'Cotton Bedsheet Set',1899.00,24,2),
(10,'Chef Knife Set',1499.00,20,2),
(11,'Database Systems Guide',799.00,65,3),
(12,'Clean Code Handbook',999.00,31,3),
(13,'The Design of Everyday Things',699.00,40,3),
(14,'Classic Novel Collection',1199.00,16,3),
(15,'Everyday Backpack',2199.00,26,4),
(16,'Cotton T-Shirt',799.00,55,4),
(17,'Travel Jacket',3499.00,11,4),
(18,'Yoga Mat',1199.00,30,5),
(19,'Resistance Bands Set',499.00,45,5),
(20,'Trail Running Shoes',4599.00,9,5);

INSERT INTO Orders (order_id,customer_id,order_date,total_amount,order_status) VALUES
(1,1,'2025-10-02',4298.00,'Delivered'),
(2,2,'2025-10-06',4198.00,'Delivered'),
(3,3,'2025-10-12',2598.00,'Shipped'),
(4,4,'2025-10-18',3999.00,'Processing'),
(5,5,'2025-10-24',3897.00,'Delivered'),
(6,6,'2025-11-01',5499.00,'Delivered'),
(7,7,'2025-11-05',1899.00,'Cancelled'),
(8,8,'2025-11-09',3398.00,'Shipped'),
(9,9,'2025-11-14',3299.00,'Delivered'),
(10,10,'2025-11-20',3999.00,'Processing'),
(11,11,'2025-11-25',1798.00,'Delivered'),
(12,12,'2025-12-01',4998.00,'Pending'),
(13,13,'2025-12-07',4697.00,'Shipped'),
(14,14,'2025-12-12',1199.00,'Delivered'),
(15,15,'2025-12-18',4599.00,'Pending');

INSERT INTO Order_Items (order_id,product_id,quantity,price) VALUES
(1,1,1,2499.00),(1,3,1,1299.00),(1,7,1,500.00),
(2,4,1,3299.00),(3,11,1,799.00),(3,12,1,999.00),(3,6,1,800.00),
(4,8,1,3999.00),(5,2,1,1799.00),(5,10,1,1499.00),
(6,5,1,5499.00),(7,9,1,1899.00),(8,15,1,2199.00),(8,18,1,1199.00),
(9,4,1,3299.00),(10,8,1,3999.00),(11,6,2,899.00),
(12,1,2,2499.00),(13,17,1,3499.00),(13,19,1,499.00),(13,13,1,699.00),
(14,18,1,1199.00),(15,20,1,4599.00),(2,6,1,899.00),(5,7,1,599.00);

INSERT INTO Payments (order_id,payment_date,payment_method,payment_status,amount) VALUES
(1,'2025-10-02','Card','Paid',4298.00),(2,'2025-10-06','UPI','Paid',4198.00),
(3,'2025-10-12','UPI','Paid',2598.00),(4,'2025-10-18','Card','Paid',3999.00),
(5,'2025-10-24','Cash','Paid',3897.00),(6,'2025-11-01','Card','Paid',5499.00),
(7,'2025-11-05','UPI','Refunded',1899.00),(8,'2025-11-09','UPI','Paid',3398.00),
(9,'2025-11-14','Card','Paid',3299.00),(10,'2025-11-20','Card','Paid',3999.00),
(11,'2025-11-25','UPI','Paid',1798.00),(12,'2025-12-01','UPI','Pending',4998.00),
(13,'2025-12-07','Card','Paid',4697.00),(14,'2025-12-12','Cash','Paid',1199.00),
(15,'2025-12-18','UPI','Pending',4599.00);

INSERT INTO Reviews (customer_id,product_id,rating,review_text,review_date) VALUES
(1,1,5,'Excellent sound for daily use.','2025-10-10'),
(1,3,4,'Sturdy and easy to assemble.','2025-10-10'),
(2,4,5,'Clear sound and good battery life.','2025-10-14'),
(3,11,4,'Helpful examples for students.','2025-10-20'),
(4,8,5,'Makes a great cup of coffee.','2025-10-28'),
(5,2,4,'Useful ports and compact size.','2025-11-02'),
(6,5,5,'Accurate tracking and comfortable.','2025-11-09'),
(8,15,4,'Roomy bag with useful pockets.','2025-11-18'),
(9,4,4,'Good speaker for a small room.','2025-11-23'),
(10,8,5,'Easy to clean and operate.','2025-11-28'),
(11,12,5,'A classic reference for developers.','2025-12-03'),
(12,1,4,'Comfortable fit and reliable connection.','2025-12-09'),
(13,17,4,'Warm jacket with a nice fit.','2025-12-15'),
(14,18,5,'Great grip for home practice.','2025-12-19'),
(15,20,4,'Comfortable on long runs.','2025-12-24');
