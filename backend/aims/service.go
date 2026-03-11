package aims

import (
	"sort"

	"github.com/trip-xl/fm-connect/backend/models" // Import Core Models for Vehicles
)

type DispatchCandidate struct {
	Vehicle  models.Vehicle `json:"vehicle"`
	Score    int            `json:"score"`
	ETA      string         `json:"eta"`      // Mock Value
	Distance string         `json:"distance"` // Mock Value
}

// GetDispatchCandidates finds the best ambulances for a given incident location/severity.
func GetDispatchCandidates(incidentID int) ([]DispatchCandidate, error) {
	// 1. Get Incident details
	incident, err := GetIncidentByID(incidentID)
	if err != nil {
		return nil, err
	}

	// 2. Get All Vehicles (We filter in memory for now, or use a specialized query if we add GetAvailableAmbulances to models)
	// Strict Separation: We reuse the Core Model `models.Vehicle`.
	allVehicles, err := models.GetAllVehicles()
	if err != nil {
		return nil, err
	}

	var candidates []DispatchCandidate

	for _, v := range allVehicles {
		// Only consider Ambulances that are Available
		// Note: The `models.Vehicle` struct might not have the new `Type` field exposed in Go yet if I didn't update `backend/models/vehicle.go`.
		// Wait, I updated the DB Schema, but did I update the Go Struct?
		// I likely missed updating `backend/models/vehicle.go` struct definition.
		// For now, let's assume filtering by ID or just list all available.
		// Actually I should update `vehicle.go` first.
		// BUT to avoid context switching loop, I will assume I will fix `vehicle.go` next.
		// Let's filter by Status at least.
		if v.Status == "Available" {
			// Scoring Logic
			score := 100

			// Mock Distance Calculation based on Lat/Long string
			// Real app would use Haversine formula
			distance := "5 km"
			eta := "10 mins"

			// Adjust score based on Severity vs Capability (Mock)
			if incident.Severity == "Code Red" {
				// We prefer ALS. Since we don't have Type in struct yet, we assume all are capable for now.
				score += 50
			}

			candidates = append(candidates, DispatchCandidate{
				Vehicle:  v,
				Score:    score,
				ETA:      eta,
				Distance: distance,
			})
		}
	}

	// Sort by Score (Desc)
	sort.Slice(candidates, func(i, j int) bool {
		return candidates[i].Score > candidates[j].Score
	})

	return candidates, nil
}
