-- Users Table (Tenants, Technicians, Managers)
DROP TABLE IF EXISTS users CASCADE;
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role VARCHAR(50) NOT NULL, -- 'tenant', 'technician', 'manager'
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Service Requests Table
DROP TABLE IF EXISTS service_requests CASCADE;
CREATE TABLE IF NOT EXISTS service_requests (
    id SERIAL PRIMARY KEY,
    requester_id INTEGER REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'New', -- 'New', 'Assigned', 'Accepted', 'Rejected', 'En Route to Site', 'Reached on Site', 'Job Started', 'Job Completed', 'Closed'
    location VARCHAR(255),
    category VARCHAR(100),
    priority VARCHAR(50), -- 'Critical', 'Emergency', 'High', 'Low'
    service_needed TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Request Status Logs Table
CREATE TABLE IF NOT EXISTS request_status_logs (
    id SERIAL PRIMARY KEY,
    request_id INTEGER REFERENCES service_requests(id),
    status VARCHAR(50) NOT NULL,
    changed_by INTEGER REFERENCES users(id), -- Optional: track who changed it
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- Inventory Table (Extended)
CREATE TABLE IF NOT EXISTS inventory (
    id SERIAL PRIMARY KEY,
    sku VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    quantity INTEGER DEFAULT 0,
    unit_price DECIMAL(10, 2),
    category VARCHAR(100),
    reorder_level INTEGER DEFAULT 5,
    location VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Technician Profiles (Expertise & Availability)
CREATE TABLE IF NOT EXISTS technician_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    specialties TEXT[], -- Array of strings e.g. ['Plumbing', 'Electrical']
    availability_status VARCHAR(50) DEFAULT 'Available' -- 'Available', 'On Job', 'Leave'
);

-- Technician Stock (On Hand)
CREATE TABLE IF NOT EXISTS technician_inventory (
    user_id INTEGER REFERENCES users(id),
    inventory_id INTEGER REFERENCES inventory(id),
    quantity INTEGER DEFAULT 0,
    PRIMARY KEY (user_id, inventory_id)
);

-- Inventory Transactions (Audit Trail)
CREATE TABLE IF NOT EXISTS inventory_transactions (
    id SERIAL PRIMARY KEY,
    inventory_id INTEGER REFERENCES inventory(id),
    user_id INTEGER REFERENCES users(id), -- Tech involved
    transaction_type VARCHAR(50), -- 'ASSIGN_TO_TECH', 'RETURN_TO_STORE', 'USED_IN_JOB'
    quantity INTEGER,
    job_id INTEGER REFERENCES service_requests(id), -- Nullable if not job related
    performed_by INTEGER REFERENCES users(id), -- Who did the action (e.g. Store Keeper)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
