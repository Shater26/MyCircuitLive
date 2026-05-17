<?php
// backend/api/paths.php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require '../db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $stmt = $pdo->prepare("SELECT data FROM map_paths WHERE id = 1");
        $stmt->execute();
        $row = $stmt->fetch();
        
        if ($row) {
            echo $row['data'];
        } else {
            // Return empty FeatureCollection if no data exists
            echo json_encode(['type' => 'FeatureCollection', 'features' => []]);
        }
        break;

    case 'POST':
        $data = file_get_contents('php://input');
        
        // Validate JSON
        $json = json_decode($data);
        if ($json === null) {
            // http_response_code(400);
            echo json_encode(['error' => 'Invalid JSON']);
            break;
        }

        $sql = "INSERT INTO map_paths (id, data) VALUES (1, ?)
                ON DUPLICATE KEY UPDATE data = VALUES(data)";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$data]);
        
        echo json_encode(['success' => true]);
        break;

    default:
        // http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>
