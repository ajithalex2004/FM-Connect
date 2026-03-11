package models

import (
	"fmt"
	"time"

	"github.com/trip-xl/fm-connect/backend/db"
)

type Invoice struct {
	ID            int       `json:"id"`
	RequestID     int       `json:"request_id"`
	InvoiceNumber string    `json:"invoice_number"`
	LaborCost     float64   `json:"labor_cost"`
	MaterialCost  float64   `json:"material_cost"`
	TotalAmount   float64   `json:"total_amount"`
	Status        string    `json:"status"`
	GeneratedAt   time.Time `json:"generated_at"`
}

func GenerateInvoice(requestID int) (*Invoice, error) {
	// 1. Calculate Material Cost (Sum of (Qty * Price))
	// Note: We need a price in Inventory. Assuming 10.0 for now if not present, or schema update needed.
	// Let's assume we store a dummy price or add price column later.
	// For MVP, we count items used * 50.0 (dummy unit price)
	var materialCost float64
	err := db.DB.QueryRow(`
		SELECT COALESCE(SUM(quantity * 50.0), 0) -- Assumed $50 per item
		FROM inventory_transactions 
		WHERE job_id = $1 AND transaction_type = 'USED_IN_JOB'
	`, requestID).Scan(&materialCost)
	if err != nil {
		return nil, err
	}

	// 2. Calculate Labor Cost (Flat fee for now, e.g. $100)
	laborCost := 100.0

	total := materialCost + laborCost
	invNum := fmt.Sprintf("INV-%d-%d", requestID, time.Now().Unix()%1000)

	// 3. Insert Invoice
	var inv Invoice
	query := `
		INSERT INTO invoices (request_id, invoice_number, labor_cost, material_cost, total_amount, status)
		VALUES ($1, $2, $3, $4, $5, 'Draft')
		RETURNING id, generated_at
	`
	err = db.DB.QueryRow(query, requestID, invNum, laborCost, materialCost, total).Scan(&inv.ID, &inv.GeneratedAt)
	if err != nil {
		return nil, err
	}

	inv.RequestID = requestID
	inv.InvoiceNumber = invNum
	inv.LaborCost = laborCost
	inv.MaterialCost = materialCost
	inv.TotalAmount = total
	inv.Status = "Draft"

	return &inv, nil
}

func GetAllInvoices() ([]Invoice, error) {
	rows, err := db.DB.Query("SELECT id, request_id, invoice_number, labor_cost, material_cost, total_amount, status, generated_at FROM invoices ORDER BY generated_at DESC")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var invs []Invoice
	for rows.Next() {
		var i Invoice
		if err := rows.Scan(&i.ID, &i.RequestID, &i.InvoiceNumber, &i.LaborCost, &i.MaterialCost, &i.TotalAmount, &i.Status, &i.GeneratedAt); err != nil {
            fmt.Printf("Error scanning invoice: %v\n", err)
			return nil, err
		}
		invs = append(invs, i)
	}
	return invs, nil
}

func GetInvoiceByID(id int) (*Invoice, error) {
	var i Invoice
	err := db.DB.QueryRow("SELECT id, request_id, invoice_number, labor_cost, material_cost, total_amount, status, generated_at FROM invoices WHERE id = $1", id).
		Scan(&i.ID, &i.RequestID, &i.InvoiceNumber, &i.LaborCost, &i.MaterialCost, &i.TotalAmount, &i.Status, &i.GeneratedAt)
	if err != nil {
		return nil, err
	}
	return &i, nil
}

func UpdateInvoiceStatus(id int, status string) error {
	tx, err := db.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if status == "Paid" {
		_, err = tx.Exec("UPDATE invoices SET status = $1, paid_at = $2 WHERE id = $3", status, time.Now(), id)
	} else {
		_, err = tx.Exec("UPDATE invoices SET status = $1 WHERE id = $2", status, id)
	}
	if err != nil {
		return err
	}

	if status == "Paid" {
		// Update related service request status to 'Closed'
		var requestID int
		err = tx.QueryRow("SELECT request_id FROM invoices WHERE id = $1", id).Scan(&requestID)
		if err != nil {
			return err
		}

		_, err = tx.Exec("UPDATE service_requests SET status = 'Closed', updated_at = $1 WHERE id = $2", time.Now(), requestID)
		if err != nil {
			return err
		}

		// Also log the status change
		_, err = tx.Exec("INSERT INTO request_status_logs (request_id, status, notes) VALUES ($1, 'Closed', 'Closed automatically after invoice payment')", requestID)
		if err != nil {
			return err
		}
	}

	return tx.Commit()
}
