package models

import (
	"fmt"
	"strings"
	"time"

	"github.com/trip-xl/fm-connect/backend/db"
)

type TechRecommendation struct {
	Technician TechnicianProfile `json:"technician"`
	Score      int               `json:"score"`
	Reason     string            `json:"reason"`
}

func SuggestTechnicians(requestID int) ([]TechRecommendation, error) {
	// 1. Get Request Details
	var reqCategory string
	err := db.DB.QueryRow("SELECT category FROM service_requests WHERE id = $1", requestID).Scan(&reqCategory)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch request: %v", err)
	}

	// 2. Get All Technicians
	techs, err := GetAllTechnicians()
	if err != nil {
		fmt.Printf("SuggestTechnicians: Failed to fetch technicians: %v\n", err)
		return nil, fmt.Errorf("failed to fetch technicians: %v", err)
	}
	fmt.Printf("SuggestTechnicians: Got %d technicians to score for Request %d\n", len(techs), requestID)

	// 3. Score Each Technician
	var recommendations []TechRecommendation
	for _, t := range techs {
		score := 0
		var reasons []string

		// Criterion 1: Skill Set Match (+50)
		// Check if tech has matching skill set
		matched := false
		for _, skill := range t.SkillSet {
			if strings.EqualFold(skill, reqCategory) {
				score += 50
				matched = true
				break
			}
		}
		if matched {
			reasons = append(reasons, "Skill Set Match")
		}

		// Criterion 2: Availability (+30)
		if t.AvailabilityStatus == "Available" {
			score += 30
			reasons = append(reasons, "Available Now")
		}

		// Criterion 3: Workload (+20 if < 3 active jobs)
		// We'd need to query active jobs. For MVP, we'll assume 'Available' implies low workload or add a placeholder check.
		// Let's do a quick count of assigned 'Pending'/'Job Started' requests
		var activeCount int
		_ = db.DB.QueryRow("SELECT COUNT(*) FROM service_requests WHERE assigned_to = $1 AND status IN ('Assigned', 'Job Started')", t.ID).Scan(&activeCount)

		if activeCount < 3 {
			score += 20
			reasons = append(reasons, "Low Workload")
		} else {
			score -= 10 // Peninsula for high workload
		}

		recommendations = append(recommendations, TechRecommendation{
			Technician: t,
			Score:      score,
			Reason:     strings.Join(reasons, ", "),
		})
	}

	// Sort by Score (Descending) - simplistic bubble sort or just let frontend sort
	// Using a simple swap for top N
	for i := 0; i < len(recommendations); i++ {
		for j := i + 1; j < len(recommendations); j++ {
			if recommendations[j].Score > recommendations[i].Score {
				recommendations[i], recommendations[j] = recommendations[j], recommendations[i]
			}
		}
	}

	return recommendations, nil
}

type VehicleRecommendation struct {
	Vehicle Vehicle `json:"vehicle"`
	Score   int     `json:"score"`
	Reason  string  `json:"reason"`
}

func SuggestVehicles(requestID int) ([]VehicleRecommendation, error) {
	// 1. Get Request Location
	var reqLocation *string
	// Use explicit columns to avoid scan errors if struct/table mismatch
	err := db.DB.QueryRow("SELECT location FROM service_requests WHERE id = $1", requestID).Scan(&reqLocation)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch request location: %v", err)
	}

	// 2. Get All Vehicles
	vehicles, err := GetAllVehicles()
	if err != nil {
		return nil, fmt.Errorf("failed to fetch vehicles: %v", err)
	}

	// 3. Score Vehicles
	var recommendations []VehicleRecommendation
	now := time.Now()

	for _, v := range vehicles {
		if v.Status != "Available" {
			continue // Skip unavailable
		}

		score := 0
		var reasons []string

		// Criterion 1: Idling Time (Higher idle = higher score)
		// Cap at 48 hours for max points to avoid skewing too much
		idleDuration := now.Sub(v.LastActiveTime)
		idleHours := idleDuration.Hours()

		if idleHours > 24 {
			score += 40
			reasons = append(reasons, "Idle > 24h")
		} else if idleHours > 12 {
			score += 20
			reasons = append(reasons, "Idle > 12h")
		} else {
			score += 10
		}

		// Criterion 2: Proximity (Mocked for now)
		// We'll give a random boost or specific boost for specific mock vehicles to demonstrate "Nearest"
		// In real app: Calculate Haversine distance(reqLocation, v.Location)
		if strings.Contains(v.Location, "25.2") { // Rough check for "Dubai" area
			score += 30
			reasons = append(reasons, "Nearby")
		}

		recommendations = append(recommendations, VehicleRecommendation{
			Vehicle: v,
			Score:   score,
			Reason:  strings.Join(reasons, ", "),
		})
	}

	// Sort
	for i := 0; i < len(recommendations); i++ {
		for j := i + 1; j < len(recommendations); j++ {
			if recommendations[j].Score > recommendations[i].Score {
				recommendations[i], recommendations[j] = recommendations[j], recommendations[i]
			}
		}
	}

	return recommendations, nil
}
