package main

import (
	"database/sql"
	"log"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found")
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL is not set")
	}

	db, err := sql.Open("pgx", dbURL)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	// 1. Add updated_at to technician_inventory
	_, err = db.Exec(`
		ALTER TABLE technician_inventory 
		ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();
	`)
	if err != nil {
		log.Fatalf("Failed to add updated_at: %v", err)
	}
	log.Println("Added updated_at to technician_inventory")

	// 2. Create inventory_returns table
	_, err = db.Exec(`
		CREATE TABLE IF NOT EXISTS inventory_returns (
			id SERIAL PRIMARY KEY,
			technician_id INTEGER NOT NULL,
			inventory_id INTEGER NOT NULL,
			quantity INTEGER NOT NULL,
			status VARCHAR(50) DEFAULT 'PENDING',
			reason TEXT,
			created_at TIMESTAMP DEFAULT NOW(),
			updated_at TIMESTAMP DEFAULT NOW()
		);
	`)
	if err != nil {
		log.Fatalf("Failed to create inventory_returns: %v", err)
	}
	log.Println("Created inventory_returns table")
}
