CREATE DATABASE IF NOT EXISTS facilitybook_db;
USE facilitybook_db;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS facilities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    location VARCHAR(180),
    capacity INT DEFAULT 1,
    active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    facility_id INT NOT NULL,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status ENUM('Booked','Cancelled') DEFAULT 'Booked',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (facility_id) REFERENCES facilities(id),
    INDEX idx_booking_lookup (facility_id, booking_date, status)
);

-- Sample facilities. Run this section only once if you do not already have facilities.
INSERT INTO facilities (name, description, location, capacity)
SELECT 'Seminar Hall', 'Large hall for meetings and events', 'Main Block', 100
WHERE NOT EXISTS (SELECT 1 FROM facilities WHERE name='Seminar Hall');

INSERT INTO facilities (name, description, location, capacity)
SELECT 'Computer Lab', 'Computer laboratory booking', 'IT Block', 40
WHERE NOT EXISTS (SELECT 1 FROM facilities WHERE name='Computer Lab');

INSERT INTO facilities (name, description, location, capacity)
SELECT 'Sports Court', 'Outdoor sports court', 'Sports Area', 20
WHERE NOT EXISTS (SELECT 1 FROM facilities WHERE name='Sports Court');
