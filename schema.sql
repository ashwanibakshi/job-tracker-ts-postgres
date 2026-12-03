-- schema.sql
CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    website VARCHAR(255),
    is_global BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE applications (
    id SERIAL PRIMARY KEY,
    company_id INT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    role_title VARCHAR(120) NOT NULL,
    monthly_pay_usd INT,
    status VARCHAR(20) NOT NULL CHECK (status IN ('applied', 'screening', 'interview', 'offer', 'rejected')),
    applied_at DATE NOT NULL DEFAULT CURRENT_DATE
);