<?php
// backend/api/auth.php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require '../db.php';

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->email) && !empty($data->password)) {
    try {
        $stmt = $pdo->prepare("SELECT id, name, email, role FROM users WHERE email = ?");
        $stmt->execute([$data->email]);
        $user = $stmt->fetch();

        if ($user) {
            // Necesitamos la constraseña real separada para validarla
            $stmtPass = $pdo->prepare("SELECT password FROM users WHERE id = ?");
            $stmtPass->execute([$user['id']]);
            $passRow = $stmtPass->fetch();

            if (password_verify($data->password, $passRow['password'])) {
                echo json_encode(['success' => true, 'user' => $user]);
            } else {
                echo json_encode(['error' => 'Contraseña incorrecta']);
            }
        } else {
            echo json_encode(['error' => 'Usuario no encontrado']);
        }
    } catch (PDOException $e) {
        echo json_encode(['error' => 'Error de servidor: ' . $e->getMessage()]);
    }
} else {
    echo json_encode(['error' => 'Faltan datos de acceso']);
}
?>
