package models

import (
	"errors"
	"time"

	"github.com/trip-xl/fm-connect/backend/db"
)

type InventoryItem struct {
	ID           int       `json:"id"`
	SKU          string    `json:"sku"`
	Name         string    `json:"name"`
	Quantity     int       `json:"quantity"`
	UnitPrice    float64   `json:"unit_price"`
	Category     string    `json:"category"`
	ReorderLevel int       `json:"reorder_level"`
	Location     string    `json:"location"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type TechnicianInventory struct {
	UserID      int       `json:"user_id"`
	InventoryID int       `json:"inventory_id"`
	Quantity    int       `json:"quantity"`
	ItemName    string    `json:"item_name"`
	AcceptedAt  time.Time `json:"accepted_at"`
	AssignedAt  time.Time `json:"assigned_at"`
}

type InventoryAssignment struct {
	ID           int       `json:"id"`
	InventoryID  int       `json:"inventory_id"`
	TechnicianID int       `json:"technician_id"`
	Quantity     int       `json:"quantity"`
	Status       string    `json:"status"`
	JobID        *int      `json:"job_id,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
	ItemName     string    `json:"item_name,omitempty"`
}

func GetAllInventory() ([]InventoryItem, error) {
	query := `
		SELECT id, sku, name, quantity, unit_price, COALESCE(category, ''), COALESCE(reorder_level, 5), COALESCE(location, ''), created_at, updated_at
		FROM inventory
		ORDER BY name ASC
	`
	rows, err := db.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []InventoryItem
	for rows.Next() {
		var i InventoryItem
		if err := rows.Scan(&i.ID, &i.SKU, &i.Name, &i.Quantity, &i.UnitPrice, &i.Category, &i.ReorderLevel, &i.Location, &i.CreatedAt, &i.UpdatedAt); err != nil {
			return nil, err
		}
		items = append(items, i)
	}
	return items, nil
}

func CreateInventoryItem(sku, name, category, location string, qty, reorderLevel int, price float64) error {
	query := `
		INSERT INTO inventory (sku, name, quantity, unit_price, category, reorder_level, location)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
	`
	_, err := db.DB.Exec(query, sku, name, qty, price, category, reorderLevel, location)
	return err
}

func GetTechnicianInventory(techID int) ([]TechnicianInventory, error) {
	query := `
		SELECT 
			ti.user_id, 
			ti.inventory_id, 
			ti.quantity, 
			ti.updated_at, 
			i.name,
			COALESCE((
				SELECT created_at 
				FROM inventory_assignments ia 
				WHERE ia.technician_id = ti.user_id 
				  AND ia.inventory_id = ti.inventory_id 
				  AND ia.status = 'ACCEPTED' 
				ORDER BY ia.updated_at DESC 
				LIMIT 1
			), ti.updated_at) as assigned_at
		FROM technician_inventory ti
		JOIN inventory i ON ti.inventory_id = i.id
		WHERE ti.user_id = $1
	`
	rows, err := db.DB.Query(query, techID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []TechnicianInventory
	for rows.Next() {
		var i TechnicianInventory
		if err := rows.Scan(&i.UserID, &i.InventoryID, &i.Quantity, &i.AcceptedAt, &i.ItemName, &i.AssignedAt); err != nil {
			return nil, err
		}
		items = append(items, i)
	}
	return items, nil
}

// Legacy function - kept for compatibility if needed, but CreateAssignment is preferred for new flow
func AssignInventoryToTech(adminID, techID, itemID, qty int) error {
	return CreateAssignment(adminID, itemID, techID, qty, nil)
}

func UseInventoryInJob(techID, jobID, itemID, qty int) error {
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Decrement Tech Stock
	res, err := tx.Exec("UPDATE technician_inventory SET quantity = quantity - $1 WHERE user_id = $2 AND inventory_id = $3 AND quantity >= $1", qty, techID, itemID)
	if err != nil {
		return err
	}
	rowsAffected, _ := res.RowsAffected()
	if rowsAffected == 0 {
		return errors.New("insufficient stock on hand")
	}

	// 2. Log Usage
	_, err = tx.Exec(`
		INSERT INTO inventory_transactions (inventory_id, user_id, transaction_type, quantity, job_id, performed_by)
		VALUES ($1, $2, 'USED_IN_JOB', $3, $4, $2)
	`, itemID, techID, qty, jobID)
	if err != nil {
		return err
	}

	return tx.Commit()
}

func ReturnInventoryToStore(techID, itemID, qty int) error {
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Decrement Tech Stock
	res, err := tx.Exec("UPDATE technician_inventory SET quantity = quantity - $1 WHERE user_id = $2 AND inventory_id = $3 AND quantity >= $1", qty, techID, itemID)
	if err != nil {
		return err
	}
	if rows, _ := res.RowsAffected(); rows == 0 {
		return errors.New("insufficient stock to return")
	}

	// 2. Increment Store Stock
	_, err = tx.Exec("UPDATE inventory SET quantity = quantity + $1 WHERE id = $2", qty, itemID)
	if err != nil {
		return err
	}

	// 3. Log
	_, err = tx.Exec(`
		INSERT INTO inventory_transactions (inventory_id, user_id, transaction_type, quantity, performed_by)
		VALUES ($1, $2, 'RETURN_TO_STORE', $3, $2)
	`, itemID, techID, qty)
	if err != nil {
		return err
	}

	return tx.Commit()
}

func CreateAssignment(adminID, inventoryID, techID, qty int, jobID *int) error {
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Decrement Stock (Reserve)
	res, err := tx.Exec("UPDATE inventory SET quantity = quantity - $1 WHERE id = $2 AND quantity >= $1", qty, inventoryID)
	if err != nil {
		return err
	}
	rows, _ := res.RowsAffected()
	if rows == 0 {
		return errors.New("insufficient stock")
	}

	// 2. Create Assignment Record
	_, err = tx.Exec(`
        INSERT INTO inventory_assignments (inventory_id, technician_id, quantity, status, job_id)
        VALUES ($1, $2, $3, 'PENDING', $4)
    `, inventoryID, techID, qty, jobID)
	if err != nil {
		return err
	}

	// 3. Log
	_, err = tx.Exec(`
        INSERT INTO inventory_transactions (inventory_id, user_id, transaction_type, quantity, performed_by)
        VALUES ($1, $2, 'ASSIGN_PENDING', $3, $4)
    `, inventoryID, techID, qty, adminID)
	if err != nil {
		return err
	}

	return tx.Commit()
}

func GetPendingAssignments(techID int) ([]InventoryAssignment, error) {
	query := `
		SELECT ia.id, ia.inventory_id, ia.technician_id, ia.quantity, ia.status, ia.job_id, ia.created_at, i.name
		FROM inventory_assignments ia
		JOIN inventory i ON ia.inventory_id = i.id
		WHERE ia.technician_id = $1 AND ia.status = 'PENDING'
		ORDER BY ia.created_at DESC
	`
	rows, err := db.DB.Query(query, techID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []InventoryAssignment
	for rows.Next() {
		var i InventoryAssignment
		if err := rows.Scan(&i.ID, &i.InventoryID, &i.TechnicianID, &i.Quantity, &i.Status, &i.JobID, &i.CreatedAt, &i.ItemName); err != nil {
			return nil, err
		}
		items = append(items, i)
	}
	return items, nil
}

func AcceptAssignment(assignmentID, techID int) error {
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Get Assignment Details
	var inventoryID, qty int
	err = tx.QueryRow("SELECT inventory_id, quantity FROM inventory_assignments WHERE id = $1 AND technician_id = $2 AND status = 'PENDING'", assignmentID, techID).Scan(&inventoryID, &qty)
	if err != nil {
		return errors.New("assignment not found or already processed")
	}

	// 2. Update Assignment Status
	_, err = tx.Exec("UPDATE inventory_assignments SET status = 'ACCEPTED', updated_at = NOW() WHERE id = $1", assignmentID)
	if err != nil {
		return err
	}

	// 3. Add to Technician Inventory (Update updated_at!)
	_, err = tx.Exec(`
		INSERT INTO technician_inventory (user_id, inventory_id, quantity, updated_at)
		VALUES ($1, $2, $3, NOW())
		ON CONFLICT (user_id, inventory_id) DO UPDATE
		SET quantity = technician_inventory.quantity + $3, updated_at = NOW()
	`, techID, inventoryID, qty)
	if err != nil {
		return err
	}

	// 4. Log Transaction
	_, err = tx.Exec(`
		INSERT INTO inventory_transactions (inventory_id, user_id, transaction_type, quantity, performed_by)
		VALUES ($1, $2, 'ACCEPT_ASSIGNMENT', $3, $2)
	`, inventoryID, techID, qty)
	if err != nil {
		return err
	}

	return tx.Commit()
}

func ReturnInventory(techID, inventoryID, qty int) error {
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Check if tech has enough stock
	var currentQty int
	err = tx.QueryRow("SELECT quantity FROM technician_inventory WHERE user_id = $1 AND inventory_id = $2", techID, inventoryID).Scan(&currentQty)
	if err != nil || currentQty < qty {
		return errors.New("insufficient quantity to return")
	}

	// 2. Create Return Request (Pending Approval)
	_, err = tx.Exec(`
		INSERT INTO inventory_returns (technician_id, inventory_id, quantity, status, created_at)
		VALUES ($1, $2, $3, 'PENDING', NOW())
	`, techID, inventoryID, qty)

	if err != nil {
		return err
	}

	return tx.Commit()
}

type InventoryAnalyticsItem struct {
	InventoryID  int    `json:"inventory_id"`
	SKU          string `json:"sku"`
	Name         string `json:"name"`
	Category     string `json:"category"`
	CurrentStock int    `json:"current_stock"`
	PendingQty   int    `json:"pending_qty"`
	AcceptedQty  int    `json:"accepted_qty"`
	UsedQty      int    `json:"used_qty"`
}

func GetInventoryAnalytics() ([]InventoryAnalyticsItem, error) {
	// 1. Get Base Inventory
	query := `SELECT id, sku, name, category, quantity FROM inventory`
	rows, err := db.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	statsMap := make(map[int]*InventoryAnalyticsItem)
	for rows.Next() {
		var i InventoryAnalyticsItem
		if err := rows.Scan(&i.InventoryID, &i.SKU, &i.Name, &i.Category, &i.CurrentStock); err != nil {
			return nil, err
		}
		statsMap[i.InventoryID] = &i
	}

	// 2. Pending (inventory_assignments)
	pRows, err := db.DB.Query(`SELECT inventory_id, SUM(quantity) FROM inventory_assignments WHERE status = 'PENDING' GROUP BY inventory_id`)
	if err == nil {
		defer pRows.Close()
		for pRows.Next() {
			var id, qty int
			if err := pRows.Scan(&id, &qty); err == nil {
				if item, ok := statsMap[id]; ok {
					item.PendingQty = qty
				}
			}
		}
	}

	// 3. Accepted/On-Hand (technician_inventory)
	aRows, err := db.DB.Query(`SELECT inventory_id, SUM(quantity) FROM technician_inventory GROUP BY inventory_id`)
	if err == nil {
		defer aRows.Close()
		for aRows.Next() {
			var id, qty int
			if err := aRows.Scan(&id, &qty); err == nil {
				if item, ok := statsMap[id]; ok {
					item.AcceptedQty = qty
				}
			}
		}
	}

	// 4. Used (transactions)
	uRows, err := db.DB.Query(`SELECT inventory_id, SUM(quantity) FROM inventory_transactions WHERE transaction_type = 'USED_IN_JOB' GROUP BY inventory_id`)
	if err == nil {
		defer uRows.Close()
		for uRows.Next() {
			var id, qty int
			if err := uRows.Scan(&id, &qty); err == nil {
				if item, ok := statsMap[id]; ok {
					item.UsedQty = qty
				}
			}
		}
	}

	var results []InventoryAnalyticsItem
	for _, item := range statsMap {
		results = append(results, *item)
	}
	return results, nil
}

type InventoryReturnRequest struct {
	ID           int       `json:"id"`
	TechnicianID int       `json:"technician_id"`
	InventoryID  int       `json:"inventory_id"`
	Quantity     int       `json:"quantity"`
	Status       string    `json:"status"`
	CreatedAt    time.Time `json:"created_at"`
	TechName     string    `json:"tech_name"`
	ItemName     string    `json:"item_name"`
}

func GetPendingReturns() ([]InventoryReturnRequest, error) {
	query := `
		SELECT ir.id, ir.technician_id, ir.inventory_id, ir.quantity, ir.status, ir.created_at, u.name, i.name
		FROM inventory_returns ir
		JOIN users u ON ir.technician_id = u.id
		JOIN inventory i ON ir.inventory_id = i.id
		WHERE ir.status = 'PENDING'
		ORDER BY ir.created_at DESC
	`
	rows, err := db.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []InventoryReturnRequest
	for rows.Next() {
		var i InventoryReturnRequest
		if err := rows.Scan(&i.ID, &i.TechnicianID, &i.InventoryID, &i.Quantity, &i.Status, &i.CreatedAt, &i.TechName, &i.ItemName); err != nil {
			return nil, err
		}
		items = append(items, i)
	}
	return items, nil
}

func ApproveReturnRequest(returnID, adminID int) error {
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Get Request Details
	var techID, invID, qty int
	err = tx.QueryRow("SELECT technician_id, inventory_id, quantity FROM inventory_returns WHERE id = $1 AND status = 'PENDING'", returnID).Scan(&techID, &invID, &qty)
	if err != nil {
		return errors.New("return request not found or processed")
	}

	// 2. Mark Request as Approved
	_, err = tx.Exec("UPDATE inventory_returns SET status = 'APPROVED', updated_at = NOW() WHERE id = $1", returnID)
	if err != nil {
		return err
	}

	// 3. Decrement Technician Inventory
	_, err = tx.Exec("UPDATE technician_inventory SET quantity = quantity - $1 WHERE user_id = $2 AND inventory_id = $3", qty, techID, invID)
	if err != nil {
		return err
	}

	// 4. Increment Store Inventory
	_, err = tx.Exec("UPDATE inventory SET quantity = quantity + $1 WHERE id = $2", qty, invID)
	if err != nil {
		return err
	}

	// 5. Log Transaction
	_, err = tx.Exec(`
		INSERT INTO inventory_transactions (inventory_id, user_id, transaction_type, quantity, performed_by)
		VALUES ($1, $2, 'RETURN_APPROVED', $3, $4)
	`, invID, techID, qty, adminID)
	if err != nil {
		return err
	}

	return tx.Commit()
}

type JobInventoryItem struct {
	InventoryID int       `json:"inventory_id"`
	Name        string    `json:"name"`
	Quantity    int       `json:"quantity"`
	UsedAt      time.Time `json:"used_at"`
}

func GetInventoryUsedInJob(jobID int) ([]JobInventoryItem, error) {
	query := `
		SELECT it.inventory_id, i.name, it.quantity, it.created_at
		FROM inventory_transactions it
		JOIN inventory i ON it.inventory_id = i.id
		WHERE it.job_id = $1 AND it.transaction_type = 'USED_IN_JOB'
		ORDER BY it.created_at DESC
	`
	rows, err := db.DB.Query(query, jobID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []JobInventoryItem
	for rows.Next() {
		var i JobInventoryItem
		if err := rows.Scan(&i.InventoryID, &i.Name, &i.Quantity, &i.UsedAt); err != nil {
			return nil, err
		}
		items = append(items, i)
	}
	return items, nil
}
