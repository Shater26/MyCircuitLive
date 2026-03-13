<?php
// backend/api/pois.php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *'); // Habilitar CORS para previsualización local
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require '../db.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $stmt = $pdo->prepare("SELECT * FROM pois");
        $stmt->execute();
        $pois = $stmt->fetchAll();
        
        // Formatear los tipos al esquema esperado por LiveMap.jsx
        foreach ($pois as &$poi) {
            $poi['lat'] = (float)$poi['lat'];
            $poi['lng'] = (float)$poi['lng'];
            $poi['time'] = (int)$poi['time'];
            $poi['distance'] = (int)$poi['distance'];
        }
        echo json_encode($pois);
        break;

    case 'POST':
        // Carga el cuerpo JSON enviado desde React
        $data = json_decode(file_get_contents('php://input'), true);
        
        // Comprobar si es la acción de sincronización masiva
        if (isset($_GET['action']) && $_GET['action'] === 'bulk_sync') {
            if (!is_array($data)) {
                http_response_code(400);
                echo json_encode(['error' => 'Expected JSON array for bulk sync']);
                break;
            }
            
            try {
                $pdo->beginTransaction();
                // 1. Vaciar tabla actual
                $pdo->exec("DELETE FROM pois");
                
                // 2. Insertar todos los nuevos
                $sql = "INSERT INTO pois (id, name, fullName, shortName, cat, lat, lng, emoji, color, time, distance, status)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
                $stmt = $pdo->prepare($sql);
                
                foreach ($data as $poi) {
                    $stmt->execute([
                        $poi['id'],
                        $poi['name'],
                        $poi['fullName'] ?? null,
                        $poi['shortName'] ?? null,
                        $poi['cat'],
                        $poi['lat'],
                        $poi['lng'],
                        $poi['emoji'] ?? null,
                        $poi['color'] ?? '#6b7280',
                        $poi['time'] ?? 0,
                        $poi['distance'] ?? 0,
                        $poi['status'] ?? 'open'
                    ]);
                }
                
                $pdo->commit();
                echo json_encode(['success' => true, 'count' => count($data)]);
            } catch (Exception $e) {
                $pdo->rollBack();
                http_response_code(500);
                echo json_encode(['error' => 'Bulk sync failed', 'details' => $e->getMessage()]);
            }
            break;
        }

        // Endpoint original (POST individual)
        if (!isset($data['id'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing ID']);
            break;
        }

        $sql = "INSERT INTO pois (id, name, fullName, shortName, cat, lat, lng, emoji, color, time, distance, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                name=VALUES(name), fullName=VALUES(fullName), shortName=VALUES(shortName),
                cat=VALUES(cat), lat=VALUES(lat), lng=VALUES(lng), emoji=VALUES(emoji),
                color=VALUES(color), time=VALUES(time), distance=VALUES(distance), status=VALUES(status)";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            $data['id'],
            $data['name'],
            $data['fullName'] ?? null,
            $data['shortName'] ?? null,
            $data['cat'],
            $data['lat'],
            $data['lng'],
            $data['emoji'] ?? null,
            $data['color'] ?? '#6b7280',
            $data['time'] ?? 0,
            $data['distance'] ?? 0,
            $data['status'] ?? 'open'
        ]);
        
        echo json_encode(['success' => true]);
        break;
        
    case 'DELETE':
        $id = $_GET['id'] ?? '';
        if ($id) {
            $stmt = $pdo->prepare("DELETE FROM pois WHERE id = ?");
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
