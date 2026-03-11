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
	// Load environment variables
	dir, _ := os.Getwd()
	fmt.Println("Current working directory:", dir)

	// Try loading from .env in current directory
	if err := godotenv.Load(); err != nil {
		fmt.Println("Error loading .env from CWD:", err)
		// Try parent
		if err := godotenv.Load("../.env"); err != nil {
			fmt.Println("Warning: Could not load .env file (assuming env vars are set)")
		}
	}
	fmt.Println("Loaded .env successfully")

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL not found in .env")
	}

	db, err := sql.Open("postgres", dbURL)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		log.Fatal("Failed to connect to database:", err)
	}
	fmt.Println("Successfully connected to the database!")

	// SQL to create tables
	schemaSQL := `
	-- 1. Corporate Master
	CREATE TABLE IF NOT EXISTS corporates (
		id SERIAL PRIMARY KEY,
		name TEXT NOT NULL,
		type TEXT NOT NULL,
		contract_start DATE,
		contract_end DATE,
		sla_tier TEXT DEFAULT 'Standard',
		billing_mode TEXT DEFAULT 'Centralized', -- Centralized OR Tenant-wise
		contact_name TEXT,
		contact_email TEXT,
		created_at TIMESTAMP DEFAULT NOW(),
		updated_at TIMESTAMP DEFAULT NOW()
	);

	-- 2. Property Hierarchy: Sites
	CREATE TABLE IF NOT EXISTS sites (
		id SERIAL PRIMARY KEY,
		corporate_id INT REFERENCES corporates(id) ON DELETE CASCADE,
		name TEXT NOT NULL,
		location TEXT,
		created_at TIMESTAMP DEFAULT NOW()
	);

	-- 3. Property Hierarchy: Buildings
	CREATE TABLE IF NOT EXISTS buildings (
		id SERIAL PRIMARY KEY,
		site_id INT REFERENCES sites(id) ON DELETE CASCADE,
		name TEXT NOT NULL,
		created_at TIMESTAMP DEFAULT NOW()
	);

	-- 4. Property Hierarchy: Floors
	CREATE TABLE IF NOT EXISTS floors (
		id SERIAL PRIMARY KEY,
		building_id INT REFERENCES buildings(id) ON DELETE CASCADE,
		name TEXT NOT NULL,
		created_at TIMESTAMP DEFAULT NOW()
	);

	-- 5. Property Hierarchy: Units
	CREATE TABLE IF NOT EXISTS units (
		id SERIAL PRIMARY KEY,
		floor_id INT REFERENCES floors(id) ON DELETE CASCADE,
		name TEXT NOT NULL,
		type TEXT DEFAULT 'Office', -- Office, Shop, Apartment
		status TEXT DEFAULT 'Vacant', -- Occupied, Vacant
		created_at TIMESTAMP DEFAULT NOW()
	);

	-- 6. Authorized Requestors (Pre-approved List)
	CREATE TABLE IF NOT EXISTS authorized_requestors (
		id SERIAL PRIMARY KEY,
		corporate_id INT REFERENCES corporates(id) ON DELETE CASCADE,
		unit_id INT REFERENCES units(id) ON DELETE SET NULL, -- Can be null if generic corp staff
		name TEXT NOT NULL,
		email TEXT NOT NULL,
		mobile TEXT,
		role TEXT DEFAULT 'Requestor', -- Requestor, Supervisor
		created_at TIMESTAMP DEFAULT NOW()
	);

	-- Add Status to Users table if not exists (for pending approvals)
	ALTER TABLE users ADD COLUMN IF NOT EXISTS corporate_id INT REFERENCES corporates(id) ON DELETE SET NULL;
	ALTER TABLE users ADD COLUMN IF NOT EXISTS unit_id INT REFERENCES units(id) ON DELETE SET NULL;
	ALTER TABLE users ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Approved'; -- Start existing as approved. New ones might be 'Pending'
	`

	_, err = db.Exec(schemaSQL)
	if err != nil {
		log.Fatalf("Failed to execute migration: %v", err)
	}

	fmt.Println("Successfully created Onboarding tables!")
}
