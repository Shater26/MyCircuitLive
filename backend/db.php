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
    http_response_code(200); // Cambiado a 200 en vez de 500 para evitar que InfinityFree inyecte HTML
    die(json_encode(['error' => 'Database connection failed: ' . $e->getMessage()]));
}
?>
