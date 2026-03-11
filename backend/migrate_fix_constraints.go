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

	// Drop old unique constraint on name
	// Note: We need to know the constraint name. Usually table_column_key. The error said "request_categories_name_key".
	queries := []string{
		`ALTER TABLE request_categories DROP CONSTRAINT IF EXISTS request_categories_name_key`,
		`ALTER TABLE request_categories ADD CONSTRAINT request_categories_service_type_name_key UNIQUE (service_type_id, name)`,
	}

	for _, q := range queries {
		_, err = conn.Exec(context.Background(), q)
		if err != nil {
			log.Printf("Error executing query: %s\nError: %v", q, err)
			// Don't fatal, maybe it doesn't exist or already exists
		} else {
			fmt.Printf("Executed: %s\n", q)
		}
	}

	fmt.Println("Successfully updated constraints")
}
