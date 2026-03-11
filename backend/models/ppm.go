package models

import (
	"time"

	"github.com/trip-xl/fm-connect/backend/db"
)

type PPMSchedule struct {
	ID            int        `json:"id"`
	AssetID       int        `json:"asset_id"`
	Title         string     `json:"title"`
	FrequencyDays int        `json:"frequency_days"`
	NextRunDate   time.Time  `json:"next_run_date"`
	LastRunDate   *time.Time `json:"last_run_date"`
	AssignedTo    *int       `json:"assigned_to"`
	AssetName     string     `json:"asset_name"`
}

func GetAllPPMSchedules() ([]PPMSchedule, error) {
	query := `
		SELECT s.id, s.asset_id, s.title, s.frequency_days, s.next_run_date, s.last_run_date, s.assigned_to, a.name
		FROM ppm_schedules s
		JOIN assets a ON s.asset_id = a.id
		ORDER BY s.next_run_date ASC
	`
	rows, err := db.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var schedules []PPMSchedule
	for rows.Next() {
		var s PPMSchedule
		if err := rows.Scan(&s.ID, &s.AssetID, &s.Title, &s.FrequencyDays, &s.NextRunDate, &s.LastRunDate, &s.AssignedTo, &s.AssetName); err != nil {
			return nil, err
		}
		schedules = append(schedules, s)
	}
	return schedules, nil
}

func CreatePPMSchedule(assetID int, title string, frequencyDays int, nextRunDate time.Time) error {
	query := `
		INSERT INTO ppm_schedules (asset_id, title, frequency_days, next_run_date)
		VALUES ($1, $2, $3, $4)
	`
	_, err := db.DB.Exec(query, assetID, title, frequencyDays, nextRunDate)
	return err
}

// Logic to check if a PPM is due and create a job
// This would typically run in a background cron job
// For MVP, we can expose an endpoint to "Run Scheduler"
func RunPPMScheduler() (int, error) {
	// Find due schedules
	rows, err := db.DB.Query(`SELECT id, asset_id, title, frequency_days, next_run_date, assigned_to FROM ppm_schedules WHERE next_run_date <= CURRENT_DATE`)
	if err != nil {
		return 0, err
	}
	defer rows.Close()

	count := 0
	for rows.Next() {
		var s PPMSchedule
		rows.Scan(&s.ID, &s.AssetID, &s.Title, &s.FrequencyDays, &s.NextRunDate, &s.AssignedTo)

		// Create Service Request
		// Note: We need requester_id. Let's use System/Admin (ID 1) for PPM
		_, err := CreateRequest("PPM: "+s.Title, "Scheduled Preventive Maintenance", "New", "PPM", "", "High", "Asset Location", s.NextRunDate, 1, nil)
		if err == nil {
			// Update next run date
			newDate := s.NextRunDate.AddDate(0, 0, s.FrequencyDays)
			db.DB.Exec("UPDATE ppm_schedules SET last_run_date = $1, next_run_date = $2 WHERE id = $3", s.NextRunDate, newDate, s.ID)
			count++
		}
	}
	return count, nil
}
