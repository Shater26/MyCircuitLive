<?php
// backend/admin/index.php
error_reporting(E_ALL);
ini_set('display_errors', 1);

session_start();
require '../db.php';

// Handle Login
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['login'])) {
    $username = $_POST['username'] ?? '';
    $password = $_POST['password'] ?? '';
    
    $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ?");
    $stmt->execute([$username]);
    $user = $stmt->fetch();
    
    if ($user && password_verify($password, $user['password'])) {
        $_SESSION['admin_logged_in'] = true;
        $_SESSION['admin_user'] = $username;
        header("Location: index.php");
        exit;
    } else {
        $login_error = "Credenciales incorrectas.";
    }
}

// Handle Logout
if (isset($_GET['logout'])) {
    session_destroy();
    header("Location: index.php");
    exit;
}

// Ensure Auth for Dashboard
if (!isset($_SESSION['admin_logged_in'])) {
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Circuit Admin Login</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-900 h-screen flex items-center justify-center">
    <div class="bg-gray-800 p-8 rounded-xl shadow-2xl w-full max-w-md border border-gray-700">
        <h2 class="text-3xl text-white font-bold mb-6 text-center">Circuit<span class="text-red-500">Live</span> Admin</h2>
        <?php if(isset($login_error)): ?>
            <div class="bg-red-500/10 border border-red-500 text-red-500 px-4 py-2 rounded mb-4 text-sm">
                <?= htmlspecialchars($login_error) ?>
            </div>
        <?php endif; ?>
        <form method="POST" class="space-y-4">
            <div>
                <label class="text-gray-400 text-sm mb-1 block">Usuario</label>
                <input type="text" name="username" required class="w-full bg-gray-900 border border-gray-700 text-white rounded p-2 focus:border-red-500 outline-none">
            </div>
            <div>
                <label class="text-gray-400 text-sm mb-1 block">Contraseña</label>
                <input type="password" name="password" required class="w-full bg-gray-900 border border-gray-700 text-white rounded p-2 focus:border-red-500 outline-none">
            </div>
            <button type="submit" name="login" value="1" class="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded transition-colors mt-6">
                Entrar al Panel
            </button>
        </form>
    </div>
</body>
</html>
<?php
    exit;
}

// --- DASHBOARD LOGIC ---

// Delete POI
if (isset($_GET['delete_poi'])) {
    $stmt = $pdo->prepare("DELETE FROM pois WHERE id = ?");
    $stmt->execute([$_GET['delete_poi']]);
    header("Location: index.php?tab=pois");
    exit;
}

// Add/Edit POI
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['save_poi'])) {
    $sql = "INSERT INTO pois (id, name, fullName, shortName, cat, lat, lng, emoji, color, time, distance, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
            name=VALUES(name), fullName=VALUES(fullName), shortName=VALUES(shortName),
            cat=VALUES(cat), lat=VALUES(lat), lng=VALUES(lng), emoji=VALUES(emoji),
            color=VALUES(color), time=VALUES(time), distance=VALUES(distance), status=VALUES(status)";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        $_POST['id'], $_POST['name'], $_POST['fullName'], $_POST['shortName'], $_POST['cat'],
        $_POST['lat'], $_POST['lng'], $_POST['emoji'], $_POST['color'],
        $_POST['time'] ?? 0, $_POST['distance'] ?? 0, $_POST['status']
    ]);
    header("Location: index.php?tab=pois");
    exit;
}

// Mark SOS active/resolved
if (isset($_GET['resolve_sos'])) {
    $stmt = $pdo->prepare("UPDATE sos_alerts SET status = 'resolved' WHERE id = ?");
    $stmt->execute([$_GET['resolve_sos']]);
    header("Location: index.php?tab=sos");
    exit;
}

// Fetch Data
$pois = $pdo->query("SELECT * FROM pois ORDER BY cat, name")->fetchAll();
$alerts = $pdo->query("SELECT * FROM sos_alerts ORDER BY created_at DESC")->fetchAll();
$pendingAlerts = array_filter($alerts, function($a) {
    return $a['status'] === 'pending';
});

$tab = $_GET['tab'] ?? 'dashboard';
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Circuit Admin Panel</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        function editPoi(poi) {
            document.getElementById('poi_modal_title').innerText = 'Editar POI';
            document.getElementById('poi_form_id').value = poi.id;
            document.getElementById('poi_form_id').readOnly = true; // Protect ID on edit
            document.getElementById('poi_form_name').value = poi.name;
            document.getElementById('poi_form_fullName').value = poi.fullName || '';
            document.getElementById('poi_form_cat').value = poi.cat;
            document.getElementById('poi_form_lat').value = poi.lat;
            document.getElementById('poi_form_lng').value = poi.lng;
            document.getElementById('poi_form_emoji').value = poi.emoji || '';
            document.getElementById('poi_form_color').value = poi.color || '#6b7280';
            document.getElementById('poi_form_status').value = poi.status || 'open';
            document.getElementById('poi_modal').classList.remove('hidden');
        }
        function newPoi() {
            document.getElementById('poi_form').reset();
            document.getElementById('poi_modal_title').innerText = 'Nuevo POI';
            document.getElementById('poi_form_id').readOnly = false;
            document.getElementById('poi_modal').classList.remove('hidden');
        }
        function closePoiModal() {
            document.getElementById('poi_modal').classList.add('hidden');
        }
    </script>
</head>
<body class="bg-gray-100 text-gray-800">
    <!-- Navbar -->
    <nav class="bg-gray-900 text-white shadow-lg sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex items-center justify-between h-16">
                <div class="flex items-center">
                    <span class="font-bold text-xl">Circuit<span class="text-red-500">Live</span></span>
                </div>
                <div class="flex space-x-4">
                    <a href="?tab=dashboard" class="<?= $tab==='dashboard'?'bg-red-600':'hover:bg-gray-700' ?> px-3 py-2 rounded-md text-sm font-medium transition-colors">Dashboard</a>
                    <a href="?tab=pois" class="<?= $tab==='pois'?'bg-red-600':'hover:bg-gray-700' ?> px-3 py-2 rounded-md text-sm font-medium transition-colors">Mapa (POIs)</a>
                    <a href="?tab=sos" class="<?= $tab==='sos'?'bg-red-600':'hover:bg-gray-700' ?> px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center">
                        SOS Alerts
                        <?php if(count($pendingAlerts) > 0): ?>
                            <span class="ml-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse"><?= count($pendingAlerts) ?></span>
                        <?php endif; ?>
                    </a>
                </div>
                <div>
                    <span class="text-sm text-gray-400 mr-4">Hola, <?= htmlspecialchars($_SESSION['admin_user']) ?></span>
                    <a href="?logout=1" class="text-sm text-gray-300 hover:text-white">Cerrar Sesión</a>
                </div>
            </div>
        </div>
    </nav>

    <main class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <?php if ($tab === 'dashboard'): ?>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div class="bg-white rounded-lg shadow p-6 border-t-4 border-blue-500">
                    <h3 class="text-gray-500 text-sm font-medium">Marcadores Activos (POIs)</h3>
                    <p class="text-3xl font-bold text-gray-900 mt-2"><?= count($pois) ?></p>
                </div>
                <div class="bg-white rounded-lg shadow p-6 border-t-4 border-red-500">
                    <h3 class="text-gray-500 text-sm font-medium">Emergencias Pendientes</h3>
                    <p class="text-3xl font-bold text-red-600 mt-2"><?= count($pendingAlerts) ?></p>
                </div>
                <div class="bg-white rounded-lg shadow p-6 border-t-4 border-green-500">
                    <h3 class="text-gray-500 text-sm font-medium">Estado del Sistema</h3>
                    <p class="text-xl font-bold text-green-600 mt-2">API Online</p>
                </div>
            </div>
        <?php elseif ($tab === 'pois'): ?>
            <div class="bg-white shadow rounded-lg overflow-hidden">
                <div class="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                    <h3 class="text-lg font-medium text-gray-900">Gestión de Puntos de Interés</h3>
                    <button onclick="newPoi()" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium">Añadir POI</button>
                </div>
                <div class="overflow-x-auto">
                    <table class="min-w-full divide-y divide-gray-200">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Categoría</th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Coordenadas</th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                                <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                            </tr>
                        </thead>
                        <tbody class="bg-white divide-y divide-gray-200">
                            <?php foreach($pois as $poi): ?>
                            <tr>
                                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500"><?= htmlspecialchars($poi['id']) ?></td>
                                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                    <span class="text-xl mr-2"><?= htmlspecialchars($poi['emoji']) ?></span>
                                    <?= htmlspecialchars($poi['name']) ?>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                        <?= htmlspecialchars($poi['cat']) ?>
                                    </span>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-xs">
                                    <?= $poi['lat'] ?>, <?= $poi['lng'] ?>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    <?php if($poi['status'] === 'open'): ?>
                                        <span class="text-green-600 font-bold text-xs uppercase">Abierto</span>
                                    <?php else: ?>
                                        <span class="text-red-600 font-bold text-xs uppercase">Cerrado</span>
                                    <?php endif; ?>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button onclick='editPoi(<?= json_encode($poi) ?>)' class="text-indigo-600 hover:text-indigo-900 mr-3">Editar</button>
                                    <a href="?tab=pois&delete_poi=<?= urlencode($poi['id']) ?>" onclick="return confirm('¿Seguro que quieres borrar este punto?')" class="text-red-600 hover:text-red-900">Borrar</a>
                                </td>
                            </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Modal Formularios POI -->
            <div id="poi_modal" class="fixed inset-0 bg-gray-900/75 flex items-center justify-center z-[100] hidden">
                <div class="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                    <div class="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                        <h3 id="poi_modal_title" class="text-lg font-bold">Editar POI</h3>
                        <button onclick="closePoiModal()" class="text-gray-400 hover:text-gray-600"><svg class="w-6 h-6 border" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
                    </div>
                    <form id="poi_form" method="POST" class="p-6 space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700">ID (Único)*</label>
                                <input type="text" name="id" id="poi_form_id" required class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">Categoría*</label>
                                <select name="cat" id="poi_form_cat" required class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2">
                                    <option value="accés">Accesos</option>
                                    <option value="parking">Parking</option>
                                    <option value="tribuna">Tribunas</option>
                                    <option value="menjar">Comida</option>
                                    <option value="servei">Servicios (WC, etc)</option>
                                    <option value="transport">Transporte</option>
                                    <option value="experiència">Experiencias</option>
                                </select>
                            </div>
                            <div class="col-span-2">
                                <label class="block text-sm font-medium text-gray-700">Nombre Corto*</label>
                                <input type="text" name="name" id="poi_form_name" required class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2">
                            </div>
                            <div class="col-span-2">
                                <label class="block text-sm font-medium text-gray-700">Descripción Completa</label>
                                <input type="text" name="fullName" id="poi_form_fullName" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">Latitud*</label>
                                <input type="number" step="any" name="lat" id="poi_form_lat" required class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">Longitud*</label>
                                <input type="number" step="any" name="lng" id="poi_form_lng" required class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">Emoji Emoji</label>
                                <input type="text" name="emoji" id="poi_form_emoji" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2">
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700">Color (Hex)</label>
                                <input type="color" name="color" id="poi_form_color" class="mt-1 block w-full h-10 border border-gray-300 rounded-md shadow-sm cursor-pointer p-1">
                            </div>
                             <div>
                                <label class="block text-sm font-medium text-gray-700">Estado</label>
                                <select name="status" id="poi_form_status" class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2">
                                    <option value="open">Abierto (Operativo)</option>
                                    <option value="closed">Cerrado (Inactivo)</option>
                                </select>
                            </div>
                        </div>
                        <div class="mt-6 flex justify-end">
                            <button type="button" onclick="closePoiModal()" class="bg-gray-200 text-gray-800 px-4 py-2 rounded-md mr-2">Cancelar</button>
                            <button type="submit" name="save_poi" value="1" class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md shadow">Guardar Cambios</button>
                        </div>
                    </form>
                </div>
            </div>

        <?php elseif ($tab === 'sos'): ?>
            <div class="bg-white shadow rounded-lg overflow-hidden">
                <div class="px-6 py-4 border-b border-gray-200">
                    <h3 class="text-lg font-medium text-gray-900">Centro de Emergencias (SOS)</h3>
                </div>
                <div class="p-6">
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <?php if(empty($alerts)): ?>
                            <p class="text-gray-500 italic">No hay alertas SOS registradas.</p>
                        <?php else: ?>
                            <?php foreach($alerts as $alert): ?>
                            <div class="border rounded-lg p-4 <?= $alert['status']==='pending'?'border-red-500 bg-red-50':'border-gray-200 bg-gray-50' ?>">
                                <div class="flex justify-between items-start mb-2">
                                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium <?= $alert['status']==='pending'?'bg-red-100 text-red-800':'bg-green-100 text-green-800' ?>">
                                        <?= strtoupper($alert['status']) ?>
                                    </span>
                                    <span class="text-xs text-gray-500"><?= $alert['created_at'] ?></span>
                                </div>
                                <h4 class="text-lg font-bold <?= $alert['status']==='pending'?'text-red-700':'text-gray-700' ?>"><?= htmlspecialchars($alert['type']) ?></h4>
                                <p class="text-sm mt-1"><strong>Ubicación:</strong> <?= htmlspecialchars($alert['location']) ?></p>
                                <p class="text-sm mt-1 text-gray-600"><strong>Detalles:</strong> <?= htmlspecialchars($alert['details'] ?: 'Ninguno') ?></p>
                                
                                <?php if($alert['status'] === 'pending'): ?>
                                    <div class="mt-4 pt-4 border-t border-red-200">
                                        <a href="?tab=sos&resolve_sos=<?= $alert['id'] ?>" class="block w-full text-center bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-bold">Marcar como Resuelta</a>
                                    </div>
                                <?php endif; ?>
                            </div>
                            <?php endforeach; ?>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
        <?php endif; ?>
    </main>
</body>
</html>
