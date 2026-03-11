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

	// Add allowed_domains and allowed_service_categories columns
	queries := []string{
		`ALTER TABLE corporates ADD COLUMN IF NOT EXISTS allowed_domains TEXT DEFAULT ''`,
		`ALTER TABLE corporates ADD COLUMN IF NOT EXISTS allowed_service_categories TEXT DEFAULT ''`,
	}

	for _, q := range queries {
		_, err := conn.Exec(context.Background(), q)
		if err != nil {
			log.Printf("Error executing query '%s': %v", q, err)
		} else {
			fmt.Printf("Successfully executed: %s\n", q)
		}
	}
}
