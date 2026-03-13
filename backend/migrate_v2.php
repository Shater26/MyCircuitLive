<?php
// backend/migrate_v2.php
// Creates the new tables (prefabs, paths) WITHOUT touching existing tables like users, pois, sos_alerts.
require 'db.php';

echo "Migración v2: Creando nuevas tablas...<br>";

// 1. Tabla de Prefabs
$sqlPrefabs = "CREATE TABLE IF NOT EXISTS prefabs (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    data LONGTEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)";
$pdo->exec($sqlPrefabs);
echo "Tabla 'prefabs' comprobada/creada.<br>";

// 2. Tabla de Paths (Viales)
$sqlPaths = "CREATE TABLE IF NOT EXISTS paths (
    id VARCHAR(50) PRIMARY KEY,
    geojson LONGTEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)";
$pdo->exec($sqlPaths);
echo "Tabla 'paths' comprobada/creada.<br>";

echo "<h3>Migración v2 completada con éxito!</h3>";
?>
