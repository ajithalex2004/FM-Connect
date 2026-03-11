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
	// Load .env file
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found")
	}

	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		log.Fatal("DATABASE_URL is not set")
	}

	conn, err := pgx.Connect(context.Background(), databaseURL)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v", err)
	}
	defer conn.Close(context.Background())

	// Add sub_category column
	query := `ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS sub_category TEXT;`

	_, err = conn.Exec(context.Background(), query)
	if err != nil {
		log.Fatalf("Failed to add sub_category column: %v", err)
	}

	fmt.Println("Successfully added sub_category column to service_requests table.")
}
