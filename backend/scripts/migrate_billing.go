package main

import (
	"database/sql"
	"fmt"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		fmt.Println("Error: DATABASE_URL not set")
		os.Exit(1)
	}

	db, err := sql.Open("pgx", connStr)
	if err != nil {
		fmt.Printf("Error connecting to DB: %v\n", err)
		os.Exit(1)
	}
	defer db.Close()

	// Invoices Table
	queries := []string{
		`DROP TABLE IF EXISTS invoices CASCADE;`,
		`CREATE TABLE IF NOT EXISTS invoices (
			id SERIAL PRIMARY KEY,
			request_id INTEGER REFERENCES service_requests(id),
			invoice_number VARCHAR(50) NOT NULL UNIQUE,
			labor_cost NUMERIC(10, 2) DEFAULT 0,
			material_cost NUMERIC(10, 2) DEFAULT 0,
			total_amount NUMERIC(10, 2) DEFAULT 0,
			status VARCHAR(50) DEFAULT 'Draft', -- 'Draft', 'Sent', 'Paid'
			generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			paid_at TIMESTAMP
		);`,
	}

	for _, q := range queries {
		if _, err := db.Exec(q); err != nil {
			fmt.Printf("Error executing query: %v\n", err)
		} else {
			fmt.Printf("Executed: %s\n", q)
		}
	}

	fmt.Println("Billing migration completed.")
}
