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

	// 1. Find Alex
	var alexID int
	var alexName string
	err := db.DB.QueryRow("SELECT id, name FROM users WHERE name ILIKE '%Alex%' LIMIT 1").Scan(&alexID, &alexName)
	if err != nil {
		fmt.Printf("Error finding Alex: %v\n", err)
		return
	}
	fmt.Printf("Found Technician: %s (ID: %d)\n", alexName, alexID)

	// 2. Check Assignments
	rows, err := db.DB.Query("SELECT id, title, status, assigned_to FROM service_requests WHERE assigned_to = $1", alexID)
	if err != nil {
		fmt.Printf("Error querying requests: %v\n", err)
		return
	}
	defer rows.Close()

	count := 0
	fmt.Println("\n--- Assigned Jobs ---")
	for rows.Next() {
		var rID int
		var title, status string
		var assignedTo int
		rows.Scan(&rID, &title, &status, &assignedTo)
		fmt.Printf("Request ID: %d | Title: %s | Status: %s | AssignedTo: %d\n", rID, title, status, assignedTo)
		count++
	}
	fmt.Printf("Total Jobs Found: %d\n", count)
}
