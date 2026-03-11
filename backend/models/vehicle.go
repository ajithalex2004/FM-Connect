package models

import (
	"time"
)

type Vehicle struct {
	ID             string    `json:"id"`
	Make           string    `json:"make"`
	Model          string    `json:"model"`
	LicensePlate   string    `json:"license_plate"`
	Type           string    `json:"type"`     // Added: Ambulance, Standard
	Status         string    `json:"status"`   // Available, In Use, Maintenance
	Location       string    `json:"location"` // "Lat,Long"
	LastActiveTime time.Time `json:"last_active_time"`
}

// Mock vehicle data for MVP
var MockVehicles = []Vehicle{
	{ID: "V001", Make: "Toyota", Model: "Hiace", LicensePlate: "DXB 12345", Type: "Standard", Status: "Available", Location: "25.2048,55.2708", LastActiveTime: time.Now().Add(-2 * time.Hour)},
	{ID: "V002", Make: "Nissan", Model: "Urvan", LicensePlate: "DXB 67890", Type: "Standard", Status: "Available", Location: "25.276987,55.296249", LastActiveTime: time.Now().Add(-24 * time.Hour)},
	{ID: "V003", Make: "Mercedes", Model: "Sprinter", LicensePlate: "AMB 999", Type: "Ambulance", Status: "Available", Location: "25.1972,55.2744", LastActiveTime: time.Now()},
	{ID: "V004", Make: "Ford", Model: "Transit", LicensePlate: "DXB 44556", Type: "Standard", Status: "Available", Location: "25.0657,55.1713", LastActiveTime: time.Now().Add(-5 * time.Hour)},
}

func GetAllVehicles() ([]Vehicle, error) {
	// In a real app, query DB. For now, return mock.
	return MockVehicles, nil
}

func GetVehicleByID(id string) (*Vehicle, error) {
	for _, v := range MockVehicles {
		if v.ID == id {
			return &v, nil
		}
	}
	return nil, nil // Not found
}
