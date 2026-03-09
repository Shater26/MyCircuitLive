<?php
// backend/setup.php
require 'db.php';

echo "Empezando setup de la base de datos...<br>";

// 1. Tabla de Usuarios (Administradores)
$sqlUsers = "CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)";
$pdo->exec($sqlUsers);
echo "Tabla 'users' comprobada/creada.<br>";

// Insertar admin por defecto si no existe (pass: admin123)
$stmt = $pdo->prepare("SELECT id FROM users WHERE username = 'admin'");
$stmt->execute();
if ($stmt->rowCount() == 0) {
    $hash = password_hash('admin123', PASSWORD_DEFAULT);
    $pdo->exec("INSERT INTO users (username, password) VALUES ('admin', '$hash')");
    echo "Usuario admin por defecto creado.<br>";
}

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

echo "<h3>Setup Completado con éxito!</h3>";
?>
