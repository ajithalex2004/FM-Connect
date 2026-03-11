package main

import (
	"context"
	"fmt"
	"log"

	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	// Load .env file
	if err := godotenv.Load(); err != nil {
		log.Fatal("Error loading .env file")
	}

	// Connect to database
	db.Connect()
	defer db.DB.Close()

	ctx := context.Background()

	// Define table creation queries
	queries := []string{
		`CREATE TABLE IF NOT EXISTS service_types (
			id SERIAL PRIMARY KEY,
			name VARCHAR(100) NOT NULL UNIQUE,
			description TEXT,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,
		`CREATE TABLE IF NOT EXISTS request_categories (
			id SERIAL PRIMARY KEY,
			name VARCHAR(100) NOT NULL UNIQUE,
			description TEXT,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);`,
		`CREATE TABLE IF NOT EXISTS request_sub_categories (
			id SERIAL PRIMARY KEY,
			category_id INTEGER REFERENCES request_categories(id) ON DELETE CASCADE,
			name VARCHAR(100) NOT NULL,
			description TEXT,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			UNIQUE(category_id, name)
		);`,
	}

	for _, query := range queries {
		_, err := db.DB.ExecContext(ctx, query)
		if err != nil {
			log.Fatalf("Failed to execute query: %s\nError: %v", query, err)
		}
	}

	fmt.Println("Service Request Master tables created successfully!")
}
