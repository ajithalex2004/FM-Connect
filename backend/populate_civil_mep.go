package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"strings"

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

	// 1. Get Category ID for "Civil/MEP Services"
	var categoryID int
	err = conn.QueryRow(context.Background(), "SELECT id FROM request_categories WHERE name = 'Civil/MEP Services'").Scan(&categoryID)
	if err != nil {
		log.Fatalf("Category 'Civil/MEP Services' not found: %v", err)
	}
	fmt.Printf("Found Category ID: %d for Civil/MEP Services\n", categoryID)

	// 2. Sub-Categories to Add
	subCategories := []string{
		"Electrical Systems Maintenance",
		"HVAC Systems Maintenance",
		"Plumbing & Drainage",
		"Fire Fighting & Fire Alarm Systems",
		"BMS / IBMS",
		"CCTV",
		"Access Control",
		"Painting",
		"Tiling",
		"Masonry Works",
		"Carpentry",
	}

	for _, sub := range subCategories {
		sub = strings.TrimSpace(sub)

		// Ensure unique usage of parameters: $1, $2, $3
		_, err := conn.Exec(context.Background(),
			"INSERT INTO request_sub_categories (category_id, name, description) VALUES ($1, $2, $3)",
			categoryID, sub, sub)

		if err != nil {
			log.Printf("Failed to insert sub-category %s: %v", sub, err)
		} else {
			fmt.Printf("Added: %s\n", sub)
		}
	}
	fmt.Println("Population Complete")
}
