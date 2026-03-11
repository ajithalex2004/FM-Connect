package handlers

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/trip-xl/fm-connect/backend/models"
)

func ListPPMSchedules(w http.ResponseWriter, r *http.Request) {
	schedules, err := models.GetAllPPMSchedules()
	if err != nil {
		http.Error(w, "Failed to fetch schedules", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(schedules)
}

type CreatePPMRequest struct {
	AssetID       int    `json:"asset_id"`
	Title         string `json:"title"`
	FrequencyDays int    `json:"frequency_days"`
	NextRunDate   string `json:"next_run_date"`
}

func CreatePPMSchedule(w http.ResponseWriter, r *http.Request) {
	var req CreatePPMRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid input", http.StatusBadRequest)
		return
	}

	date, _ := time.Parse("2006-01-02", req.NextRunDate)
	if err := models.CreatePPMSchedule(req.AssetID, req.Title, req.FrequencyDays, date); err != nil {
		http.Error(w, "Failed to create schedule: "+err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]string{"message": "Schedule created"})
}

func TriggerPPMScheduler(w http.ResponseWriter, r *http.Request) {
	count, err := models.RunPPMScheduler()
	if err != nil {
		http.Error(w, "Scheduler failed: "+err.Error(), http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(map[string]interface{}{"message": "Scheduler ran", "jobs_created": count})
}
