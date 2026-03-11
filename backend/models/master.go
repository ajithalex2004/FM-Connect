package models

import (
	"time"

	"github.com/trip-xl/fm-connect/backend/db"
)

type ServiceType struct {
	ID          int       `json:"id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
}

type RequestCategory struct {
	ID            int       `json:"id"`
	ServiceTypeID *int      `json:"service_type_id"`
	Name          string    `json:"name"`
	Description   string    `json:"description"`
	CreatedAt     time.Time `json:"created_at"`
}

type RequestSubCategory struct {
	ID          int       `json:"id"`
	CategoryID  int       `json:"category_id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
}

// Service Types
func GetAllServiceTypes() ([]ServiceType, error) {
	rows, err := db.DB.Query("SELECT id, name, description, created_at FROM service_types ORDER BY name ASC")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var types []ServiceType
	for rows.Next() {
		var t ServiceType
		if err := rows.Scan(&t.ID, &t.Name, &t.Description, &t.CreatedAt); err != nil {
			return nil, err
		}
		types = append(types, t)
	}
	return types, nil
}

func CreateServiceType(name, description string) (*ServiceType, error) {
	var t ServiceType
	err := db.DB.QueryRow(
		"INSERT INTO service_types (name, description) VALUES ($1, $2) RETURNING id, name, description, created_at",
		name, description,
	).Scan(&t.ID, &t.Name, &t.Description, &t.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func DeleteServiceType(id int) error {
	_, err := db.DB.Exec("DELETE FROM service_types WHERE id = $1", id)
	return err
}

func UpdateServiceType(id int, name, description string) (*ServiceType, error) {
	var t ServiceType
	t.ID = id
	err := db.DB.QueryRow(
		"UPDATE service_types SET name = $1, description = $2 WHERE id = $3 RETURNING name, description, created_at",
		name, description, id,
	).Scan(&t.Name, &t.Description, &t.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

// Categories
func GetAllCategories() ([]RequestCategory, error) {
	rows, err := db.DB.Query("SELECT id, service_type_id, name, description, created_at FROM request_categories ORDER BY name ASC")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var categories []RequestCategory
	for rows.Next() {
		var c RequestCategory
		if err := rows.Scan(&c.ID, &c.ServiceTypeID, &c.Name, &c.Description, &c.CreatedAt); err != nil {
			return nil, err
		}
		categories = append(categories, c)
	}
	return categories, nil
}

func CreateCategory(name, description string, serviceTypeID *int) (*RequestCategory, error) {
	var c RequestCategory
	err := db.DB.QueryRow(
		"INSERT INTO request_categories (service_type_id, name, description) VALUES ($1, $2, $3) RETURNING id, service_type_id, name, description, created_at",
		serviceTypeID, name, description,
	).Scan(&c.ID, &c.ServiceTypeID, &c.Name, &c.Description, &c.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func UpdateCategory(id int, name, description string, serviceTypeID *int) (*RequestCategory, error) {
	var c RequestCategory
	c.ID = id
	err := db.DB.QueryRow(
		"UPDATE request_categories SET name = $1, description = $2, service_type_id = $3 WHERE id = $4 RETURNING service_type_id, name, description, created_at",
		name, description, serviceTypeID, id,
	).Scan(&c.ServiceTypeID, &c.Name, &c.Description, &c.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func DeleteCategory(id int) error {
	_, err := db.DB.Exec("DELETE FROM request_categories WHERE id = $1", id)
	return err
}

// Sub Categories
func GetAllSubCategories() ([]RequestSubCategory, error) {
	rows, err := db.DB.Query("SELECT id, category_id, name, description, created_at FROM request_sub_categories ORDER BY name ASC")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var subCategories []RequestSubCategory
	for rows.Next() {
		var s RequestSubCategory
		if err := rows.Scan(&s.ID, &s.CategoryID, &s.Name, &s.Description, &s.CreatedAt); err != nil {
			return nil, err
		}
		subCategories = append(subCategories, s)
	}
	return subCategories, nil
}

func GetSubCategoriesByCategoryID(categoryID int) ([]RequestSubCategory, error) {
	rows, err := db.DB.Query("SELECT id, category_id, name, description, created_at FROM request_sub_categories WHERE category_id = $1 ORDER BY name ASC", categoryID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var subCategories []RequestSubCategory
	for rows.Next() {
		var s RequestSubCategory
		if err := rows.Scan(&s.ID, &s.CategoryID, &s.Name, &s.Description, &s.CreatedAt); err != nil {
			return nil, err
		}
		subCategories = append(subCategories, s)
	}
	return subCategories, nil
}

func CreateSubCategory(categoryID int, name, description string) (*RequestSubCategory, error) {
	var s RequestSubCategory
	err := db.DB.QueryRow(
		"INSERT INTO request_sub_categories (category_id, name, description) VALUES ($1, $2, $3) RETURNING id, category_id, name, description, created_at",
		categoryID, name, description,
	).Scan(&s.ID, &s.CategoryID, &s.Name, &s.Description, &s.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &s, nil
}

func UpdateSubCategory(id, categoryID int, name, description string) (*RequestSubCategory, error) {
	var s RequestSubCategory
	s.ID = id
	err := db.DB.QueryRow(
		"UPDATE request_sub_categories SET category_id = $1, name = $2, description = $3 WHERE id = $4 RETURNING category_id, name, description, created_at",
		categoryID, name, description, id,
	).Scan(&s.CategoryID, &s.Name, &s.Description, &s.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &s, nil
}

func DeleteSubCategory(id int) error {
	_, err := db.DB.Exec("DELETE FROM request_sub_categories WHERE id = $1", id)
	return err
}
