-- SIMLAUN Database Schema
-- Database: simlaun_db

CREATE DATABASE IF NOT EXISTS simlaun_db;
USE simlaun_db;

-- 1. Roles
CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE, -- Owner, Admin Putra, Admin Putri, Petugas Pencuci
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL
);

-- 2. Users
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    role_id INT NOT NULL,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    gender ENUM('L', 'P') NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 3. Asrama
CREATE TABLE asrama (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    gender ENUM('L', 'P') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL
);

-- 4. Kamar
CREATE TABLE kamar (
    id INT AUTO_INCREMENT PRIMARY KEY,
    asrama_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (asrama_id) REFERENCES asrama(id)
);

-- 5. Santri
CREATE TABLE santri (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nis VARCHAR(50) UNIQUE,
    laundry_card_number VARCHAR(100) UNIQUE,
    qr_code VARCHAR(255) UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    gender ENUM('L', 'P') NOT NULL,
    asrama_id INT,
    kamar_id INT,
    kelas VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    photo_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (asrama_id) REFERENCES asrama(id),
    FOREIGN KEY (kamar_id) REFERENCES kamar(id)
);

-- 6. Master Jenis Pakaian (Clothing Types)
CREATE TABLE clothing_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL
);

-- 7. Master Warna Pakaian (Clothing Colors)
CREATE TABLE clothing_colors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    hex_code VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL
);

-- 8. Master Paket Laundry
CREATE TABLE laundry_packages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type ENUM('BULANAN', 'KILOAN') NOT NULL,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    active_days INT, -- For Bulanan (e.g., 30)
    min_weight DECIMAL(5,2), -- For Kiloan
    estimated_hours INT, -- For Kiloan
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL
);

-- 9. Active Subscriptions for Bulanan
CREATE TABLE santri_subscriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    santri_id INT NOT NULL,
    laundry_package_id INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status ENUM('ACTIVE', 'EXPIRED', 'UNPAID') DEFAULT 'UNPAID',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (santri_id) REFERENCES santri(id),
    FOREIGN KEY (laundry_package_id) REFERENCES laundry_packages(id)
);

-- 10. Laundry Transactions
CREATE TABLE laundry_transactions (
    id CHAR(36) PRIMARY KEY, -- UUID
    transaction_number VARCHAR(50) NOT NULL UNIQUE, -- LDR-YYYYMMDD-XXXXXX
    santri_id INT NOT NULL,
    laundry_package_id INT NOT NULL,
    admin_id INT NOT NULL, -- User who received it
    transaction_type ENUM('BULANAN', 'KILOAN') NOT NULL,
    total_weight DECIMAL(8,2), -- for Kiloan
    price_per_kg DECIMAL(10,2), -- for Kiloan
    discount DECIMAL(10,2) DEFAULT 0,
    additional_fee DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(12,2) DEFAULT 0,
    payment_status ENUM('PAID', 'UNPAID') DEFAULT 'UNPAID',
    current_status ENUM('DRAFT', 'DITERIMA_ADMIN', 'MENUNGGU_DICUCI', 'SEDANG_DICUCI', 'SUDAH_DICUCI', 'QUALITY_CHECK', 'SIAP_DIAMBIL', 'SUDAH_DIAMBIL', 'SELESAI') DEFAULT 'DRAFT',
    admin_notes TEXT,
    photos_url JSON, -- Array of image URLs
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (santri_id) REFERENCES santri(id),
    FOREIGN KEY (laundry_package_id) REFERENCES laundry_packages(id),
    FOREIGN KEY (admin_id) REFERENCES users(id)
);

-- 11. Laundry Transaction Items
CREATE TABLE laundry_transaction_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id CHAR(36) NOT NULL,
    clothing_type_id INT NOT NULL,
    clothing_color_id INT,
    quantity INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES laundry_transactions(id) ON DELETE CASCADE,
    FOREIGN KEY (clothing_type_id) REFERENCES clothing_types(id),
    FOREIGN KEY (clothing_color_id) REFERENCES clothing_colors(id)
);

-- 12. Laundry Payments
CREATE TABLE laundry_payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id CHAR(36), -- Optional, if for specific transaction
    subscription_id INT, -- Optional, if for monthly subscription
    amount DECIMAL(12,2) NOT NULL,
    payment_method ENUM('CASH', 'TRANSFER', 'QRIS') NOT NULL,
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    cashier_id INT NOT NULL,
    reference_number VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES laundry_transactions(id),
    FOREIGN KEY (subscription_id) REFERENCES santri_subscriptions(id),
    FOREIGN KEY (cashier_id) REFERENCES users(id)
);

-- 13. Laundry Status Logs (Workflow Audit)
CREATE TABLE laundry_status_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id CHAR(36) NOT NULL,
    status ENUM('DRAFT', 'DITERIMA_ADMIN', 'MENUNGGU_DICUCI', 'SEDANG_DICUCI', 'SUDAH_DICUCI', 'QUALITY_CHECK', 'SIAP_DIAMBIL', 'SUDAH_DIAMBIL', 'SELESAI') NOT NULL,
    changed_by INT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES laundry_transactions(id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by) REFERENCES users(id)
);

-- 14. Audit Logs (General Activity)
CREATE TABLE audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(255) NOT NULL,
    entity VARCHAR(100), -- E.g., 'SANTRI', 'TRANSACTION'
    entity_id VARCHAR(100),
    details JSON,
    ip_address VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 15. Settings
CREATE TABLE settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value TEXT,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert Default Roles
INSERT INTO roles (name, description) VALUES 
('Owner', 'Hak akses penuh ke seluruh fitur dan pengaturan'),
('Admin Putra', 'Hanya mengelola transaksi santri putra'),
('Admin Putri', 'Hanya mengelola transaksi santri putri'),
('Petugas Pencuci', 'Hanya mengubah status cucian');

-- Insert Default Settings
INSERT INTO settings (setting_key, setting_value, description) VALUES
('app_name', 'SIMLAUN (Sistem Informasi Manajemen Laundry Pesantren)', 'Nama Aplikasi'),
('address', 'Jl. Pesantren No.1', 'Alamat Pesantren'),
('whatsapp_number', '081234567890', 'Nomor WhatsApp Admin'),
('thermal_printer_mac', '', 'MAC Address Printer Thermal (Jika ada)'),
('trx_prefix', 'LDR', 'Prefix nomor transaksi');

-- Insert Default Admin User (username: admin, password: admin)
-- Bcrypt hash of 'admin' is '$2a$10$L247jWlh9gK2Rlhxsz7YeuD/7R134x5V7c7c.J9/3H9J.iK5zGqeq'
INSERT INTO users (role_id, username, password_hash, full_name, gender) VALUES
(1, 'admin', '$2a$10$L247jWlh9gK2Rlhxsz7YeuD/7R134x5V7c7c.J9/3H9J.iK5zGqeq', 'Administrator Owner', 'L');

-- Insert sample Asrama
INSERT INTO asrama (name, gender) VALUES 
('Asrama Al-Azhar', 'L'), 
('Asrama Fatimah', 'P');

-- Insert sample Kamar
INSERT INTO kamar (asrama_id, name) VALUES 
(1, 'Kamar 101'), 
(1, 'Kamar 102'), 
(2, 'Kamar A1'), 
(2, 'Kamar A2');

-- Insert sample Pakaian
INSERT INTO clothing_types (code, name) VALUES 
('BK', 'Baju Kaos'), 
('CDH', 'Celana Dasar Hitam'), 
('CDP', 'Celana Dasar Putih'), 
('KM', 'Kemeja'), 
('SJ', 'Sarung'), 
('JKT', 'Jaket'), 
('MKN', 'Mukena'), 
('KRD', 'Kerudung');

-- Insert sample Warna
INSERT INTO clothing_colors (name, hex_code) VALUES 
('Hitam', '#000000'), 
('Putih', '#FFFFFF'), 
('Hijau', '#008000'), 
('Biru', '#0000FF'), 
('Merah', '#FF0000');

-- Insert sample Packages
INSERT INTO laundry_packages (type, name, price, active_days, min_weight, estimated_hours) VALUES 
('BULANAN', 'Paket Bulanan Standar', 150000.00, 30, NULL, NULL),
('KILOAN', 'Paket Kiloan Reguler', 8000.00, NULL, 1.00, 48),
('KILOAN', 'Paket Kiloan Kilat', 12000.00, NULL, 1.00, 24);

-- Insert sample Santri
INSERT INTO santri (nis, laundry_card_number, qr_code, full_name, gender, asrama_id, kamar_id, kelas) VALUES 
('12001', 'CARD-001', 'QR-001', 'Ahmad Fauzi', 'L', 1, 1, '10-A'),
('12002', 'CARD-002', 'QR-002', 'Muhammad Ali', 'L', 1, 2, '11-B'),
('12003', 'CARD-003', 'QR-003', 'Siti Aminah', 'P', 2, 3, '10-C'),
('12004', 'CARD-004', 'QR-004', 'Zahra Putri', 'P', 2, 4, '12-A');

