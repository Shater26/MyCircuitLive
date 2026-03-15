<?php
header('Content-Type: application/json');

$settingsFile = 'settings.json';

// Initialize settings if file doesn't exist
if (!file_exists($settingsFile)) {
    $initialSettings = [
        'dayType' => 'NORMAL',
        'activeEvent' => null
    ];
    file_put_contents($settingsFile, json_encode($initialSettings));
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $content = file_get_contents($settingsFile);
    echo $content;
} 
elseif ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if ($input) {
        $current = json_decode(file_get_contents($settingsFile), true);
        
        if (isset($input['dayType'])) $current['dayType'] = $input['dayType'];
        if (isset($input['activeEvent'])) $current['activeEvent'] = $input['activeEvent'];
        if (array_key_exists('activeEvent', $input) && $input['activeEvent'] === null) {
            $current['activeEvent'] = null;
        }

        if (file_put_contents($settingsFile, json_encode($current))) {
            echo json_encode(['success' => true, 'config' => $current]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Error writing to file']);
        }
    } else {
        echo json_encode(['success' => false, 'error' => 'Invalid input']);
    }
}
?>
