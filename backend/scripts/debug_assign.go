package main

import (
	"fmt"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
	"github.com/trip-xl/fm-connect/backend/models"
)

func main() {
	// Load .env
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	// Connect to DB
	if err := db.Connect(); err != nil {
		fmt.Printf("Failed to connect to DB: %v\n", err)
		os.Exit(1)
	}

	// Hardcode test values: Request 3 (from screenshot), Tech 10 (from debug output), Admin 1
	reqID := 3
	techID := 10
	adminID := 1

	fmt.Printf("Attempting to assign Request %d to Tech %d by Admin %d...\n", reqID, techID, adminID)

	err := models.AssignRequest(reqID, techID, adminID)
	if err != nil {
		fmt.Printf("Assignment FAILED: %v\n", err)
	} else {
		fmt.Println("Assignment SUCCESS!")
	}
}
