<?php
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$file = __DIR__ . $uri;

// Si el archivo existe o es una ruta de la API, dejamos que PHP lo maneje
if (file_exists($file) && !is_dir($file)) {
    return false;
}

// Si es una ruta de la API que no existe físicamente, o cualquier otra cosa (SPA)
if (str_starts_with($uri, '/api/')) {
    return false; // Dejar que PHP de error 404 natural o manejarlo
}

// Para todo lo demás, servir index.html (SPA)
include 'index.html';
