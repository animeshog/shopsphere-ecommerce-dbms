CREATE DATABASE IF NOT EXISTS ecommerce_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE ecommerce_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS Reviews;
DROP TABLE IF EXISTS Payments;
DROP TABLE IF EXISTS Order_Items;
DROP TABLE IF EXISTS Orders;
DROP TABLE IF EXISTS Products;
DROP TABLE IF EXISTS Categories;
DROP TABLE IF EXISTS Customers;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE Customers (
  customer_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  phone VARCHAR(25) NOT NULL,
  city VARCHAR(80) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE Categories (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(80) NOT NULL UNIQUE,
  description TEXT
) ENGINE=InnoDB;

CREATE TABLE Products (
  product_id INT AUTO_INCREMENT PRIMARY KEY,
  product_name VARCHAR(120) NOT NULL,
  price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  category_id INT NOT NULL,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id)
    REFERENCES Categories(category_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Orders (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  order_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  total_amount DECIMAL(10,2) NOT NULL CHECK (total_amount >= 0),
  order_status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  CONSTRAINT chk_orders_status CHECK (order_status IN ('Pending','Processing','Shipped','Delivered','Cancelled')),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id)
    REFERENCES Customers(customer_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Order_Items (
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  PRIMARY KEY (order_id, product_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id)
    REFERENCES Orders(order_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id)
    REFERENCES Products(product_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE Payments (
  order_id INT PRIMARY KEY,
  payment_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  payment_method VARCHAR(30) NOT NULL,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
  CONSTRAINT chk_payments_status CHECK (payment_status IN ('Pending','Paid','Failed','Refunded')),
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id)
    REFERENCES Orders(order_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Reviews (
  customer_id INT NOT NULL,
  product_id INT NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT,
  review_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  PRIMARY KEY (customer_id, product_id),
  CONSTRAINT fk_reviews_customer FOREIGN KEY (customer_id)
    REFERENCES Customers(customer_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id)
    REFERENCES Products(product_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;
