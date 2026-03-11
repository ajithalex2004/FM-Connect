package aims

import (
	"time"

	"github.com/trip-xl/fm-connect/backend/db"
)

type Incident struct {
	ID                   int        `json:"id"`
	Title                string     `json:"title"`
	Description          string     `json:"description"`
	Status               string     `json:"status"`   // New, Dispatched, On Scene, Closed
	Severity             string     `json:"severity"` // Code Red, Code Yellow, Code Green
	Type                 string     `json:"type"`     // Medical, Fire, Hazmat
	Location             string     `json:"location"`
	Address              string     `json:"address"`                // New: Explicit address text
	Channel              string     `json:"channel"`                // New: 999, App, IoT
	CallerName           string     `json:"caller_name"`            // New
	CallerPhone          string     `json:"caller_phone"`           // New
	CallerLanguage       string     `json:"caller_language"`        // New
	PatientCount         int        `json:"patient_count"`          // New
	SpecialNotes         string     `json:"special_notes"`          // New
	PatientName          string     `json:"patient_name,omitempty"` // Encrypted in future
	PatientAge           int        `json:"patient_age,omitempty"`
	PatientGender        string     `json:"patient_gender,omitempty"`
	PatientCondition     string     `json:"patient_condition,omitempty"`
	AssignedVehicleID    *string    `json:"assigned_vehicle_id,omitempty"`
	AssignedVehiclePlate string     `json:"assigned_vehicle_plate,omitempty"` // JOINed
	AssignedVehicleModel string     `json:"assigned_vehicle_model,omitempty"` // JOINed
	AssignedCrewIDs      string     `json:"assigned_crew_ids,omitempty"`
	RequesterID          int        `json:"requester_id"`
	CorporateID          int        `json:"corporate_id"`
	CreatedAt            time.Time  `json:"created_at"`
	UpdatedAt            time.Time  `json:"updated_at"`
	DispatchedAt         *time.Time `json:"dispatched_at,omitempty"`

	// Computed/Joined fields
	VehicleLocation string `json:"vehicle_location,omitempty"`
	ETA             string `json:"eta,omitempty"`
}

type IncidentLog struct {
	ID         int       `json:"id"`
	IncidentID int       `json:"incident_id"`
	Status     string    `json:"status"`
	Message    string    `json:"message"`
	ChangedBy  int       `json:"changed_by"`
	CreatedAt  time.Time `json:"created_at"`
}

// CreateIncident inserts a new incident into the database.
func CreateIncident(i *Incident) error {
	query := `
		INSERT INTO incidents (title, description, status, severity, type, location, address, channel, caller_name, caller_phone, caller_language, patient_count, special_notes, patient_name, patient_age, patient_gender, patient_condition, requester_id, corporate_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
		RETURNING id, created_at
	`
	// Defaults
	if i.Status == "" {
		i.Status = "New"
	}
	if i.Channel == "" {
		i.Channel = "Call Center" // Default
	}
	if i.PatientCount == 0 {
		i.PatientCount = 1
	}

	return db.DB.QueryRow(query, i.Title, i.Description, i.Status, i.Severity, i.Type, i.Location, i.Address, i.Channel, i.CallerName, i.CallerPhone, i.CallerLanguage, i.PatientCount, i.SpecialNotes, i.PatientName, i.PatientAge, i.PatientGender, i.PatientCondition, i.RequesterID, i.CorporateID).Scan(&i.ID, &i.CreatedAt)
}

// GetIncidentByID fetches a single incident.
func GetIncidentByID(id int) (*Incident, error) {
	query := `
		SELECT i.id, i.title, i.description, i.status, i.severity, i.type, i.location, i.address, i.channel, 
               i.caller_name, i.caller_phone, i.caller_language, i.patient_count, i.special_notes, 
               i.patient_name, i.patient_age, i.patient_gender, i.patient_condition, 
               i.assigned_vehicle_id, i.assigned_crew_ids, i.requester_id, i. corporate_id, i.created_at, i.updated_at, i.dispatched_at,
               v.license_plate, v.model
		FROM incidents i
        LEFT JOIN vehicles v ON i.assigned_vehicle_id = v.id
        WHERE i.id = $1
	`
	i := &Incident{}

	var plate, model *string // Nullable scan targets

	err := db.DB.QueryRow(query, id).Scan(
		&i.ID, &i.Title, &i.Description, &i.Status, &i.Severity, &i.Type, &i.Location, &i.Address, &i.Channel,
		&i.CallerName, &i.CallerPhone, &i.CallerLanguage, &i.PatientCount, &i.SpecialNotes,
		&i.PatientName, &i.PatientAge, &i.PatientGender, &i.PatientCondition,
		&i.AssignedVehicleID, &i.AssignedCrewIDs, &i.RequesterID, &i.CorporateID, &i.CreatedAt, &i.UpdatedAt, &i.DispatchedAt,
		&plate, &model,
	)
	if err != nil {
		return nil, err
	}

	if plate != nil {
		i.AssignedVehiclePlate = *plate
	}
	if model != nil {
		i.AssignedVehicleModel = *model
	}

	return i, nil
}

// AssignResources updates the incident with vehicle and crew.
func AssignResources(incidentID int, vehicleID string, crewIDs string, changedBy int) error {
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Update Incident
	_, err = tx.Exec(`UPDATE incidents SET assigned_vehicle_id = $1, assigned_crew_ids = $2, status = 'Dispatched', dispatched_at = NOW(), updated_at = NOW() WHERE id = $3`, vehicleID, crewIDs, incidentID)
	if err != nil {
		return err
	}

	// 2. Set Vehicle Status
	_, err = tx.Exec(`UPDATE vehicles SET status = 'Dispatched' WHERE id = $1`, vehicleID)
	if err != nil {
		return err
	}

	// 3. Log
	_, err = tx.Exec(`INSERT INTO incident_logs (incident_id, status, message, changed_by) VALUES ($1, 'Dispatched', 'Vehicle and Crew Assigned', $2)`, incidentID, changedBy)
	if err != nil {
		return err
	}

	return tx.Commit()
}

// UpdateIncidentStatus updates the status of an incident
func UpdateIncidentStatus(incidentID int, status string, changedBy int) error {
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Update Incident
	_, err = tx.Exec(`UPDATE incidents SET status = $1, updated_at = NOW() WHERE id = $2`, status, incidentID)
	if err != nil {
		return err
	}

	// 2. Log
	_, err = tx.Exec(`INSERT INTO incident_logs (incident_id, status, message, changed_by) VALUES ($1, $2, 'Status updated to ' || $2, $3)`, incidentID, status, changedBy)
	if err != nil {
		return err
	}

	return tx.Commit()
}

// GetIncidentLogs fetches logs for an incident
func GetIncidentLogs(incidentID int) ([]IncidentLog, error) {
	query := `SELECT id, incident_id, status, message, changed_by, created_at FROM incident_logs WHERE incident_id = $1 ORDER BY created_at ASC`
	rows, err := db.DB.Query(query, incidentID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var logs []IncidentLog
	for rows.Next() {
		var l IncidentLog
		if err := rows.Scan(&l.ID, &l.IncidentID, &l.Status, &l.Message, &l.ChangedBy, &l.CreatedAt); err != nil {
			continue
		}
		logs = append(logs, l)
	}
	return logs, nil
}
