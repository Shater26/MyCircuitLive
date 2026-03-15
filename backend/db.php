<?php
// backend/db.php
$host = 'sql102.infinityfree.com';
$dbname = 'if0_41247547_mycircuitlive';
$user = 'if0_41247547';
$pass = 'oehnlcZSZlfjWQv';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $user, $pass);
    // Configurar PDO para que lance excepciones en caso de error
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    // Modo fetch por defecto a arreglo asociativo
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (\Throwable $e) {
    // Para producción quizás no mostrar el mensaje exacto, pero por ahora útil para debug
    http_response_code(500);
    die(json_encode(['error' => 'Database connection failed: ' . $e->getMessage()]));
}
?>
