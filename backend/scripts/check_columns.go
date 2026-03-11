package main

import (
	"fmt"
	"log"

	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found")
	}

	if err := db.Connect(); err != nil {
		log.Fatal(err)
	}

	rows, err := db.DB.Query("SELECT id, invoice_number FROM invoices")
	if err != nil {
		log.Fatal(err)
	}
	defer rows.Close()

	fmt.Println("Invoices in DB:")
	for rows.Next() {
		var id int
		var num string
		rows.Scan(&id, &num)
		fmt.Printf("- ID: %d | Num: %s\n", id, num)
	}
}
