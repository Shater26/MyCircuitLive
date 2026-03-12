<?php
// backend/api/users.php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require '../db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Retrieve all users
        try {
            $stmt = $pdo->query("SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC");
            $users = $stmt->fetchAll();
            echo json_encode($users);
        } catch (PDOException $e) {
            echo json_encode(['error' => $e->getMessage()]);
        }
        break;

    case 'POST':
        // Create user
        $data = json_decode(file_get_contents("php://input"));
        if (!empty($data->name) && !empty($data->email) && !empty($data->role) && !empty($data->password)) {
            try {
                // Securely hash the password
                $hash = password_hash($data->password, PASSWORD_DEFAULT);
                $stmt = $pdo->prepare("INSERT INTO users (name, email, role, password) VALUES (?, ?, ?, ?)");
                if ($stmt->execute([$data->name, $data->email, $data->role, $hash])) {
                    echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
                } else {
                    echo json_encode(['error' => 'Could not create user.']);
                }
            } catch (PDOException $e) {
                // Catch unique constraint violation
                echo json_encode(['error' => 'Error de BBDD: Es posible que el correo ya exista.']);
            }
        } else {
            echo json_encode(['error' => 'Datos incompletos para crear el usuario.']);
        }
        break;

    case 'DELETE':
        // Delete user (requires ?id=xxx)
        if (isset($_GET['id'])) {
            try {
                // Prevent deleting the very first master admin (ID 1) as a failsafe
                if ($_GET['id'] == 1) {
                    echo json_encode(['error' => 'No puedes borrar el Master original.']);
                    exit();
                }
                $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
                if ($stmt->execute([$_GET['id']])) {
                    echo json_encode(['success' => true]);
                } else {
                    echo json_encode(['error' => 'Could not delete user.']);
                }
            } catch (PDOException $e) {
                echo json_encode(['error' => $e->getMessage()]);
            }
        } else {
            echo json_encode(['error' => 'ID de usuario requerido.']);
        }
        break;

    case 'PUT':
        // Update user
        $data = json_decode(file_get_contents("php://input"));
        if (!empty($data->id) && !empty($data->name) && !empty($data->email) && !empty($data->role)) {
            try {
                if (!empty($data->password)) {
                    $hash = password_hash($data->password, PASSWORD_DEFAULT);
                    $stmt = $pdo->prepare("UPDATE users SET name = ?, email = ?, role = ?, password = ? WHERE id = ?");
                    $stmt->execute([$data->name, $data->email, $data->role, $hash, $data->id]);
                } else {
                    $stmt = $pdo->prepare("UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?");
                    $stmt->execute([$data->name, $data->email, $data->role, $data->id]);
                }
                echo json_encode(['success' => true]);
            } catch (PDOException $e) {
                echo json_encode(['error' => 'Error de BBDD: Es posible que el correo ya exista.']);
            }
        } else {
            echo json_encode(['error' => 'Datos incompletos para actualizar el usuario.']);
        }
        break;

    default:
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>
