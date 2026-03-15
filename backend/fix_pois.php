<?php
// backend/fix_pois.php
require 'db.php';

echo "🛠️ Ejecutando limpieza de POIs...<br>";

// 1. Quitar puntos médicos
$sqlDelete = "DELETE FROM pois WHERE name LIKE '%mèdic%' OR fullName LIKE '%mèdic%' OR name LIKE '%médic%' OR fullName LIKE '%médic%'";
$affectedDelete = $pdo->exec($sqlDelete);
echo "✅ Eliminados $affectedDelete POIs relacionados con puntos médicos.<br>";

// 2. Mover Paddock a experiencias
$sqlUpdate = "UPDATE pois SET cat = 'experiència' WHERE id = 'paddock'";
$affectedUpdate = $pdo->exec($sqlUpdate);
echo "✅ Paddock movido a la categoría 'experiència' ($affectedUpdate filas afectadas).<br>";

echo "<h3>✅ Limpieza completada con éxito.</h3>";
?>
