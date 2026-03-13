<?php
// backend/api/prefabs.php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require '../db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $stmt = $pdo->prepare("SELECT * FROM prefabs ORDER BY created_at DESC");
        $stmt->execute();
        $prefabs = $stmt->fetchAll();
        
        // Parse JSON data back to objects
        foreach ($prefabs as &$prefab) {
            $prefab['pois'] = json_decode($prefab['data'], true);
            unset($prefab['data']);
        }
        echo json_encode($prefabs);
        break;

    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['name']) || !isset($data['pois'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing name or pois array']);
            break;
        }

        $id = 'prefab_' . time();
        $jsonData = json_encode($data['pois']);
        
        $sql = "INSERT INTO prefabs (id, name, data) VALUES (?, ?, ?)";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$id, $data['name'], $jsonData]);
        
        echo json_encode(['success' => true, 'id' => $id]);
        break;
        
    case 'DELETE':
        $id = $_GET['id'] ?? '';
        if ($id) {
            $stmt = $pdo->prepare("DELETE FROM prefabs WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(['success' => true]);
        } else {
            http_response_code(400);
            echo json_encode(['error' => 'Missing ID in query params']);
        }
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>
