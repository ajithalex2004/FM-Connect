package models

import (
	"github.com/trip-xl/fm-connect/backend/db"
)

type SkillSet struct {
	ID       int    `json:"id"`
	Name     string `json:"name"`
	Category string `json:"category"`
}

func GetAllSkillSets() ([]SkillSet, error) {
	query := `SELECT id, name, COALESCE(category, '') FROM skill_sets ORDER BY category, name`
	rows, err := db.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var skillSets []SkillSet
	for rows.Next() {
		var s SkillSet
		if err := rows.Scan(&s.ID, &s.Name, &s.Category); err != nil {
			return nil, err
		}
		skillSets = append(skillSets, s)
	}
	return skillSets, nil
}

func CreateSkillSet(name, category string) (*SkillSet, error) {
	var id int
	err := db.DB.QueryRow(`
		INSERT INTO skill_sets (name, category) 
		VALUES ($1, $2) 
		RETURNING id
	`, name, category).Scan(&id)

	if err != nil {
		return nil, err
	}

	return &SkillSet{
		ID:       id,
		Name:     name,
		Category: category,
	}, nil
}

func DeleteSkillSet(id int) error {
	_, err := db.DB.Exec(`DELETE FROM skill_sets WHERE id = $1`, id)
	return err
}
