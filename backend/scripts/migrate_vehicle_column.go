package main

import (
	"fmt"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	// Load .env
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	// Connect
	if err := db.Connect(); err != nil {
		fmt.Printf("Failed to connect to DB: %v\n", err)
		os.Exit(1)
	}

	query := `
	ALTER TABLE service_requests 
    ADD COLUMN IF NOT EXISTS vehicle_id INTEGER REFERENCES vehicles(id);
	`

	fmt.Println("Adding vehicle_id column to service_requests...")
	_, err := db.DB.Exec(query)
	if err != nil {
		fmt.Printf("Error adding column (check if vehicles table exists): %v\n", err)
		os.Exit(1)
	}

	fmt.Println("Success: vehicle_id column added.")
}
