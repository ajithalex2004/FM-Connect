package models

import (
	"fmt"
	"strings"

	"github.com/trip-xl/fm-connect/backend/db"
	"golang.org/x/crypto/bcrypt"
)

type TechnicianProfile struct {
	ID                 int      `json:"id"`
	Name               string   `json:"name"`
	Email              string   `json:"email"`
	Mobile             string   `json:"mobile"`
	SkillSet           []string `json:"skill_set"`
	AvailabilityStatus string   `json:"availability_status"`
}

func GetAllTechnicians() ([]TechnicianProfile, error) {
	// Join users with technician_profiles
	// Note: technician_profiles might not have entry for all techs if lazy loaded, so LEFT JOIN or ensure creation
	query := `
		SELECT u.id, u.name, u.email, COALESCE(u.mobile, ''), COALESCE(tp.skill_set, '{}'::text[]), COALESCE(tp.availability_status, 'Available')
		FROM users u
		LEFT JOIN technician_profiles tp ON u.id = tp.user_id
		WHERE u.role = 'technician'
		ORDER BY u.name ASC
	`
	rows, err := db.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var techs []TechnicianProfile
	count := 0
	for rows.Next() {
		var t TechnicianProfile

		// Actually, creating a helper to parse PG array string is safest for stdlib.
		var specs interface{}

		if err := rows.Scan(&t.ID, &t.Name, &t.Email, &t.Mobile, &specs, &t.AvailabilityStatus); err != nil {
			fmt.Printf("Error scanning technician row: %v\n", err)
			return nil, err
		}

		t.SkillSet = parsePGArray(specs)
		techs = append(techs, t)
		count++
	}
	fmt.Printf("GetAllTechnicians found %d technicians\n", count)
	return techs, nil
}

func parsePGArray(val interface{}) []string {
	// Handle nil
	if val == nil {
		return []string{}
	}

	// Handle []uint8 or string
	var s string
	switch v := val.(type) {
	case string:
		s = v
	case []uint8:
		s = string(v)
	default:
		return []string{}
	}

	// "{Plumbing,Electrical}" -> ["Plumbing", "Electrical"]
	s = strings.Trim(s, "{}")
	if s == "" {
		return []string{}
	}
	parts := strings.Split(s, ",")
	for i := range parts {
		parts[i] = strings.TrimSpace(parts[i]) // Simple trim
	}
	return parts
}

func UpdateTechnicianProfile(userID int, skillSet []string, status string) error {
	// Upsert
	// Need to format skill_set as PG array string: "{a,b}"
	skillSetStr := "{" + strings.Join(skillSet, ",") + "}"

	query := `
		INSERT INTO technician_profiles (user_id, skill_set, availability_status)
		VALUES ($1, $2, $3)
		ON CONFLICT (user_id) DO UPDATE
		SET skill_set = $2, availability_status = $3
	`
	_, err := db.DB.Exec(query, userID, skillSetStr, status)
	return err
}

func CreateTechnician(name, email, mobile, password string, skillSet []string) (*TechnicianProfile, error) {
	// 1. Hash Password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	// 2. Begin Transaction
	tx, err := db.DB.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	// 3. Insert User
	var userID int
	err = tx.QueryRow(`
		INSERT INTO users (name, email, password, role, mobile)
		VALUES ($1, $2, $3, 'technician', $4)
		RETURNING id
	`, name, email, string(hashedPassword), mobile).Scan(&userID)
	if err != nil {
		return nil, err
	}

	// 4. Insert Profile
	skillSetStr := "{" + strings.Join(skillSet, ",") + "}"
	_, err = tx.Exec(`
		INSERT INTO technician_profiles (user_id, skill_set, availability_status)
		VALUES ($1, $2, 'Available')
	`, userID, skillSetStr)
	if err != nil {
		return nil, err
	}

	// 5. Commit
	if err := tx.Commit(); err != nil {
		return nil, err
	}

	return &TechnicianProfile{
		ID:                 userID,
		Name:               name,
		Email:              email,
		Mobile:             mobile,
		SkillSet:           skillSet,
		AvailabilityStatus: "Available",
	}, nil
}
