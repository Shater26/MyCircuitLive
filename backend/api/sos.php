<?php
// backend/api/sos.php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *'); // Habilitar CORS para previsualización local
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require '../db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Obtener alertas (usualmente consumido por el panel admin)
        $status = $_GET['status'] ?? null;
        if ($status) {
            $stmt = $pdo->prepare("SELECT * FROM sos_alerts WHERE status = ? ORDER BY created_at DESC");
            $stmt->execute([$status]);
        } else {
            $stmt = $pdo->query("SELECT * FROM sos_alerts ORDER BY created_at DESC");
        }
        echo json_encode($stmt->fetchAll());
        break;

    case 'POST':
        // Crear nueva alerta SOS desde la App
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['type'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing alert type']);
            break;
        }

        $stmt = $pdo->prepare("INSERT INTO sos_alerts (type, details, location) VALUES (?, ?, ?)");
        $stmt->execute([
            $data['type'],
            $data['details'] ?? '',
            $data['location'] ?? 'Unknown location'
        ]);
        
        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
        break;

    case 'PUT':
        // Actualizar el estado de la alerta (ej: marcar como resuelta desde el admin)
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['id']) || !isset($data['status'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing ID or Status']);
            break;
        }

        $stmt = $pdo->prepare("UPDATE sos_alerts SET status = ? WHERE id = ?");
        $stmt->execute([$data['status'], $data['id']]);
        
        echo json_encode(['success' => true]);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>
