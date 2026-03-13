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
        // We only support one universal map layout string for now.
        $stmt = $pdo->prepare("SELECT geojson FROM paths WHERE id = 'master_paths'");
        $stmt->execute();
        $row = $stmt->fetch();
        
        if ($row) {
            echo $row['geojson']; // Return the raw GeoJSON FeatureCollection directly
        } else {
            // Default empty FeatureCollection
            echo json_encode(['type' => 'FeatureCollection', 'features' => []]);
        }
        break;

    case 'POST':
        // Accept a FeatureCollection GeoJSON body.
        $data = file_get_contents('php://input');
        
        $sql = "INSERT INTO paths (id, geojson) VALUES ('master_paths', ?) 
                ON DUPLICATE KEY UPDATE geojson=VALUES(geojson)";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$data]);
        
        echo json_encode(['success' => true]);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}
?>
