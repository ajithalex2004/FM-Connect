package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	"github.com/joho/godotenv"
	_ "github.com/lib/pq"
	"golang.org/x/crypto/bcrypt"
)

func main() {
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

	email := "admin2@example.com"
	password := "securepassword"
	hashedPassword, _ := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)

	// Upsert manager user with COMPLETE FM-Connect schema
	// Columns: name, email, mobile, password, role, status
	_, err = db.Exec(`
		INSERT INTO users (name, email, mobile, password, role, status)
		VALUES ('Admin User', $1, '0000000000', $2, 'admin', 'Approved')
		ON CONFLICT (email) DO UPDATE 
		SET mobile = '0000000000', password = $2, role = 'admin', status = 'Approved'
	`, email, string(hashedPassword))

	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("Created/Updated admin2@example.com / securepassword (admin role, Approved status)")
}
