package main

import (
	"context"
	"fmt"
	"log"
	"os"

	"github.com/jackc/pgx/v5"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found")
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL is not set")
	}

	conn, err := pgx.Connect(context.Background(), dbURL)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v", err)
	}
	defer conn.Close(context.Background())

	// Add service_type_id to request_categories
	query := `ALTER TABLE request_categories ADD COLUMN IF NOT EXISTS service_type_id INT REFERENCES service_types(id) ON DELETE CASCADE`

	_, err = conn.Exec(context.Background(), query)
	if err != nil {
		log.Fatalf("Error executing query: %v", err)
	}

	fmt.Println("Successfully added service_type_id to request_categories")
}
