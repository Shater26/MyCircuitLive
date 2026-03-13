<?php
// backend/setup.php
require 'db.php';

echo "Empezando setup de la base de datos...<br>";

$pdo->exec("DROP TABLE IF EXISTS users");
$sqlUsers = "CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150),
    email VARCHAR(150) NOT NULL UNIQUE,
    role ENUM('master', 'admin', 'staff', 'visualizador') DEFAULT 'visualizador',
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)";
$pdo->exec($sqlUsers);
echo "Tabla 'users' recreada con el nuevo sistema de Roles RBAC.<br>";

// Insertar master admin por defecto
$hash = password_hash('admin123', PASSWORD_DEFAULT);
$pdo->exec("INSERT INTO users (name, email, role, password) VALUES ('Admin Principal', 'master@mycircuitlive.ct.ws', 'master', '$hash')");
echo "Usuario master por defecto creado (master@mycircuitlive.ct.ws / admin123).<br>";

// 2. Tabla de POIs
$sqlPois = "CREATE TABLE IF NOT EXISTS pois (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    fullName VARCHAR(255),
    shortName VARCHAR(100),
    cat VARCHAR(50) NOT NULL,
    lat DECIMAL(10, 8) NOT NULL,
    lng DECIMAL(11, 8) NOT NULL,
    emoji VARCHAR(20),
    color VARCHAR(20),
    time INT DEFAULT 0,
    distance INT DEFAULT 0,
    status ENUM('open', 'closed') DEFAULT 'open'
)";
$pdo->exec($sqlPois);
echo "Tabla 'pois' comprobada/creada.<br>";

// 3. Tabla de SOS Alerts
$sqlSos = "CREATE TABLE IF NOT EXISTS sos_alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(50) NOT NULL,
    details TEXT,
    location VARCHAR(100),
    status ENUM('pending', 'resolved') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)";
$pdo->exec($sqlSos);
echo "Tabla 'sos_alerts' comprobada/creada.<br>";

// 4. Tabla de Prefabs
$sqlPrefabs = "CREATE TABLE IF NOT EXISTS prefabs (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    data LONGTEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)";
$pdo->exec($sqlPrefabs);
echo "Tabla 'prefabs' comprobada/creada.<br>";

// 5. Tabla de Paths (Viales)
$sqlPaths = "CREATE TABLE IF NOT EXISTS paths (
    id VARCHAR(50) PRIMARY KEY,
    geojson LONGTEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)";
$pdo->exec($sqlPaths);
echo "Tabla 'paths' comprobada/creada.<br>";

echo "<h3>Setup Completado con éxito!</h3>";
?>
