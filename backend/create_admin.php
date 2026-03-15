<?php
// backend/create_admin.php
ini_set('display_errors', 1);
error_reporting(E_ALL);
require 'db.php';

try {
    // 1. Crear tabla si no existe (por si acaso)
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100),
            email VARCHAR(100) UNIQUE,
            password VARCHAR(255),
            role VARCHAR(50) DEFAULT 'admin',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ");

    // 2. Comprobar si el usuario 'su' ya existe
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = 'su'");
    $stmt->execute();
    if ($stmt->fetch()) {
        // Actualizar contraseña si ya existe
        $hash = password_hash('pirineus', PASSWORD_DEFAULT);
        $update = $pdo->prepare("UPDATE users SET password = ?, role = 'admin', name = 'SuperAdmin' WHERE email = 'su'");
        $update->execute([$hash]);
        echo json_encode(['success' => true, 'message' => 'Admin actualizado']);
    } else {
        // Crear nuevo
        $hash = password_hash('pirineus', PASSWORD_DEFAULT);
        $insert = $pdo->prepare("INSERT INTO users (name, email, password, role) VALUES ('SuperAdmin', 'su', ?, 'admin')");
        $insert->execute([$hash]);
        echo json_encode(['success' => true, 'message' => 'Admin creado']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
?>
