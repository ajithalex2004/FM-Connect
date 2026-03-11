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
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found")
	}
	dbURL := os.Getenv("DATABASE_URL")
	conn, err := pgx.Connect(context.Background(), dbURL)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v", err)
	}
	defer conn.Close(context.Background())

	// 1. Get or Create Service Type "General Services"
	var serviceTypeID int
	err = conn.QueryRow(context.Background(), "SELECT id FROM service_types WHERE name = 'General Services'").Scan(&serviceTypeID)
	if err != nil {
		if err == pgx.ErrNoRows {
			fmt.Println("Creating General Services type...")
			err = conn.QueryRow(context.Background(), "INSERT INTO service_types (name, description) VALUES ('General Services', 'General Services') RETURNING id").Scan(&serviceTypeID)
			if err != nil {
				log.Fatalf("Failed to create service type: %v", err)
			}
		} else {
			log.Fatalf("Error checking service type: %v", err)
		}
	}
	fmt.Printf("Using Service Type ID: %d\n", serviceTypeID)

	// 2. Categories to Add
	categories := []string{
		"IT Services",
		"Smart Home Services",
		"Housekeeping & Janitorial",
		"Civil/MEP Services",
		"Landscaping Services",
		"Pest Control",
		"Concierge Services",
	}

	for _, cat := range categories {
		_, err := conn.Exec(context.Background(),
			"INSERT INTO request_categories (service_type_id, name, description) VALUES ($1, $2, $3) ON CONFLICT (service_type_id, name) DO NOTHING",
			serviceTypeID, cat, cat)
		if err != nil {
			log.Printf("Failed to insert category %s: %v", cat, err)
		} else {
			fmt.Printf("Added/Verified Category: %s\n", cat)
		}
	}
	fmt.Println("Population Complete")
}
