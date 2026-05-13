-- Kitchen Pro MySQL Schema (Multi-Tenant)
-- All tables include company_id for data isolation
-- Run this in phpMyAdmin in cPanel after creating the database

SET NAMES utf8mb4;

SET CHARACTER SET utf8mb4;

-- ============================================================
-- COMPANIES (Tenants)
-- ============================================================
CREATE TABLE IF NOT EXISTS companies (
    company_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    company_name VARCHAR(150) NOT NULL UNIQUE,
    email VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(80),
    state VARCHAR(80),
    pincode VARCHAR(10),
    gst_number VARCHAR(20),
    logo_url VARCHAR(255),
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_active (is_active)
);

-- ============================================================
-- USERS (per company)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    user_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    username VARCHAR(80) NOT NULL,
    email VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120),
    role ENUM('admin', 'manager', 'user') DEFAULT 'user',
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE CASCADE,
    UNIQUE KEY unique_email_per_company (company_id, email),
    INDEX idx_company (company_id),
    INDEX idx_active (is_active)
);

-- ============================================================
-- CLIENTS (Customers per company)
-- ============================================================
CREATE TABLE IF NOT EXISTS clients (
    client_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    client_name VARCHAR(150) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(80),
    state VARCHAR(80),
    pincode VARCHAR(10),
    gst_number VARCHAR(20),
    client_type ENUM(
        'residential',
        'commercial',
        'builder'
    ) DEFAULT 'residential',
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE CASCADE,
    INDEX idx_company (company_id),
    INDEX idx_active (is_active)
);

-- ============================================================
-- CATALOGS (Shared reference data - versions per company optional)
-- ============================================================
CREATE TABLE IF NOT EXISTS shape_catalog (
    shape_id VARCHAR(30) PRIMARY KEY,
    company_id INT UNSIGNED,
    label VARCHAR(60) NOT NULL,
    description TEXT,
    is_custom TINYINT(1) DEFAULT 0,
    sort_order SMALLINT,
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE SET NULL,
    INDEX idx_company (company_id)
);

CREATE TABLE IF NOT EXISTS carcass_catalog (
    carcass_id VARCHAR(30) PRIMARY KEY,
    company_id INT UNSIGNED,
    name VARCHAR(80) NOT NULL,
    rate_diff DECIMAL(10, 2) DEFAULT 0,
    description VARCHAR(200),
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE SET NULL,
    INDEX idx_company (company_id)
);

CREATE TABLE IF NOT EXISTS finish_catalog (
    finish_id VARCHAR(30) PRIMARY KEY,
    company_id INT UNSIGNED,
    name VARCHAR(80) NOT NULL,
    rate_per_sqft DECIMAL(10, 2) DEFAULT 0,
    description VARCHAR(200),
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE SET NULL,
    INDEX idx_company (company_id)
);

CREATE TABLE IF NOT EXISTS countertop_catalog (
    counter_id VARCHAR(30) PRIMARY KEY,
    company_id INT UNSIGNED,
    name VARCHAR(80) NOT NULL,
    rate_per_sqm DECIMAL(10, 2) DEFAULT 0,
    description VARCHAR(200),
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE SET NULL,
    INDEX idx_company (company_id)
);

CREATE TABLE IF NOT EXISTS hardware_catalog (
    hardware_id VARCHAR(30) PRIMARY KEY,
    company_id INT UNSIGNED,
    name VARCHAR(80) NOT NULL,
    multiplier DECIMAL(4, 2) DEFAULT 1.0,
    description VARCHAR(200),
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE SET NULL,
    INDEX idx_company (company_id)
);

CREATE TABLE IF NOT EXISTS appliance_catalog (
    appliance_id VARCHAR(30) PRIMARY KEY,
    company_id INT UNSIGNED,
    name VARCHAR(100) NOT NULL,
    rate_per_unit DECIMAL(12, 2) DEFAULT 0,
    unit_type VARCHAR(30),
    description VARCHAR(200),
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE SET NULL,
    INDEX idx_company (company_id)
);

-- ============================================================
-- DOCUMENTS / PROJECTS (per company)
-- ============================================================
CREATE TABLE IF NOT EXISTS documents (
    document_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    client_id INT UNSIGNED NOT NULL,
    doc_number VARCHAR(50) NOT NULL,
    doc_type ENUM(
        'quotation',
        'invoice',
        'estimate'
    ) DEFAULT 'quotation',
    title VARCHAR(150),
    description TEXT,
    status ENUM(
        'draft',
        'sent',
        'accepted',
        'rejected',
        'completed'
    ) DEFAULT 'draft',
    total_amount DECIMAL(14, 2) DEFAULT 0,
    gst_amount DECIMAL(14, 2) DEFAULT 0,
    grand_total DECIMAL(14, 2) DEFAULT 0,
    currency VARCHAR(10) DEFAULT 'INR',
    notes TEXT,
    created_by INT UNSIGNED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES clients (client_id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users (user_id) ON DELETE SET NULL,
    UNIQUE KEY unique_doc_per_company (company_id, doc_number),
    INDEX idx_company (company_id),
    INDEX idx_client (client_id),
    INDEX idx_status (status)
);

-- ============================================================
-- KITCHEN ZONES / LINES (per document)
-- ============================================================
CREATE TABLE IF NOT EXISTS kitchen_zones (
    zone_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    document_id INT UNSIGNED NOT NULL,
    company_id INT UNSIGNED NOT NULL,
    zone_name VARCHAR(100),
    location VARCHAR(100),
    shape_type VARCHAR(30),
    sort_order SMALLINT DEFAULT 1,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents (document_id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE CASCADE,
    INDEX idx_document (document_id),
    INDEX idx_company (company_id)
);

-- ============================================================
-- SEGMENTS / RUNS (per zone)
-- ============================================================
CREATE TABLE IF NOT EXISTS segments (
    segment_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    zone_id INT UNSIGNED NOT NULL,
    document_id INT UNSIGNED NOT NULL,
    company_id INT UNSIGNED NOT NULL,
    segment_label VARCHAR(50),
    segment_type ENUM(
        'base-wall',
        'base-only',
        'wall-only',
        'tall-unit',
        'island'
    ) DEFAULT 'base-wall',
    length_mm INT DEFAULT 3000,
    direction_deg SMALLINT DEFAULT 0,
    carcass_id VARCHAR(30),
    finish_id VARCHAR(30),
    counter_id VARCHAR(30),
    hardware_id VARCHAR(30),
    module_width INT DEFAULT 600,
    custom_base_rate DECIMAL(14, 2),
    custom_wall_rate DECIMAL(14, 2),
    custom_tall_rate DECIMAL(14, 2),
    custom_counter_rate DECIMAL(14, 2),
    base_amount DECIMAL(14, 2) DEFAULT 0,
    wall_amount DECIMAL(14, 2) DEFAULT 0,
    tall_amount DECIMAL(14, 2) DEFAULT 0,
    counter_amount DECIMAL(14, 2) DEFAULT 0,
    subtotal DECIMAL(14, 2) DEFAULT 0,
    sort_order SMALLINT DEFAULT 1,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (zone_id) REFERENCES kitchen_zones (zone_id) ON DELETE CASCADE,
    FOREIGN KEY (document_id) REFERENCES documents (document_id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE CASCADE,
    INDEX idx_zone (zone_id),
    INDEX idx_document (document_id),
    INDEX idx_company (company_id)
);

-- ============================================================
-- APPLIANCES / EXTRAS (per document)
-- ============================================================
CREATE TABLE IF NOT EXISTS doc_appliances (
    appliance_entry_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    document_id INT UNSIGNED NOT NULL,
    company_id INT UNSIGNED NOT NULL,
    appliance_id VARCHAR(30) NOT NULL,
    description VARCHAR(200),
    quantity DECIMAL(10, 2) DEFAULT 1,
    rate DECIMAL(12, 2),
    total_amount DECIMAL(14, 2) DEFAULT 0,
    sort_order SMALLINT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents (document_id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE CASCADE,
    INDEX idx_document (document_id),
    INDEX idx_company (company_id)
);

-- ============================================================
-- QUOTATION SNAPSHOTS / HISTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS document_snapshots (
    snapshot_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    document_id INT UNSIGNED NOT NULL,
    company_id INT UNSIGNED NOT NULL,
    snapshot_data LONGTEXT,
    snapshot_reason VARCHAR(100),
    created_by INT UNSIGNED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents (document_id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users (user_id) ON DELETE SET NULL,
    INDEX idx_document (document_id),
    INDEX idx_company (company_id)
);

-- ============================================================
-- AUDIT LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    log_id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    user_id INT UNSIGNED,
    action VARCHAR(100),
    entity_type VARCHAR(50),
    entity_id INT UNSIGNED,
    old_values LONGTEXT,
    new_values LONGTEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE SET NULL,
    INDEX idx_company (company_id),
    INDEX idx_created_at (created_at)
);

-- ============================================================
-- SEED DATA (Default Catalogs)
-- ============================================================
INSERT IGNORE INTO
    shape_catalog (
        shape_id,
        label,
        description,
        is_custom,
        sort_order
    )
VALUES (
        'straight',
        'Straight',
        'Single wall kitchen',
        0,
        1
    ),
    (
        'l_shape',
        'L-Shape',
        'Two-wall corner kitchen',
        0,
        2
    ),
    (
        'u_shape',
        'U-Shape',
        'Three-wall full surround',
        0,
        3
    ),
    (
        'c_shape',
        'C-Shape',
        'Three sides, open entry',
        0,
        4
    ),
    (
        'parallel',
        'Parallel',
        'Galley / two parallel walls',
        0,
        5
    ),
    (
        'island',
        'Island',
        'Wall run + center island',
        0,
        6
    ),
    (
        'peninsula',
        'Peninsula',
        'L-shape with peninsula',
        0,
        7
    ),
    (
        'custom',
        'Custom',
        'Design your own layout',
        0,
        8
    );

INSERT IGNORE INTO
    carcass_catalog (
        carcass_id,
        name,
        rate_diff,
        description
    )
VALUES (
        'bwp',
        'BWP Plywood 18mm',
        0,
        'Boiling Water Proof Plywood'
    ),
    (
        'mdf',
        'MDF 18mm',
        -800,
        'Medium Density Fiberboard'
    ),
    (
        'hdhmr',
        'HDHMR 18mm',
        200,
        'High Density Moisture Resistant'
    ),
    (
        'solid',
        'Solid Wood',
        2500,
        'Solid Wood Construction'
    );

INSERT IGNORE INTO
    finish_catalog (
        finish_id,
        name,
        rate_per_sqft,
        description
    )
VALUES (
        'membrane',
        'Membrane/Foil',
        85,
        'Membrane or Foil finish'
    ),
    (
        'laminate',
        'Laminate (Greenlam)',
        110,
        'Laminate finish'
    ),
    (
        'acrylic',
        'Acrylic High Gloss',
        145,
        'High gloss acrylic'
    ),
    (
        'pu-matte',
        'PU Matte',
        165,
        'Polyurethane matte finish'
    ),
    (
        'pu-gloss',
        'PU Gloss',
        180,
        'Polyurethane gloss finish'
    ),
    (
        'veneer',
        'Veneer + PU',
        220,
        'Veneer with PU coating'
    ),
    (
        'lacquer',
        'Lacquer',
        195,
        'Lacquer finishing'
    );

INSERT IGNORE INTO
    countertop_catalog (
        counter_id,
        name,
        rate_per_sqm,
        description
    )
VALUES (
        'granite',
        'Granite 20mm',
        180,
        'Natural granite countertop'
    ),
    (
        'quartz',
        'Engineered Quartz',
        320,
        'Engineered quartz surface'
    ),
    (
        'marble',
        'Marble',
        450,
        'Natural marble countertop'
    ),
    (
        'ss304',
        'SS 304',
        280,
        'Stainless steel 304 grade'
    ),
    (
        'corian',
        'Corian',
        380,
        'Corian solid surface'
    ),
    (
        'compact',
        'Compact Laminate',
        160,
        'High pressure compact laminate'
    ),
    (
        'none',
        'No Countertop',
        0,
        'No countertop'
    );

INSERT IGNORE INTO
    hardware_catalog (
        hardware_id,
        name,
        multiplier,
        description
    )
VALUES (
        'std',
        'Standard (Ebco)',
        1.0,
        'Standard Ebco hardware'
    ),
    (
        'premium',
        'Premium (Hettich)',
        1.35,
        'Premium Hettich hardware'
    ),
    (
        'luxury',
        'Luxury (Blum)',
        1.75,
        'Luxury Blum hardware'
    );

INSERT IGNORE INTO
    appliance_catalog (
        appliance_id,
        name,
        rate_per_unit,
        unit_type,
        description
    )
VALUES (
        'chimney',
        'Chimney / Hood',
        12000,
        'no',
        'Kitchen chimney or hood'
    ),
    (
        'hob3',
        '3-Burner Gas Hob',
        7500,
        'no',
        '3-burner gas cooking hob'
    ),
    (
        'hob4',
        '4-Burner Gas Hob',
        9500,
        'no',
        '4-burner gas cooking hob'
    ),
    (
        'sink-s',
        'SS Sink Single Bowl',
        4500,
        'no',
        'Stainless steel single bowl sink'
    ),
    (
        'sink-d',
        'SS Sink Double Bowl',
        6500,
        'no',
        'Stainless steel double bowl sink'
    ),
    (
        'microwave',
        'Microwave Housing',
        2000,
        'no',
        'Microwave oven housing'
    ),
    (
        'oven',
        'Built-in Oven Housing',
        5000,
        'no',
        'Built-in oven housing'
    ),
    (
        'backsp',
        'Tile Backsplash',
        85,
        'sqft',
        'Tile backsplash installation'
    ),
    (
        'led',
        'Under-Cabinet LED',
        250,
        'rft',
        'Under-cabinet LED lighting per rft'
    ),
    (
        'elec',
        'Electrical Point',
        1800,
        'point',
        'Electrical point installation'
    ),
    (
        'plumb',
        'Plumbing Point',
        2500,
        'point',
        'Plumbing point installation'
    ),
    (
        'demo',
        'Demolition',
        8000,
        'job',
        'Demolition work'
    );

COMMIT;