# ShopSphere

ShopSphere is a local e-commerce admin dashboard for a DBMS project. It uses Node.js, Express, MySQL 8, and Bootstrap.

## Install

Install these on your computer:

1. **Node.js LTS:** https://nodejs.org/
2. **MySQL Community Server 8:** https://dev.mysql.com/downloads/mysql/
3. **MySQL Workbench:** https://dev.mysql.com/downloads/workbench/

Start the MySQL server and open a connection to `localhost:3306` in Workbench.

## Set up the database

In MySQL Workbench, open and run these project files in order:

1. `schema.sql`
2. `sample_data.sql`

`schema.sql` creates the `ecommerce_db` database and its tables. It drops and recreates the project tables, so do not run it if you need to preserve existing project data.

Create a local application account in Workbench:

```sql
CREATE USER 'shopsphere_app'@'localhost' IDENTIFIED BY 'choose_a_password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, CREATE VIEW, SHOW VIEW
ON ecommerce_db.* TO 'shopsphere_app'@'localhost';
```

## Configure and run

From a terminal, open the project’s `backend` folder:

```sh
cd backend
```

Copy `.env.example` to `.env`, then set the MySQL username and password you created above and choose a local admin password. Keep `.env` local; do not upload it.

Example:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=shopsphere_app
DB_PASSWORD=your_password
DB_NAME=ecommerce_db
PORT=3001
ADMIN_ID=admin123
ADMIN_PASSWORD=your_local_admin_password
```

Install the Node.js packages and start the application:

```sh
npm install
npm start
```

Open **http://localhost:3001** in your browser. Leave the terminal and MySQL server running while using ShopSphere.
