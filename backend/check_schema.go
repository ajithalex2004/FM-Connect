package main

import (
	"fmt"
	"log"

	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	godotenv.Load()
	if err := db.Connect(); err != nil {
		log.Fatalf("DB Connect Error: %v", err)
	}

	// Check incident_logs columns
	fmt.Println("Checking incident_logs table schema...")
	rows, err := db.DB.Query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'incident_logs'
    `)
	if err != nil {
		log.Fatalf("Query Error: %v", err)
	}
	defer rows.Close()

	for rows.Next() {
		var col, dtype string
		rows.Scan(&col, &dtype)
		fmt.Printf("Column: %s, Type: %s\n", col, dtype)
	}
}
