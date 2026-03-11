package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	"github.com/joho/godotenv"
	_ "github.com/lib/pq"
)

func main() {
	// Load .env
	godotenv.Load()

	connStr := os.Getenv("DATABASE_URL")
	if connStr == "" {
		connStr = "postgres://postgres:password@localhost:5432/fm_connect?sslmode=disable"
	}

	db, err := sql.Open("postgres", connStr)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	email := "kumar@tripxl.ai"
	targetRole := "admin"

	res, err := db.Exec("UPDATE users SET role = $1 WHERE email = $2", targetRole, email)
	if err != nil {
		log.Fatal(err)
	}

	rows, _ := res.RowsAffected()
	fmt.Printf("Updated %d users. Set %s to role %s.\n", rows, email, targetRole)
}
