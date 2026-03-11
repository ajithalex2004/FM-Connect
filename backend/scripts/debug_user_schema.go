package main

import (
	"fmt"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
	"github.com/trip-xl/fm-connect/backend/db"
)

func main() {
	godotenv.Load()
	if err := db.Connect(); err != nil {
		fmt.Printf("Failed to connect: %v\n", err)
		os.Exit(1)
	}

	rows, err := db.DB.Query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users'")
	if err != nil {
		fmt.Println(err)
		return
	}
	defer rows.Close()

	fmt.Println("Columns in 'users' table:")
	for rows.Next() {
		var name, dtype string
		rows.Scan(&name, &dtype)
		fmt.Printf("- %s (%s)\n", name, dtype)
	}
}
