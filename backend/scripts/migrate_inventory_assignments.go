package main

import (
	"fmt"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	if err := db.Connect(); err != nil {
		fmt.Printf("Failed to connect to DB: %v\n", err)
		os.Exit(1)
	}

	query := `
	CREATE TABLE IF NOT EXISTS inventory_assignments (
		id SERIAL PRIMARY KEY,
		inventory_id INTEGER REFERENCES inventory(id),
		technician_id INTEGER REFERENCES users(id),
		quantity INTEGER NOT NULL,
		status VARCHAR(50) DEFAULT 'PENDING',
		job_id INTEGER REFERENCES service_requests(id),
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	`

	_, err := db.DB.Exec(query)
	if err != nil {
		fmt.Printf("Error creating table: %v\n", err)
		os.Exit(1)
	}
	fmt.Println("Table 'inventory_assignments' created successfully.")
}
