package models

import (
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/trip-xl/fm-connect/backend/db"
	"golang.org/x/crypto/bcrypt"
)

type User struct {
	ID          int       `json:"id"`
	Name        string    `json:"name"`
	Email       string    `json:"email"`
	Mobile      string    `json:"mobile"` // Added
	Password    string    `json:"-"`      // Don't return password in JSON
	Role        string    `json:"role"`
	CorporateID *int      `json:"corporate_id"` // Nullable
	UnitID      *int      `json:"unit_id"`      // Nullable
	Status      string    `json:"status"`       // Pending/Approved
	CreatedAt   time.Time `json:"created_at"`
}

func CreateUser(name, email, mobile, password, role, status string, corpID, unitID *int) (*User, error) {
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	query := `
		INSERT INTO users (name, email, mobile, password, role, corporate_id, unit_id, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id, created_at
	`
	user := &User{
		Name:        name,
		Email:       email,
		Mobile:      mobile,
		Role:        role,
		Status:      status,
		CorporateID: corpID,
		UnitID:      unitID,
	}

	err = db.DB.QueryRow(query, name, email, mobile, string(hashedPassword), role, corpID, unitID, status).Scan(&user.ID, &user.CreatedAt)
	if err != nil {
		return nil, err
	}

	return user, nil
}

func GetUserByEmail(email string) (*User, error) {
	query := `SELECT id, name, email, mobile, password, role, corporate_id, unit_id, status, created_at FROM users WHERE email = $1`

	user := &User{}
	err := db.DB.QueryRow(query, email).Scan(
		&user.ID, &user.Name, &user.Email, &user.Mobile, &user.Password, &user.Role, &user.CorporateID, &user.UnitID, &user.Status, &user.CreatedAt,
	)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) || err.Error() == "sql: no rows in result set" {
			return nil, errors.New("user not found")
		}
		return nil, err
	}

	return user, nil
}

func CheckPassword(hashedPassword, password string) error {
	return bcrypt.CompareHashAndPassword([]byte(hashedPassword), []byte(password))
}

func GetUserByID(id int) (*User, error) {
	query := `SELECT id, name, email, mobile, password, role, corporate_id, unit_id, status, created_at FROM users WHERE id = $1`
	user := &User{}
	err := db.DB.QueryRow(query, id).Scan(
		&user.ID, &user.Name, &user.Email, &user.Mobile, &user.Password, &user.Role, &user.CorporateID, &user.UnitID, &user.Status, &user.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return user, nil
}
