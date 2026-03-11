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

	// Transaction
	tx, err := conn.Begin(context.Background())
	if err != nil {
		log.Fatalf("Error starting transaction: %v", err)
	}
	defer tx.Rollback(context.Background())

	// Delete sub-categories first
	_, err = tx.Exec(context.Background(), "DELETE FROM request_sub_categories")
	if err != nil {
		log.Fatalf("Error deleting sub-categories: %v", err)
	}
	fmt.Println("Deleted all sub-categories")

	// Delete categories
	_, err = tx.Exec(context.Background(), "DELETE FROM request_categories")
	if err != nil {
		log.Fatalf("Error deleting categories: %v", err)
	}
	fmt.Println("Deleted all categories")

	if err := tx.Commit(context.Background()); err != nil {
		log.Fatalf("Error committing transaction: %v", err)
	}

	fmt.Println("Successfully cleared Categories and Sub-Categories")
}
