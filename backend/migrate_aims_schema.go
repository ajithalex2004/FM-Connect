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
	// Load .env file
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found")
	}

	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		log.Fatal("DATABASE_URL is not set")
	}

	conn, err := pgx.Connect(context.Background(), databaseURL)
	if err != nil {
		log.Fatalf("Unable to connect to database: %v", err)
	}
	defer conn.Close(context.Background())

	ctx := context.Background()

	// 1. Add feature flags to corporates
	_, err = conn.Exec(ctx, `ALTER TABLE corporates ADD COLUMN IF NOT EXISTS license_features TEXT DEFAULT '[]';`)
	if err != nil {
		log.Printf("Error adding license_features: %v", err)
	} else {
		fmt.Println("Added license_features to corporates")
	}

	// 2. Add type to vehicles (Ambulance vs Standard)
	_, err = conn.Exec(ctx, `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'Standard';`)
	if err != nil {
		log.Printf("Error adding type to vehicles: %v", err)
	} else {
		fmt.Println("Added type to vehicles")
	}

	// 3. Add vehicle assignment to inventory (Vehicle-centric stock)
	_, err = conn.Exec(ctx, `ALTER TABLE inventory ADD COLUMN IF NOT EXISTS assigned_vehicle_id TEXT REFERENCES vehicles(id);`)
	if err != nil {
		log.Printf("Error adding assigned_vehicle_id to inventory: %v", err)
	} else {
		fmt.Println("Added assigned_vehicle_id to inventory")
	}

	// 4. Create Incidents Table
	_, err = conn.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS incidents (
			id SERIAL PRIMARY KEY,
			title TEXT NOT NULL,
			description TEXT,
			status TEXT DEFAULT 'New', -- New, Dispatched, On Scene, Transporting, Closed
			severity TEXT NOT NULL,    -- Code Red, Code Yellow, Code Green
			type TEXT NOT NULL,        -- Medical, Fire, Hazmat
			location TEXT,             -- GPS Lat/Long string or Address
			
			-- Patient Details (Encrypted/Minimal for now)
			patient_name TEXT,
			patient_age INT,
			patient_gender TEXT,
			patient_condition TEXT,
			
			-- Dispatch Details
			assigned_vehicle_id TEXT REFERENCES vehicles(id),
			assigned_crew_ids TEXT, -- CSV of User IDs (Paramedics)
			
			requester_id INT REFERENCES users(id),
			corporate_id INT REFERENCES corporates(id),
			
			created_at TIMESTAMPTZ DEFAULT NOW(),
			updated_at TIMESTAMPTZ DEFAULT NOW(),
			dispatched_at TIMESTAMPTZ,
			arrived_at_scene_at TIMESTAMPTZ,
			transport_started_at TIMESTAMPTZ,
			hospital_arrival_at TIMESTAMPTZ,
			closed_at TIMESTAMPTZ
		);
	`)
	if err != nil {
		log.Printf("Error creating incidents table: %v", err)
	} else {
		fmt.Println("Created incidents table")
	}

	// 5. Create Incident Logs Table
	_, err = conn.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS incident_logs (
			id SERIAL PRIMARY KEY,
			incident_id INT REFERENCES incidents(id),
			status TEXT NOT NULL,
			message TEXT,
			changed_by INT REFERENCES users(id),
			created_at TIMESTAMPTZ DEFAULT NOW()
		);
	`)
	if err != nil {
		log.Printf("Error creating incident_logs table: %v", err)
	} else {
		fmt.Println("Created incident_logs table")
	}

	fmt.Println("AIMS Schema Migration Completed Successfully")
}
