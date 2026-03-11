package models

import (
	"fmt"
	"strings"
	"time"

	"github.com/trip-xl/fm-connect/backend/db"
)

type Corporate struct {
	ID              int       `json:"id"`
	CorporateIDStr  string    `json:"corporate_id_str"` // Display ID (CORP-XXXX)
	Name            string    `json:"name"`
	Type            string    `json:"type"`
	ContractType    string    `json:"contract_type"` // AMC / SLA
	ContractStart   time.Time `json:"contract_start"`
	ContractEnd     time.Time `json:"contract_end"`
	SLATier         string    `json:"sla_tier"`
	BillingMode     string    `json:"billing_mode"`
	BillingType     string    `json:"billing_type"` // Contract / Chargeable
	CostCenter      string    `json:"cost_center"`
	ContactName     string    `json:"contact_name"`
	ContactPhone    string    `json:"contact_phone"`
	ContactEmail    string    `json:"contact_email"`
	ApprovalMode    string    `json:"approval_mode"`              // Auto / Manual
	Escalation      string    `json:"escalation_matrix"`          // Text description
	ContractDocURL  string    `json:"contract_doc_url"`           // Path to uploaded contract
	AllowedDomains  string    `json:"allowed_domains"`            // Comma separated
	AllowedService  string    `json:"allowed_service_categories"` // Comma separated
	LicenseFeatures string    `json:"license_features"`           // JSON Array: ["FM", "AIMS"]
	CreatedAt       time.Time `json:"created_at"`
}

func (c *Corporate) HasFeature(feature string) bool {
	return strings.Contains(c.LicenseFeatures, fmt.Sprintf(`"%s"`, feature))
}

type Site struct {
	ID          int       `json:"id"`
	CorporateID int       `json:"corporate_id"`
	Name        string    `json:"name"`
	Location    string    `json:"location"`
	CreatedAt   time.Time `json:"created_at"`
}

type Building struct {
	ID        int       `json:"id"`
	SiteID    int       `json:"site_id"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
}

type Floor struct {
	ID         int       `json:"id"`
	BuildingID int       `json:"building_id"`
	Name       string    `json:"name"`
	CreatedAt  time.Time `json:"created_at"`
}

type Unit struct {
	ID        int       `json:"id"`
	FloorID   int       `json:"floor_id"`
	Name      string    `json:"name"`
	Type      string    `json:"type"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

type AuthorizedRequestor struct {
	ID          int       `json:"id"`
	CorporateID int       `json:"corporate_id"`
	UnitID      *int      `json:"unit_id"`
	Name        string    `json:"name"`
	Email       string    `json:"email"`
	Mobile      string    `json:"mobile"`
	Role        string    `json:"role"`
	CreatedAt   time.Time `json:"created_at"`
}

// --- Corporate Functions ---

func CreateCorporate(c *Corporate) error {
	query := `
		INSERT INTO corporates (name, type, contract_start, contract_end, sla_tier, billing_mode, contact_name, contact_email, corporate_id_str, contract_type, billing_type, cost_center, contact_phone, approval_mode, escalation_matrix, contract_doc_url, allowed_domains, allowed_service_categories, license_features)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
		RETURNING id, created_at
	`
	return db.DB.QueryRow(query, c.Name, c.Type, c.ContractStart, c.ContractEnd, c.SLATier, c.BillingMode, c.ContactName, c.ContactEmail, c.CorporateIDStr, c.ContractType, c.BillingType, c.CostCenter, c.ContactPhone, c.ApprovalMode, c.Escalation, c.ContractDocURL, c.AllowedDomains, c.AllowedService, c.LicenseFeatures).Scan(&c.ID, &c.CreatedAt)
}

func GetAllCorporates() ([]Corporate, error) {
	query := `SELECT id, name, type, contract_start, contract_end, sla_tier, billing_mode, contact_name, contact_email, corporate_id_str, contract_type, billing_type, cost_center, contact_phone, approval_mode, escalation_matrix, contract_doc_url, allowed_domains, allowed_service_categories, license_features, created_at FROM corporates ORDER BY name`
	rows, err := db.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var corps []Corporate
	for rows.Next() {
		var c Corporate
		// Scan nullable fields with COALESCE in SQL or sql.NullString in Go.
		// For simplicity, defining defaults in DB (empty string) avoids null issues.
		if err := rows.Scan(&c.ID, &c.Name, &c.Type, &c.ContractStart, &c.ContractEnd, &c.SLATier, &c.BillingMode, &c.ContactName, &c.ContactEmail, &c.CorporateIDStr, &c.ContractType, &c.BillingType, &c.CostCenter, &c.ContactPhone, &c.ApprovalMode, &c.Escalation, &c.ContractDocURL, &c.AllowedDomains, &c.AllowedService, &c.LicenseFeatures, &c.CreatedAt); err != nil {
			return nil, err
		}
		corps = append(corps, c)
	}
	return corps, nil
}

func GetCorporateByID(id int) (*Corporate, error) {
	query := `SELECT id, name, type, contract_start, contract_end, sla_tier, billing_mode, contact_name, contact_email, corporate_id_str, contract_type, billing_type, cost_center, contact_phone, approval_mode, escalation_matrix, contract_doc_url, allowed_domains, allowed_service_categories, license_features, created_at FROM corporates WHERE id = $1`
	var c Corporate
	err := db.DB.QueryRow(query, id).Scan(&c.ID, &c.Name, &c.Type, &c.ContractStart, &c.ContractEnd, &c.SLATier, &c.BillingMode, &c.ContactName, &c.ContactEmail, &c.CorporateIDStr, &c.ContractType, &c.BillingType, &c.CostCenter, &c.ContactPhone, &c.ApprovalMode, &c.Escalation, &c.ContractDocURL, &c.AllowedDomains, &c.AllowedService, &c.LicenseFeatures, &c.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func UpdateCorporate(c *Corporate) error {
	query := `
		UPDATE corporates 
		SET name=$1, type=$2, contract_start=$3, contract_end=$4, sla_tier=$5, billing_mode=$6, 
		    contact_name=$7, contact_email=$8, corporate_id_str=$9, contract_type=$10, billing_type=$11, 
		    cost_center=$12, contact_phone=$13, approval_mode=$14, escalation_matrix=$15, contract_doc_url=$16,
				allowed_domains=$17, allowed_service_categories=$18
		WHERE id=$19
	`
	_, err := db.DB.Exec(query, c.Name, c.Type, c.ContractStart, c.ContractEnd, c.SLATier, c.BillingMode,
		c.ContactName, c.ContactEmail, c.CorporateIDStr, c.ContractType, c.BillingType,
		c.CostCenter, c.ContactPhone, c.ApprovalMode, c.Escalation, c.ContractDocURL, c.AllowedDomains, c.AllowedService, c.ID)
	return err
}

func DeleteCorporate(id int) error {
	// Note: This will likely fail if there are dependent records (FK constraints).
	// We might need a soft delete later, but user agreed to Hard Delete for now.
	query := `DELETE FROM corporates WHERE id = $1`
	_, err := db.DB.Exec(query, id)
	return err
}

// --- Hierarchy Functions ---

func CreateSite(s *Site) error {
	query := `INSERT INTO sites (corporate_id, name, location) VALUES ($1, $2, $3) RETURNING id, created_at`
	return db.DB.QueryRow(query, s.CorporateID, s.Name, s.Location).Scan(&s.ID, &s.CreatedAt)
}

func GetSitesByCorporate(corporateID int) ([]Site, error) {
	rows, err := db.DB.Query("SELECT id, corporate_id, name, location, created_at FROM sites WHERE corporate_id = $1 ORDER BY name", corporateID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var sites []Site
	for rows.Next() {
		var s Site
		if err := rows.Scan(&s.ID, &s.CorporateID, &s.Name, &s.Location, &s.CreatedAt); err != nil {
			return nil, err
		}
		sites = append(sites, s)
	}
	return sites, nil
}

func UpdateSite(s *Site) error {
	query := `UPDATE sites SET name = $1, location = $2 WHERE id = $3`
	_, err := db.DB.Exec(query, s.Name, s.Location, s.ID)
	return err
}

func DeleteSite(id int) error {
	query := `DELETE FROM sites WHERE id = $1`
	_, err := db.DB.Exec(query, id)
	return err
}

func CreateBuilding(b *Building) error {
	query := `INSERT INTO buildings (site_id, name) VALUES ($1, $2) RETURNING id, created_at`
	return db.DB.QueryRow(query, b.SiteID, b.Name).Scan(&b.ID, &b.CreatedAt)
}

func GetBuildingsBySite(siteID int) ([]Building, error) {
	rows, err := db.DB.Query("SELECT id, site_id, name, created_at FROM buildings WHERE site_id = $1 ORDER BY name", siteID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var buildings []Building
	for rows.Next() {
		var b Building
		if err := rows.Scan(&b.ID, &b.SiteID, &b.Name, &b.CreatedAt); err != nil {
			return nil, err
		}
		buildings = append(buildings, b)
	}
	return buildings, nil
}

func UpdateBuilding(b *Building) error {
	query := `UPDATE buildings SET name = $1 WHERE id = $2`
	_, err := db.DB.Exec(query, b.Name, b.ID)
	return err
}

func DeleteBuilding(id int) error {
	query := `DELETE FROM buildings WHERE id = $1`
	_, err := db.DB.Exec(query, id)
	return err
}

func CreateFloor(f *Floor) error {
	query := `INSERT INTO floors (building_id, name) VALUES ($1, $2) RETURNING id, created_at`
	return db.DB.QueryRow(query, f.BuildingID, f.Name).Scan(&f.ID, &f.CreatedAt)
}

func GetFloorsByBuilding(buildingID int) ([]Floor, error) {
	rows, err := db.DB.Query("SELECT id, building_id, name, created_at FROM floors WHERE building_id = $1 ORDER BY name", buildingID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var floors []Floor
	for rows.Next() {
		var f Floor
		if err := rows.Scan(&f.ID, &f.BuildingID, &f.Name, &f.CreatedAt); err != nil {
			return nil, err
		}
		floors = append(floors, f)
	}
	return floors, nil
}

func UpdateFloor(f *Floor) error {
	query := `UPDATE floors SET name = $1 WHERE id = $2`
	_, err := db.DB.Exec(query, f.Name, f.ID)
	return err
}

func DeleteFloor(id int) error {
	query := `DELETE FROM floors WHERE id = $1`
	_, err := db.DB.Exec(query, id)
	return err
}

func CreateUnit(u *Unit) error {
	query := `INSERT INTO units (floor_id, name, type, status) VALUES ($1, $2, $3, $4) RETURNING id, created_at`
	return db.DB.QueryRow(query, u.FloorID, u.Name, u.Type, u.Status).Scan(&u.ID, &u.CreatedAt)
}

func GetUnitsByFloor(floorID int) ([]Unit, error) {
	rows, err := db.DB.Query("SELECT id, floor_id, name, type, status, created_at FROM units WHERE floor_id = $1 ORDER BY name", floorID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var units []Unit
	for rows.Next() {
		var u Unit
		if err := rows.Scan(&u.ID, &u.FloorID, &u.Name, &u.Type, &u.Status, &u.CreatedAt); err != nil {
			return nil, err
		}
		units = append(units, u)
	}
	return units, nil
}

func UpdateUnit(u *Unit) error {
	query := `UPDATE units SET name = $1, type = $2, status = $3 WHERE id = $4`
	_, err := db.DB.Exec(query, u.Name, u.Type, u.Status, u.ID)
	return err
}

func DeleteUnit(id int) error {
	query := `DELETE FROM units WHERE id = $1`
	_, err := db.DB.Exec(query, id)
	return err
}

// --- Authorized Requestor Functions ---

func CreateAuthorizedRequestor(ar *AuthorizedRequestor) error {
	query := `
		INSERT INTO authorized_requestors (corporate_id, unit_id, name, email, mobile, role)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, created_at
	`
	return db.DB.QueryRow(query, ar.CorporateID, ar.UnitID, ar.Name, ar.Email, ar.Mobile, ar.Role).Scan(&ar.ID, &ar.CreatedAt)
}

func GetAuthorizedRequestor(mobile, email string) (*AuthorizedRequestor, error) {
	query := `SELECT id, corporate_id, unit_id, name, email, mobile, role, created_at FROM authorized_requestors WHERE email = $1 OR mobile = $2`
	var ar AuthorizedRequestor
	err := db.DB.QueryRow(query, email, mobile).Scan(&ar.ID, &ar.CorporateID, &ar.UnitID, &ar.Name, &ar.Email, &ar.Mobile, &ar.Role, &ar.CreatedAt)
	if err != nil {
		return nil, err
	}

	return &ar, nil
}

// --- Helper for Address Resolution ---

type ResolvedAddress struct {
	SiteName     string `json:"site_name"`
	BuildingName string `json:"building_name"`
	FloorName    string `json:"floor_name"`
	UnitName     string `json:"unit_name"`
	Location     string `json:"location"` // City/Area from Site
}

func GetAddressByUnitID(unitID int) (*ResolvedAddress, error) {
	query := `
		SELECT s.name, b.name, f.name, u.name, s.location
		FROM units u
		JOIN floors f ON u.floor_id = f.id
		JOIN buildings b ON f.building_id = b.id
		JOIN sites s ON b.site_id = s.id
		WHERE u.id = $1
	`
	var addr ResolvedAddress
	err := db.DB.QueryRow(query, unitID).Scan(&addr.SiteName, &addr.BuildingName, &addr.FloorName, &addr.UnitName, &addr.Location)
	if err != nil {
		return nil, err
	}
	return &addr, nil
}
