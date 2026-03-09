<?php
// backend/seed.php
require 'db.php';

echo "Empezando la importación inicial de POIs...<br>";

// Borrar todo para empezar de cero
$pdo->exec("TRUNCATE TABLE pois");

$pois = [
    // Tribunas
    ['trib_principal', 'Tribuna Principal', 'Tribuna coberta · Recta de meta', 'tribuna', 41.5700, 2.2588, '🏟️', '#1a3a8f', 3, 150],
    ['trib_j', 'Tribuna J', 'Sortida pit lane · Curva 1', 'tribuna', 41.5706, 2.2568, '🏟️', '#1a3a8f', 4, 180],
    ['trib_k', 'Tribuna K', 'Curva 1 · Zona d\'avançaments', 'tribuna', 41.5712, 2.2555, '🏟️', '#1a3a8f', 5, 250],
    ['trib_a', 'Tribuna A', 'Curves Elf–Renault · Curva T1', 'tribuna', 41.5718, 2.2540, '🏟️', '#1a3a8f', 6, 320],
    ['trib_b', 'Tribuna B', 'Entrada curva 3', 'tribuna', 41.5722, 2.2560, '🏟️', '#1a3a8f', 5, 280],
    ['trib_c', 'Tribuna C', 'Curva 3–4', 'tribuna', 41.5728, 2.2580, '🏟️', '#1a3a8f', 6, 330],
    ['trib_e', 'Tribuna E', 'Curva 5 · Seat', 'tribuna', 41.5725, 2.2610, '🏟️', '#1a3a8f', 6, 310],
    ['trib_f', 'Tribuna F', 'Curva 5–6', 'tribuna', 41.5720, 2.2630, '🏟️', '#1a3a8f', 7, 350],
    ['trib_g', 'Tribuna G', 'Recta de meta · Accessibilitat', 'tribuna', 41.5693, 2.2595, '🏟️', '#1a3a8f', 2, 120],
    ['trib_h', 'Tribuna H', 'Recta principal · Zona central', 'tribuna', 41.5697, 2.2610, '🏟️', '#1a3a8f', 3, 140],
    ['trib_l', 'Tribuna L', 'Zona sud · Curves 7–8', 'tribuna', 41.5680, 2.2620, '🏟️', '#1a3a8f', 5, 280],
    ['trib_m', 'Tribuna M', 'Zona sud · Curva 8', 'tribuna', 41.5674, 2.2640, '🏟️', '#1a3a8f', 6, 340],
    ['trib_n', 'Tribuna N', 'Zona sud · Curves 3–4', 'tribuna', 41.5670, 2.2595, '🏟️', '#1a3a8f', 7, 370],
    ['trib_s', 'Tribuna S', 'Sector sud', 'tribuna', 41.5665, 2.2610, '🏟️', '#1a3a8f', 8, 400],
    ['pelouse', 'Pelouse / Adm. General', 'Entrada lliure en zones designades', 'tribuna', 41.5675, 2.2660, '🌿', '#2d8c3c', 6, 350],

    // Serveis
    ['fanzone', 'Fanzone', 'Merchandising · Menjar · Exposicions', 'servei', 41.5695, 2.2570, '🎪', '#e10600', 4, 200],
    ['paddock', 'Paddock Club', 'Hospitality VIP · Sobre els garatges', 'servei', 41.5702, 2.2600, '⭐', '#d4af37', 1, 50],
    ['med_1', 'Punt Mèdic 1', 'Primers auxilis · Tribuna Principal', 'servei', 41.5698, 2.2575, '🏥', '#e10600', 3, 160],
    ['med_2', 'Punt Mèdic 2', 'Primers auxilis · Zona sud', 'servei', 41.5678, 2.2635, '🏥', '#e10600', 6, 340],
    ['wc_1', 'WC Tribuna Principal', 'Banys adaptats disponibles', 'servei', 41.5699, 2.2582, '🚻', '#6b7280', 3, 130],
    ['wc_2', 'WC Zona Nord', 'Banys · Porta 1', 'servei', 41.5715, 2.2570, '🚻', '#6b7280', 5, 250],
    ['wc_3', 'WC Zona Sud', 'Banys · Tribuna L', 'servei', 41.5676, 2.2630, '🚻', '#6b7280', 6, 320],

    // Menjar i beguda
    ['rest_fanzone', 'Restaurant Fanzone', 'Hamburgueses · Pizzes · Begudes', 'menjar', 41.5692, 2.2565, '🍔', '#f5a623', 5, 230],
    ['bar_trib_p', 'Bar Tribuna Principal', 'Cafè · Entrepans · Begudes fredes', 'menjar', 41.5701, 2.2592, '☕', '#f5a623', 2, 100],
    ['food_sud', 'Food Trucks Zona Sud', 'Menjar ràpid · Opcions vegetarianes', 'menjar', 41.5672, 2.2625, '🍽️', '#f5a623', 7, 380],

    // Puertas
    ['porta_1', 'Puerta 1', 'Trib. B, G, C, T10 · Parking PA2', 'accés', 41.5730, 2.2555, '🚪', '#6b7280', 7, 380],
    ['porta_2', 'Puerta 2', 'Tribuna H', 'accés', 41.5743, 2.2637, '🚪', '#6b7280', 5, 250],
    ['porta_3', 'Puerta 3', 'Tribuna Principal', 'accés', 41.5698, 2.2580, '🚪', '#6b7280', 3, 150],
    ['porta_4', 'Puerta 4', 'Trib. J, K, E, F', 'accés', 41.5715, 2.2545, '🚪', '#6b7280', 5, 270],
    ['porta_5', 'Puerta 5', 'Trib. J, K, E, F', 'accés', 41.5720, 2.2530, '🚪', '#6b7280', 6, 300],
    ['porta_6', 'Puerta 6', 'Trib. A, T1', 'accés', 41.5653, 2.2513, '🚪', '#6b7280', 7, 350],
    ['porta_7', 'Puerta 7', 'Trib. N, S, S2, L, M · Zona sud', 'accés', 41.5660, 2.2580, '🚪', '#6b7280', 9, 480],

    // Parking
    ['parking_a', 'Parking A', 'Zona nord · Prop Porta 1', 'parking', 41.5745, 2.2545, '🅿️', '#3b82f6', 8, 450],
    ['parking_b', 'Parking B', 'Zona nord-est · Prop Porta 2', 'parking', 41.5740, 2.2620, '🅿️', '#3b82f6', 7, 400],
    ['parking_c', 'Parking C', 'Zona est', 'parking', 41.5720, 2.2660, '🅿️', '#3b82f6', 8, 420],
    ['parking_d', 'Parking D', 'Zona sud · Prop Porta 7', 'parking', 41.5655, 2.2560, '🅿️', '#3b82f6', 10, 520],
    ['parking_motos', 'Parking Motos', 'Gratuït · Places limitades', 'parking', 41.5738, 2.2575, '🏍️', '#3b82f6', 7, 380],
    ['parking_pmr', 'Parking PMR', 'Discapacitat · PA2 · Davant Porta 1', 'parking', 41.5742, 2.2555, '♿', '#3b82f6', 8, 430],

    // Transport
    ['rodalies', 'Rodalies Montmeló', 'Estació R2 Nord · Renfe Rodalies', 'transport', 41.5503, 2.2465, '🚆', '#0078be', 25, 2100],
    ['bus_e26', 'Bus E26 Parets', 'Parada e26 · Parets del Vallès', 'transport', 41.5735, 2.2310, '🚌', '#2d8c3c', 18, 1500],

    // Experiencies
    ['bicircuit', 'Bicircuit', 'Sessions de ciclisme al traçat', 'experiència', 41.5688, 2.2555, '🚴', '#8b5cf6', 5, 280],
    ['karting', 'Circuit de Karting', 'Karting i cursos de conducció', 'experiència', 41.5665, 2.2580, '🏎️', '#8b5cf6', 8, 400],
    ['museum', 'Avinguda dels Campions', 'Boulevard dels Campions · Plaques commemoratives', 'experiència', 41.5696, 2.2560, '🏆', '#d4af37', 4, 210]
];

$stmt = $pdo->prepare("INSERT INTO pois (id, name, fullName, cat, lat, lng, emoji, color, time, distance, status)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')");

foreach ($pois as $p) {
    try {
        $stmt->execute($p);
        echo "POI insertado: {$p[1]}<br>";
    } catch(Exception $e) {
        echo "Error insertando {$p[1]}: " . $e->getMessage() . "<br>";
    }
}

echo "<h3>¡Importación completada! El mapa ya tiene datos.</h3>";
?>
