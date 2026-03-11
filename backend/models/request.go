package models

import (
	"fmt"
	"time"

	"github.com/trip-xl/fm-connect/backend/db"
)

type ServiceRequest struct {
	ID               int       `json:"id"`
	ReferenceID      string    `json:"reference_id"` // Virtual Field
	RequesterID      int       `json:"requester_id"`
	Title            string    `json:"title"`
	Description      *string   `json:"description"`
	Status           string    `json:"status"`
	Location         *string   `json:"location"`
	Category         string    `json:"category"`
	SubCategory      string    `json:"sub_category"` // Stores comma-separated sub-categories
	Priority         string    `json:"priority"`
	ServiceNeeded    time.Time `json:"service_needed"`
	RequesterName    *string   `json:"requester_name,omitempty"`
	RequesterContact *string   `json:"requester_contact,omitempty"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`

	// Workflow / Vehicle Fields
	VehicleID  *int    `json:"vehicle_id,omitempty"`
	DriverType *string `json:"driver_type,omitempty"`
	DriverName *string `json:"driver_name,omitempty"`
	AssignedTo *int    `json:"assigned_to,omitempty"`
}

type DashboardStats struct {
	Total       int `json:"total_requests"`
	Active      int `json:"active_requests"`
	Critical    int `json:"critical_requests"`
	Completed   int `json:"completed_requests"`
	EnRoute     int `json:"en_route_requests"`
	OnSite      int `json:"on_site_requests"`
	JobStarted  int `json:"job_started_requests"`
	SLAAtRisk   int `json:"sla_at_risk_requests"`
	Technicians int `json:"technicians_count"`
	Assets      int `json:"assets_count"`
	KPIs        struct {
		HandlingTime   string `json:"handling_time"`
		ResponseTime   string `json:"response_time"`
		CompletionTime string `json:"completion_time"`
	} `json:"kpis"`
	Activity []RequestLog `json:"recent_activity"`
}

type RequestLog struct {
	ID        int       `json:"id"`
	RequestID int       `json:"request_id"`
	Status    string    `json:"status"`
	Title     string    `json:"title"`
	ChangedBy string    `json:"changed_by"`
	CreatedAt time.Time `json:"created_at"`
}

// Helper to generate ReferenceID
func (r *ServiceRequest) GenerateReferenceID() {
	// Format: SR + YY + (1000 + ID)
	// Example: ID=1, Year=2025 -> SR251001
	r.ReferenceID = fmt.Sprintf("SR%s%d", r.CreatedAt.Format("06"), 1000+r.ID)
}

func CreateRequest(title, description, status, category, subCategory, priority, location string, serviceNeeded time.Time, requestorID int, corporateID *int) (*ServiceRequest, error) {
	var id int
	createdAt := time.Now()
	updatedAt := createdAt

	if status == "" {
		status = "New"
	}
	query := `
		INSERT INTO service_requests (title, description, status, category, sub_category, priority, location, service_needed, requester_id, corporate_id, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
		RETURNING id
	`
	// Execute Query
	err := db.DB.QueryRow(query,
		title, description, status, category, subCategory, priority, location, serviceNeeded, requestorID, corporateID, createdAt, updatedAt).Scan(&id)
	if err != nil {
		return nil, err
	}

	req := &ServiceRequest{
		ID:            id,
		RequesterID:   requestorID,
		Title:         title,
		Status:        status,
		Category:      category,
		SubCategory:   subCategory,
		Priority:      priority,
		ServiceNeeded: serviceNeeded,
		CreatedAt:     createdAt,
		UpdatedAt:     updatedAt,
	}
	if description != "" {
		req.Description = &description
	}
	if location != "" {
		req.Location = &location
	}

	req.GenerateReferenceID() // Generate ID
	return req, nil
}

func GetRequestByID(id int) (*ServiceRequest, error) {
	query := `
		SELECT r.id, r.requester_id, r.title, r.description, COALESCE(r.status, 'New'), r.location, COALESCE(r.category, ''), COALESCE(r.priority, 'Low'), COALESCE(r.service_needed, r.created_at), r.created_at, r.updated_at,
		       u.name, COALESCE(u.mobile, u.email), r.assigned_to, r.vehicle_id, r.driver_type, r.driver_name
		FROM service_requests r
		LEFT JOIN users u ON r.requester_id = u.id
		WHERE r.id = $1
	`
	var r ServiceRequest
	var name, contact, status string
	var assignedTo *int
	var vehicleID *int
	var driverType, driverName *string

	err := db.DB.QueryRow(query, id).Scan(
		&r.ID, &r.RequesterID, &r.Title, &r.Description, &status, &r.Location, &r.Category, &r.Priority, &r.ServiceNeeded, &r.CreatedAt, &r.UpdatedAt,
		&name, &contact, &assignedTo, &vehicleID, &driverType, &driverName,
	)
	if err != nil {
		return nil, err
	}
	r.Status = status
	r.RequesterName = &name
	r.RequesterContact = &contact
	r.AssignedTo = assignedTo
	r.VehicleID = vehicleID
	r.DriverType = driverType
	r.DriverName = driverName
	r.GenerateReferenceID() // Generate ID
	return &r, nil
}

func GetRequestsByUserID(userID int) ([]ServiceRequest, error) {
	query := `
		SELECT r.id, r.requester_id, r.title, r.description, COALESCE(r.status, 'New'), r.location, COALESCE(r.category, ''), COALESCE(r.priority, 'Low'), COALESCE(r.service_needed, r.created_at), r.created_at, r.updated_at
		FROM service_requests r
		WHERE r.requester_id = $1
		ORDER BY r.created_at DESC
	`
	rows, err := db.DB.Query(query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var requests []ServiceRequest
	for rows.Next() {
		var r ServiceRequest
		if err := rows.Scan(
			&r.ID, &r.RequesterID, &r.Title, &r.Description, &r.Status, &r.Location, &r.Category, &r.Priority, &r.ServiceNeeded, &r.CreatedAt, &r.UpdatedAt,
		); err != nil {
			return nil, err
		}
		r.GenerateReferenceID() // Generate ID
		requests = append(requests, r)
	}
	return requests, nil
}

func GetRequestsAssignedTo(technicianID int) ([]ServiceRequest, error) {
	fmt.Printf("[GetRequestsAssignedTo] Fetching for TechID: %d\n", technicianID)

	query := `
		SELECT r.id, r.requester_id, r.title, r.description, COALESCE(r.status, 'New'), r.location, COALESCE(r.category, ''), COALESCE(r.priority, 'Low'), COALESCE(r.service_needed, r.created_at), r.created_at, r.updated_at,
		u.name, COALESCE(u.mobile, u.email)
		FROM service_requests r
		LEFT JOIN users u ON r.requester_id = u.id
		WHERE r.assigned_to = $1
		ORDER BY r.created_at DESC
	`
	rows, err := db.DB.Query(query, technicianID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var requests []ServiceRequest
	for rows.Next() {
		var r ServiceRequest
		var name, contact string
		if err := rows.Scan(
			&r.ID, &r.RequesterID, &r.Title, &r.Description, &r.Status, &r.Location, &r.Category, &r.Priority, &r.ServiceNeeded, &r.CreatedAt, &r.UpdatedAt,
			&name, &contact,
		); err != nil {
			return nil, err
		}
		r.RequesterName = &name
		r.RequesterContact = &contact
		r.GenerateReferenceID()
		requests = append(requests, r)
	}
	return requests, nil
}

func GetAllRequestsWithUserDetails() ([]ServiceRequest, error) {
	query := `
		SELECT r.id, r.requester_id, r.title, r.description, COALESCE(r.status, 'New'), r.location, COALESCE(r.category, ''), COALESCE(r.priority, 'Low'), COALESCE(r.service_needed, r.created_at), r.created_at, r.updated_at,
		       u.name, COALESCE(u.mobile, u.email), r.assigned_to
		FROM service_requests r
		LEFT JOIN users u ON r.requester_id = u.id
		ORDER BY r.created_at DESC
	`
	rows, err := db.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var requests []ServiceRequest
	for rows.Next() {
		var r ServiceRequest
		var name, contact string
		var assignedTo *int
		if err := rows.Scan(
			&r.ID, &r.RequesterID, &r.Title, &r.Description, &r.Status, &r.Location, &r.Category, &r.Priority, &r.ServiceNeeded, &r.CreatedAt, &r.UpdatedAt,
			&name, &contact, &assignedTo,
		); err != nil {
			return nil, err
		}
		r.RequesterName = &name
		r.RequesterContact = &contact
		r.AssignedTo = assignedTo
		r.GenerateReferenceID() // Generate ID
		requests = append(requests, r)
	}
	return requests, nil
}

func UpdateRequestStatus(id int, status string, changedBy int) error {
	fmt.Printf("[UpdateRequestStatus] Updating ID=%d to Status=%s by User=%d\n", id, status, changedBy)
	_, err := db.DB.Exec("UPDATE service_requests SET status = $1, updated_at = NOW() WHERE id = $2", status, id)
	if err != nil {
		fmt.Printf("[UpdateRequestStatus] Update failed: %v\n", err)
		return err
	}

	// Determine user name for log
	var userName string
	err = db.DB.QueryRow("SELECT name FROM users WHERE id = $1", changedBy).Scan(&userName)
	if err != nil {
		fmt.Printf("[UpdateRequestStatus] User lookup warning: %v\n", err)
	}
	if userName == "" {
		userName = "Unknown"
	}

	// Log change
	_, err = db.DB.Exec("INSERT INTO request_logs (request_id, status, title, changed_by, created_at) VALUES ($1, $2, $3, $4, NOW())",
		id, status, fmt.Sprintf("Status updated to %s", status), userName)
	if err != nil {
		fmt.Printf("[UpdateRequestStatus] Log insert failed: %v\n", err)
	}

	return err
}

func AssignRequest(requestID int, technicianID int, vehicleID *int, assignedBy int) error {
	fmt.Printf("[AssignRequest] ReqID=%d, TechID=%d, VehicleID=%v, AdminID=%d\n", requestID, technicianID, vehicleID, assignedBy)

	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Update Request
	_, err = tx.Exec("UPDATE service_requests SET assigned_to = $1, vehicle_id = $2, status = 'Assigned', updated_at = NOW() WHERE id = $3",
		technicianID, vehicleID, requestID)
	if err != nil {
		fmt.Printf("[AssignRequest] Update Request failed: %v\n", err)
		return err
	}

	// 2. Lock Vehicle if assigned
	if vehicleID != nil {
		_, err = tx.Exec("UPDATE vehicles SET status = 'In Use' WHERE id = $1", *vehicleID)
		if err != nil {
			fmt.Printf("[AssignRequest] Update Vehicle Status failed: %v\n", err)
			return err
		}
	}

	if err := tx.Commit(); err != nil {
		return err
	}

	return UpdateRequestStatus(requestID, "Assigned", assignedBy)
}

func AssignVehicle(requestID int, vehicleID, driverType, driverName string, assignedBy int) error {
	_, err := db.DB.Exec("UPDATE service_requests SET vehicle_id = $1, driver_type = $2, driver_name = $3, status = 'Vehicle Assigned', updated_at = NOW() WHERE id = $4",
		vehicleID, driverType, driverName, requestID)
	if err != nil {
		return err
	}
	return UpdateRequestStatus(requestID, "Vehicle Assigned", assignedBy)
}

func GetDashboardStats() (*DashboardStats, error) {
	stats := &DashboardStats{}

	db.DB.QueryRow("SELECT COUNT(*) FROM service_requests").Scan(&stats.Total)
	db.DB.QueryRow("SELECT COUNT(*) FROM service_requests WHERE status NOT IN ('Completed', 'Closed', 'Rejected', 'Cancelled')").Scan(&stats.Active)
	db.DB.QueryRow("SELECT COUNT(*) FROM service_requests WHERE priority = 'Critical' AND status NOT IN ('Completed', 'Closed', 'Rejected', 'Cancelled')").Scan(&stats.Critical)
	db.DB.QueryRow("SELECT COUNT(*) FROM service_requests WHERE status = 'Completed'").Scan(&stats.Completed)

	// New Status Counts
	db.DB.QueryRow("SELECT COUNT(*) FROM service_requests WHERE status = 'En Route'").Scan(&stats.EnRoute)
	db.DB.QueryRow("SELECT COUNT(*) FROM service_requests WHERE status = 'On Site'").Scan(&stats.OnSite)
	db.DB.QueryRow("SELECT COUNT(*) FROM service_requests WHERE status = 'Job Started'").Scan(&stats.JobStarted)

	// SLA At Risk: Active requests where service_needed is in the past
	db.DB.QueryRow("SELECT COUNT(*) FROM service_requests WHERE status NOT IN ('Completed', 'Job Completed', 'Closed', 'Rejected', 'Cancelled') AND service_needed < NOW()").Scan(&stats.SLAAtRisk)

	db.DB.QueryRow("SELECT COUNT(*) FROM users WHERE role = 'technician'").Scan(&stats.Technicians)
	db.DB.QueryRow("SELECT COUNT(*) FROM assets").Scan(&stats.Assets)

	// Mock KPIs for now
	stats.KPIs.HandlingTime = "2h 15m"
	stats.KPIs.ResponseTime = "45m"
	stats.KPIs.CompletionTime = "3h 30m"

	// Fetch recent activity
	rows, err := db.DB.Query("SELECT id, request_id, status, title, changed_by, created_at FROM request_logs ORDER BY created_at DESC LIMIT 5")
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var l RequestLog
			rows.Scan(&l.ID, &l.RequestID, &l.Status, &l.Title, &l.ChangedBy, &l.CreatedAt)
			stats.Activity = append(stats.Activity, l)
		}
	}

	return stats, nil
}

func GetRequestsByTechnicianID(techID int) ([]ServiceRequest, error) {
	query := `
		SELECT r.id, r.requester_id, r.title, r.description, COALESCE(r.status, 'New'), r.location, COALESCE(r.category, ''), COALESCE(r.priority, 'Low'), COALESCE(r.service_needed, r.created_at), r.created_at, r.updated_at,
		       u.name, COALESCE(u.mobile, u.email), r.assigned_to
		FROM service_requests r
		LEFT JOIN users u ON r.requester_id = u.id
		WHERE r.assigned_to = $1
		ORDER BY r.service_needed ASC
	`
	rows, err := db.DB.Query(query, techID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var requests []ServiceRequest
	for rows.Next() {
		var r ServiceRequest
		var name, contact string
		var assignedTo *int
		if err := rows.Scan(
			&r.ID, &r.RequesterID, &r.Title, &r.Description, &r.Status, &r.Location, &r.Category, &r.Priority, &r.ServiceNeeded, &r.CreatedAt, &r.UpdatedAt,
			&name, &contact, &assignedTo,
		); err != nil {
			return nil, err
		}
		r.RequesterName = &name
		r.RequesterContact = &contact
		r.AssignedTo = assignedTo
		r.GenerateReferenceID() // Generate ID
		requests = append(requests, r)
	}
	return requests, nil
}

func GetRequestLogs(requestID int) ([]RequestLog, error) {
	rows, err := db.DB.Query("SELECT id, request_id, status, title, changed_by, created_at FROM request_logs WHERE request_id = $1 ORDER BY created_at ASC", requestID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var logs []RequestLog
	for rows.Next() {
		var l RequestLog
		if err := rows.Scan(&l.ID, &l.RequestID, &l.Status, &l.Title, &l.ChangedBy, &l.CreatedAt); err != nil {
			continue
		}
		logs = append(logs, l)
	}
	return logs, nil
}
