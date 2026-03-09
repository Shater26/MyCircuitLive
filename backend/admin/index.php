<?php
// backend/admin/index.php
error_reporting(E_ALL);
ini_set('display_errors', 1);

session_start();
require '../db.php';

// --- AUTH LOGIC ---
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
        $login_error = "Invalid credentials.";
    }
}

if (isset($_GET['logout'])) {
    session_destroy();
    header("Location: index.php");
    exit;
}

// --- LOGIN VIEW ---
if (!isset($_SESSION['admin_logged_in'])) {
?>
<!DOCTYPE html>
<html lang="en" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CircuitLive - Command Center Login</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    <style>body { background-color: #1e1e2d; font-family: 'Inter', sans-serif; }</style>
</head>
<body class="h-screen flex items-center justify-center">
    <div class="bg-[#151521] p-10 rounded-2xl shadow-2xl w-full max-w-md border border-[#2b2b40]">
        <div class="flex justify-center mb-6">
            <div class="w-14 h-14 bg-red-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(220,38,38,0.3)]">
                <i class="fas fa-satellite-dish text-white text-2xl"></i>
            </div>
        </div>
        <h2 class="text-2xl text-white font-bold mb-1 text-center tracking-wide">Circuit<span class="text-red-500">Live</span></h2>
        <p class="text-[#a1a5b7] text-xs font-bold uppercase tracking-widest text-center mb-8">Staff Command Center</p>
        
        <?php if(isset($login_error)): ?>
            <div class="bg-red-500/10 border border-red-500/30 text-red-500 px-4 py-3 rounded-lg mb-6 text-sm flex items-center font-medium">
                <i class="fas fa-exclamation-triangle mr-2"></i> <?= htmlspecialchars($login_error) ?>
            </div>
        <?php endif; ?>
        
        <form method="POST" class="space-y-5">
            <div>
                <label class="text-[#a1a5b7] text-[10px] font-bold uppercase tracking-widest mb-2 block">Operator ID</label>
                <input type="text" name="username" required class="w-full bg-[#1e1e2d] border border-[#2b2b40] text-white rounded-lg p-3.5 focus:border-red-500 outline-none transition text-sm">
            </div>
            <div>
                <label class="text-[#a1a5b7] text-[10px] font-bold uppercase tracking-widest mb-2 block">Security Passcode</label>
                <input type="password" name="password" required class="w-full bg-[#1e1e2d] border border-[#2b2b40] text-white rounded-lg p-3.5 focus:border-red-500 outline-none transition text-sm">
            </div>
            <button type="submit" name="login" value="1" class="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 rounded-lg transition-all shadow-[0_0_15px_rgba(220,38,38,0.2)] mt-8">
                Initialize Session
            </button>
        </form>
    </div>
</body>
</html>
<?php
    exit;
}

// --- DASHBOARD LOGIC ---

// Actions
if (isset($_GET['delete_poi'])) {
    $stmt = $pdo->prepare("DELETE FROM pois WHERE id = ?");
    $stmt->execute([$_GET['delete_poi']]);
    header("Location: index.php?tab=pois");
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['save_poi'])) {
    $sql = "INSERT INTO pois (id, name, fullName, shortName, cat, lat, lng, emoji, color, time, distance, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
            name=VALUES(name), fullName=VALUES(fullName), shortName=VALUES(shortName),
            cat=VALUES(cat), lat=VALUES(lat), lng=VALUES(lng), emoji=VALUES(emoji),
            color=VALUES(color), time=VALUES(time), distance=VALUES(distance), status=VALUES(status)";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        $_POST['id'] ?: 'poi_'.time(), $_POST['name'], $_POST['fullName'] ?? '', $_POST['shortName'] ?? '', $_POST['cat'],
        $_POST['lat'], $_POST['lng'], $_POST['emoji'] ?? '', $_POST['color'] ?? '',
        $_POST['time'] ?? 0, $_POST['distance'] ?? 0, $_POST['status']
    ]);
    header("Location: index.php?tab=pois");
    exit;
}

if (isset($_GET['resolve_sos'])) {
    $stmt = $pdo->prepare("UPDATE sos_alerts SET status = 'resolved' WHERE id = ?");
    $stmt->execute([$_GET['resolve_sos']]);
    header("Location: index.php?tab=sos");
    exit;
}

if (isset($_GET['broadcast_alert'])) {
    // Mock mass broadcast action
    header("Location: index.php?tab=heatmap&broadcast=success");
    exit;
}

// Fetch DB Data
$pois = $pdo->query("SELECT * FROM pois ORDER BY cat, name")->fetchAll();
$alerts = $pdo->query("SELECT * FROM sos_alerts ORDER BY created_at DESC")->fetchAll();
$pendingAlerts = array_filter($alerts, function($a) {
    return $a['status'] === 'pending';
});

// Calculate Metrics
$openFacilities = count(array_filter($pois, fn($p) => $p['status'] === 'open'));
$closedFacilities = count($pois) - $openFacilities;

$tab = $_GET['tab'] ?? 'overview';
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Live Event Panel - CircuitLive</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: {
                        dark: {
                            bg: '#151521',
                            panel: '#1e1e2d',
                            card: '#2b2b40',
                            border: '#323248',
                            text: '#a1a5b7',
                            white: '#ffffff',
                            danger: '#f1416c'
                        }
                    },
                    fontFamily: {
                        sans: ['Inter', 'sans-serif'],
                    }
                }
            }
        }
    </script>
    <style type="text/tailwindcss">
        @layer utilities {
            .scrollbar-hide::-webkit-scrollbar { display: none; }
            .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
            
            /* Custom thin scrollbar */
            ::-webkit-scrollbar { width: 6px; height: 6px; }
            ::-webkit-scrollbar-track { background: transparent; }
            ::-webkit-scrollbar-thumb { background: #323248; border-radius: 10px; }
            ::-webkit-scrollbar-thumb:hover { background: #474761; }
            
            .nav-item {
                @apply flex items-center px-6 py-3.5 text-sm font-medium transition-all duration-200 border-l-4 border-transparent;
            }
            .nav-item.active {
                @apply text-white bg-dark-card/50 border-dark-danger;
            }
            .nav-item.inactive {
                @apply text-dark-text hover:text-white hover:bg-dark-card/30;
            }
        }
    </style>
</head>
<body class="bg-dark-bg text-dark-text font-sans h-screen flex overflow-hidden selection:bg-red-500/30">
    
    <!-- SIDEBAR -->
    <aside class="w-64 bg-dark-panel border-r border-dark-border flex-shrink-0 flex flex-col hidden lg:flex relative z-20">
        <!-- Logo Area -->
        <div class="h-16 flex items-center px-6 border-b border-dark-border bg-dark-panel">
            <div class="w-8 h-8 bg-dark-danger rounded-lg flex items-center justify-center mr-3 shadow-[0_0_15px_rgba(241,65,108,0.3)]">
                <i class="fas fa-layer-group text-white text-sm"></i>
            </div>
            <h1 class="text-lg font-bold text-white tracking-widest">CIRCUIT<span class="text-dark-danger">LIVE</span></h1>
        </div>
        
        <!-- Navigation -->
        <div class="flex-1 overflow-y-auto py-6">
            <div class="px-6 mb-3 text-[10px] font-bold text-dark-text uppercase tracking-widest">Dashboards</div>
            <a href="?tab=overview" class="nav-item <?= $tab==='overview'?'active':'inactive' ?>">
                <i class="fas fa-chart-pie w-5 mr-3 opacity-70"></i> Overview
            </a>
            <a href="?tab=heatmap" class="nav-item <?= $tab==='heatmap'?'active':'inactive' ?>">
                <i class="fas fa-fire w-5 mr-3 opacity-70"></i> Heatmap Flow
            </a>
            
            <div class="px-6 mt-8 mb-3 text-[10px] font-bold text-dark-text uppercase tracking-widest">Management</div>
            <a href="?tab=sos" class="nav-item <?= $tab==='sos'?'active':'inactive' ?>">
                <i class="fas fa-shield-alt w-5 mr-3 opacity-70"></i> SOS Response
                <?php if(count($pendingAlerts) > 0): ?>
                    <span class="ml-auto bg-dark-danger text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-[0_0_8px_rgba(241,65,108,0.4)] animate-pulse"><?= count($pendingAlerts) ?></span>
                <?php endif; ?>
            </a>
            <a href="?tab=pois" class="nav-item <?= $tab==='pois'?'active':'inactive' ?>">
                <i class="fas fa-map-marker-alt w-5 mr-3 opacity-70"></i> Facilities Editor
            </a>
        </div>
        
        <!-- User Footer -->
        <div class="p-4 border-t border-dark-border bg-dark-panel/80">
            <div class="flex items-center">
                <div class="w-9 h-9 rounded-full bg-dark-card flex items-center justify-center text-white font-bold text-sm ring-1 ring-dark-border">
                    <?= strtoupper(substr($_SESSION['admin_user'],0,1)) ?>
                </div>
                <div class="ml-3">
                    <p class="text-xs text-white font-bold leading-tight"><?= htmlspecialchars($_SESSION['admin_user']) ?></p>
                    <p class="text-[10px] text-dark-text mt-0.5">Control Staff</p>
                </div>
                <a href="?logout=1" class="ml-auto w-8 h-8 rounded-lg bg-dark-bg border border-dark-border flex items-center justify-center text-dark-text hover:text-dark-danger hover:border-dark-danger/50 transition">
                    <i class="fas fa-power-off text-xs"></i>
                </a>
            </div>
        </div>
    </aside>

    <!-- CONTENT WRAPPER -->
    <div class="flex-1 flex flex-col min-w-0 bg-[#151521] relative">
        
        <!-- TOPBAR -->
        <header class="h-16 bg-dark-panel/80 backdrop-blur-md border-b border-dark-border flex items-center justify-between px-6 flex-shrink-0 z-10">
            <div class="flex items-center">
                <!-- Mobile menu button (hidden on lg) -->
                <button class="lg:hidden mr-4 text-dark-text hover:text-white"><i class="fas fa-bars"></i></button>
                
                <span class="bg-dark-danger/10 border border-dark-danger/20 text-dark-danger text-[10px] font-bold px-2 py-1 rounded tracking-wider flex items-center">
                    <span class="w-1.5 h-1.5 bg-dark-danger rounded-full mr-1.5 animate-pulse"></span>
                    LIVE EVENT PANEL
                </span>
                <span class="hidden md:block ml-4 text-xs font-bold tracking-widest text-[#a1a5b7]">BORN TO BE BCN - GP MONTMELÓ</span>
            </div>
            
            <!-- Global Stats -->
            <div class="flex items-center space-x-6 text-xs font-bold tracking-wide">
                <div class="hidden sm:flex items-center">
                    <div class="w-6 h-6 rounded-md bg-blue-500/10 flex items-center justify-center mr-2"><i class="fas fa-users text-blue-500 text-[10px]"></i></div>
                    <span class="text-white">102,492</span> <span class="text-dark-text font-medium ml-1">ATTENDING</span>
                </div>
                <div class="hidden md:flex items-center">
                    <div class="w-6 h-6 rounded-md bg-yellow-500/10 flex items-center justify-center mr-2"><i class="fas fa-sun text-yellow-500 text-[10px]"></i></div>
                    <span class="text-white">26°C</span> <span class="text-dark-text font-medium ml-1">DRY TARMAC</span>
                </div>
                <div class="flex items-center bg-green-500/10 px-3 py-1.5 rounded-lg border border-green-500/20">
                    <span class="w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                    <span class="text-green-500">TRACK CLEAR</span>
                </div>
            </div>
        </header>

        <!-- MAIN VIEW PORT -->
        <main class="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 lg:p-8">
            
            <?php if ($tab === 'overview'): ?>
            <!-- ================= OVERVIEW VIEW ================= -->
            <div class="flex justify-between items-end mb-6">
                <div>
                    <h2 class="text-2xl font-bold text-white tracking-wide">Dashboard Overview</h2>
                    <p class="text-sm mt-1 text-dark-text">Real-time status of circuit facilities and crowd management.</p>
                </div>
                <button class="bg-dark-card hover:bg-[#323248] border border-dark-border text-white px-4 py-2.5 rounded-lg text-xs font-bold tracking-wide transition flex items-center shadow-sm">
                    <i class="fas fa-cloud-download-alt mr-2 text-dark-text"></i> Export Report
                </button>
            </div>
            
            <!-- Stats Row -->
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <!-- Total POIs -->
                <div class="bg-dark-panel border border-dark-border rounded-xl p-6 relative overflow-hidden group hover:border-[#474761] transition">
                    <div class="absolute right-0 top-0 w-24 h-24 bg-blue-500/5 rounded-bl-[100px] pointer-events-none"></div>
                    <div class="flex justify-between items-start mb-4">
                        <h3 class="text-[10px] text-dark-text uppercase font-bold tracking-widest">Total Facilities</h3>
                        <div class="w-8 h-8 rounded-lg bg-dark-bg border border-dark-border flex items-center justify-center"><i class="fas fa-map-marked-alt text-blue-500 text-sm"></i></div>
                    </div>
                    <div class="text-4xl font-bold text-white mb-2"><?= count($pois) ?></div>
                    <div class="text-green-500 text-xs flex items-center font-medium"><i class="fas fa-arrow-up mr-1 text-[10px]"></i> 100% Data Synced</div>
                </div>
                
                <!-- Open Facilities -->
                <div class="bg-dark-panel border border-dark-border rounded-xl p-6 relative overflow-hidden group hover:border-[#474761] transition">
                    <div class="absolute right-0 top-0 w-24 h-24 bg-green-500/5 rounded-bl-[100px] pointer-events-none"></div>
                    <div class="flex justify-between items-start mb-4">
                        <h3 class="text-[10px] text-dark-text uppercase font-bold tracking-widest">Operating Units</h3>
                        <div class="w-8 h-8 rounded-lg bg-dark-bg border border-dark-border flex items-center justify-center"><i class="fas fa-door-open text-green-500 text-sm"></i></div>
                    </div>
                    <div class="flex items-end gap-2 mb-2">
                        <div class="text-4xl font-bold text-white"><?= $openFacilities ?></div>
                        <div class="text-dark-text font-medium text-sm mb-1">/ <?= count($pois) ?></div>
                    </div>
                    <?php $pct = count($pois) > 0 ? round(($openFacilities/count($pois))*100) : 0; ?>
                    <div class="w-full bg-dark-bg h-1.5 rounded-full mt-2"><div class="bg-green-500 h-1.5 rounded-full" style="width: <?= $pct ?>%"></div></div>
                </div>

                <!-- Active SOS -->
                <div class="bg-dark-panel border border-dark-border rounded-xl p-6 relative overflow-hidden group transition <?= count($pendingAlerts) > 0 ? 'ring-1 ring-dark-danger border-transparent' : 'hover:border-[#474761]' ?>">
                    <div class="absolute right-0 top-0 w-24 h-24 bg-dark-danger/5 rounded-bl-[100px] pointer-events-none"></div>
                    <div class="flex justify-between items-start mb-4">
                        <h3 class="text-[10px] text-dark-text uppercase font-bold tracking-widest">Pending Incidents</h3>
                        <div class="w-8 h-8 rounded-lg bg-dark-bg border border-dark-border flex items-center justify-center"><i class="fas fa-ambulance text-dark-danger text-sm"></i></div>
                    </div>
                    <div class="text-4xl font-bold <?= count($pendingAlerts) > 0 ? 'text-dark-danger' : 'text-white' ?> mb-2"><?= count($pendingAlerts) ?></div>
                    <div class="text-[11px] font-medium <?= count($pendingAlerts) > 0 ? 'text-dark-danger/80' : 'text-dark-text' ?>">
                        <?= count($pendingAlerts) > 0 ? 'Requires immediate action' : 'All sectors clear' ?>
                    </div>
                </div>
                
                <!-- System Status -->
                <div class="bg-dark-panel border border-dark-border rounded-xl p-6 relative overflow-hidden flex flex-col justify-between group hover:border-[#474761] transition">
                    <div>
                        <h3 class="text-[10px] text-dark-text uppercase font-bold tracking-widest mb-1">System Load</h3>
                        <div class="flex items-center gap-3 mt-4">
                            <div class="flex flex-col gap-1 w-full">
                                <span class="text-[10px] font-bold text-dark-text flex justify-between"><span>API Traffic</span><span class="text-white">45%</span></span>
                                <div class="w-full bg-dark-bg h-1 rounded-full"><div class="bg-blue-500 h-1 rounded-full w-[45%]"></div></div>
                            </div>
                        </div>
                        <div class="flex items-center gap-3 mt-4">
                            <div class="flex flex-col gap-1 w-full">
                                <span class="text-[10px] font-bold text-dark-text flex justify-between"><span>Database</span><span class="text-white">12%</span></span>
                                <div class="w-full bg-dark-bg h-1 rounded-full"><div class="bg-purple-500 h-1 rounded-full w-[12%]"></div></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <!-- Data Chart -->
                <div class="lg:col-span-2 bg-dark-panel border border-dark-border rounded-xl flex flex-col">
                    <div class="p-5 border-b border-dark-border flex justify-between items-center bg-dark-panel/50 rounded-t-xl">
                        <div class="flex items-center gap-3">
                            <div class="w-2 h-6 bg-blue-500 rounded-full"></div>
                            <h3 class="font-bold text-white text-sm tracking-wide">Facilities Traffic</h3>
                        </div>
                        <div class="flex bg-dark-bg p-1 rounded-lg border border-dark-border">
                            <button class="px-3 py-1 text-[10px] font-bold text-white bg-dark-card rounded shadow-sm">Today</button>
                            <button class="px-3 py-1 text-[10px] font-bold text-dark-text hover:text-white">Week</button>
                        </div>
                    </div>
                    <div class="p-6 flex-1 flex flex-col justify-end min-h-[300px] relative">
                        <!-- Horizontal grid lines -->
                        <div class="absolute inset-x-6 inset-y-6 flex flex-col justify-between pointer-events-none z-0">
                            <div class="border-b border-dark-border w-full flex-1"></div>
                            <div class="border-b border-dark-border w-full flex-1"></div>
                            <div class="border-b border-dark-border w-full flex-1"></div>
                            <div class="border-b border-dark-border w-full flex-1"></div>
                            <div class="border-b border-dark-border w-full flex-1"></div>
                        </div>
                        
                        <!-- Chart Lines (Simulated SVG) -->
                        <div class="absolute left-6 right-6 bottom-12 top-6 z-10">
                            <svg class="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                                <!-- Gradient fill -->
                                <defs>
                                    <linearGradient id="grad" x1="0" x2="0" y1="0" y2="1">
                                        <stop offset="0%" stop-color="rgba(59, 130, 246, 0.3)"/>
                                        <stop offset="100%" stop-color="rgba(59, 130, 246, 0)"/>
                                    </linearGradient>
                                </defs>
                                <path d="M0,100 L0,70 L10,50 L20,60 L30,30 L40,40 L50,20 L60,35 L70,10 L80,25 L90,15 L100,5 L100,100 Z" fill="url(#grad)"/>
                                <!-- Solid Line -->
                                <path d="M0,70 L10,50 L20,60 L30,30 L40,40 L50,20 L60,35 L70,10 L80,25 L90,15 L100,5" fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                                
                                <!-- Data points -->
                                <circle cx="50" cy="20" r="1.5" fill="#fff" stroke="#3b82f6" stroke-width="1"/>
                                <circle cx="70" cy="10" r="1.5" fill="#fff" stroke="#3b82f6" stroke-width="1"/>
                            </svg>
                        </div>
                        
                        <!-- X Axis -->
                        <div class="flex justify-between w-full mt-4 pt-2 text-[10px] font-bold text-dark-text/60 border-t border-dark-border z-10">
                            <span>08:00</span><span>10:00</span><span>12:00</span><span>14:00</span><span>16:00</span><span>18:00</span>
                        </div>
                    </div>
                </div>
                
                <!-- Mini Map -->
                <div class="bg-dark-panel border border-dark-border rounded-xl flex flex-col">
                    <div class="p-5 border-b border-dark-border flex justify-between items-center bg-dark-panel/50 rounded-t-xl">
                        <div class="flex items-center gap-3">
                            <div class="w-2 h-6 bg-purple-500 rounded-full"></div>
                            <h3 class="font-bold text-white text-sm tracking-wide">Facilities Map</h3>
                        </div>
                        <button class="text-dark-text hover:text-white"><i class="fas fa-expand-alt text-sm"></i></button>
                    </div>
                    <div class="p-4 flex-1">
                        <!-- Synthetic Track Map -->
                        <div class="w-full h-full bg-[#1e1e2d] rounded-lg relative overflow-hidden border border-dark-border min-h-[250px] shadow-inner">
                            <div class="absolute inset-0 opacity-20" style="background-image: 
                                linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px),
                                linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px);
                                background-size: 15px 15px;">
                            </div>
                            
                            <!-- Track outline mock -->
                            <div class="absolute inset-0 flex items-center justify-center p-8 opacity-40">
                                <svg viewBox="0 0 100 100" class="w-full h-full" preserveAspectRatio="xMidYMid meet">
                                    <path d="M 10 50 C 10 20, 40 10, 70 30 C 90 40, 90 60, 60 80 C 40 90, 10 80, 10 50 Z" fill="none" stroke="#a1a5b7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                                    <path d="M 10 50 C 10 20, 40 10, 70 30 C 90 40, 90 60, 60 80 C 40 90, 10 80, 10 50 Z" fill="none" stroke="black" stroke-width="1.5" stroke-dasharray="2,2" stroke-linecap="round" stroke-linejoin="round"/>
                                </svg>
                            </div>
                            
                            <!-- Facility points -->
                            <?php foreach(array_slice($pois, 0, 5) as $i => $poi): ?>
                                <div class="absolute w-2.5 h-2.5 <?= $poi['status']==='open'?'bg-green-500':'bg-dark-text' ?> rounded-full border-2 border-[#1e1e2d] shadow-[0_0_8px_rgba(0,0,0,0.5)]" style="top: <?= 30 + ($i*12) ?>%; left: <?= 20 + ($i*15) ?>%;"></div>
                            <?php endforeach; ?>
                        </div>
                    </div>
                </div>
            </div>

            <?php elseif ($tab === 'heatmap'): ?>
            <!-- ================= HEATMAP VIEW ================= -->
            <div class="h-full flex flex-col bg-dark-panel border border-dark-border rounded-xl overflow-hidden relative shadow-lg min-h-[600px] md:min-h-[700px]">
                
                <!-- Floating Left Panel -->
                <div class="absolute top-6 left-6 z-20 w-80 bg-dark-panel/90 backdrop-blur-xl border border-dark-border/80 p-6 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] flex flex-col gap-6">
                    <div>
                        <div class="flex items-center gap-3 mb-1">
                            <div class="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                                <i class="fas fa-layer-group text-blue-500 text-sm"></i>
                            </div>
                            <h3 class="font-bold text-white tracking-wide">Density Control</h3>
                        </div>
                        <p class="text-[10px] text-dark-text pl-11 uppercase font-bold tracking-widest">Live Heatmap Overlay</p>
                    </div>
                    
                    <div class="space-y-5">
                        <div class="group">
                            <div class="flex justify-between items-end mb-2 text-xs font-bold">
                                <span class="text-white">Main Grandstand</span>
                                <span class="text-dark-danger flex items-center"><span class="w-1.5 h-1.5 bg-dark-danger rounded-full mr-1.5 animate-pulse"></span> 98% FULL</span>
                            </div>
                            <div class="w-full bg-dark-bg rounded-full h-1.5"><div class="bg-gradient-to-r from-yellow-500 to-dark-danger h-1.5 rounded-full" style="width: 98%"></div></div>
                        </div>
                        <div class="group">
                            <div class="flex justify-between items-end mb-2 text-xs font-bold">
                                <span class="text-white">Fan Zone A</span>
                                <span class="text-yellow-500">65% CAP</span>
                            </div>
                            <div class="w-full bg-dark-bg rounded-full h-1.5"><div class="bg-gradient-to-r from-green-500 to-yellow-500 h-1.5 rounded-full" style="width: 65%"></div></div>
                        </div>
                        <div class="group">
                            <div class="flex justify-between items-end mb-2 text-xs font-bold">
                                <span class="text-white">Gate 3 Access</span>
                                <span class="text-green-500">20% LOW</span>
                            </div>
                            <div class="w-full bg-dark-bg rounded-full h-1.5"><div class="bg-green-500 h-1.5 rounded-full" style="width: 20%"></div></div>
                        </div>
                    </div>
                    
                    <div class="border-t border-dark-border/80 pt-5">
                        <h4 class="text-[10px] text-dark-text uppercase font-bold tracking-widest mb-3">Controls</h4>
                        <div class="flex items-center justify-between bg-dark-bg p-3 rounded-lg border border-dark-border">
                            <span class="text-xs font-bold text-white">Show Crowd Heatmap</span>
                            <div class="w-8 h-4 bg-blue-600 rounded-full relative cursor-pointer">
                                <div class="absolute right-0.5 top-0.5 w-3 h-3 bg-white rounded-full"></div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Fullscreen Synthetic Track Map -->
                <div class="absolute inset-0 bg-[#1A1A27] overflow-hidden">
                     <div class="absolute inset-0 opacity-[0.03]" style="background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(to right, #fff 1px, transparent 1px); background-size: 30px 30px;"></div>
                     
                     <!-- Track SVG -->
                     <svg class="absolute w-[140%] h-[140%] -top-[20%] -left-[10%] opacity-20 pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                        <path d="M 15 50 C 15 20, 50 10, 80 30 C 95 45, 95 65, 80 80 C 50 100, 15 90, 15 50 Z" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
                        <path d="M 20 50 C 20 25, 48 16, 75 35 C 88 48, 88 62, 75 75 C 48 93, 20 85, 20 50 Z" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="2,2"/>
                     </svg>
                     
                    <!-- Heatmap Blur Blobs -->
                    <div class="absolute top-[30%] left-[30%] w-[35rem] h-[35rem] rounded-full mix-blend-plus-lighter pointer-events-none opacity-80" style="background: radial-gradient(circle, rgba(241,65,108,0.9) 0%, rgba(234,179,8,0.7) 20%, rgba(59,130,246,0.4) 50%, transparent 70%); filter: blur(35px);"></div>
                    
                    <div class="absolute bottom-[10%] right-[10%] w-[25rem] h-[25rem] rounded-full mix-blend-plus-lighter pointer-events-none opacity-70" style="background: radial-gradient(circle, rgba(241,65,108,0.8) 0%, rgba(234,179,8,0.5) 25%, rgba(16,185,129,0.3) 55%, transparent 75%); filter: blur(25px);"></div>
                    <div class="absolute top-[60%] left-[60%] w-[20rem] h-[20rem] rounded-full mix-blend-plus-lighter pointer-events-none opacity-50" style="background: radial-gradient(circle, rgba(16,185,129,0.5) 0%, rgba(59,130,246,0.3) 40%, transparent 70%); filter: blur(20px);"></div>
                    
                    <!-- Floating Map Controls Right -->
                    <div class="absolute right-6 top-6 flex flex-col gap-2 z-20">
                        <button class="w-10 h-10 bg-dark-panel border border-dark-border rounded-lg text-dark-text hover:text-white hover:bg-[#323248] shadow-lg transition"><i class="fas fa-plus"></i></button>
                        <button class="w-10 h-10 bg-dark-panel border border-dark-border rounded-lg text-dark-text hover:text-white hover:bg-[#323248] shadow-lg transition"><i class="fas fa-minus"></i></button>
                        <button class="w-10 h-10 bg-dark-panel border border-dark-border rounded-lg text-dark-text hover:text-white hover:bg-[#323248] shadow-lg transition mt-2"><i class="fas fa-crosshairs"></i></button>
                    </div>
                    
                    <!-- Bottom Action Bar -->
                    <div class="absolute bottom-8 left-1/2 transform -translate-x-1/2 bg-dark-panel/90 backdrop-blur border border-dark-border rounded-xl p-2 flex items-center shadow-2xl z-20 gap-2">
                        <div class="px-4 border-r border-dark-border">
                            <span class="text-[10px] text-dark-text font-bold uppercase tracking-widest block">Sector 4</span>
                            <span class="text-white text-sm font-bold">CRITICAL DENSITY</span>
                        </div>
                        <a href="?tab=heatmap&broadcast_alert=1" class="bg-dark-danger hover:bg-red-500 text-white px-6 py-2.5 rounded-lg text-xs font-bold tracking-wide transition flex items-center shadow-[0_0_15px_rgba(241,65,108,0.4)]">
                            <i class="fas fa-broadcast-tower mr-2"></i> Broadcast Alert to App
                        </a>
                    </div>
                    
                    <?php if(isset($_GET['broadcast_alert'])): ?>
                    <!-- Success Toast -->
                    <div class="absolute top-6 left-1/2 transform -translate-x-1/2 bg-green-500/10 border border-green-500 text-green-400 px-6 py-3 rounded-xl font-bold text-sm shadow-2xl flex items-center z-50">
                        <i class="fas fa-check-circle mr-2 text-lg"></i> Push Notification sending to 15,402 users in Sector 4.
                    </div>
                    <?php endif; ?>
                </div>
            </div>

            <?php elseif ($tab === 'sos'): ?>
            <!-- ================= SOS RESPONSE VIEW ================= -->
            <div class="flex justify-between items-end mb-6">
                <div>
                    <h2 class="text-2xl font-bold text-white tracking-wide">SOS Response Unit</h2>
                    <p class="text-sm mt-1 text-dark-text">Handle and resolve app-initiated emergency broadcasts.</p>
                </div>
            </div>
            
            <div class="h-[calc(100vh-140px)] min-h-[600px] flex flex-col md:flex-row gap-6">
                <!-- LEFTPANE: Alert List -->
                <div class="w-full md:w-[350px] bg-dark-panel border border-dark-border rounded-xl flex flex-col overflow-hidden flex-shrink-0">
                    <div class="p-5 border-b border-dark-border bg-dark-panel flex justify-between items-center bg-gradient-to-r from-dark-panel to-dark-danger/5">
                        <div class="flex items-center gap-3">
                            <div class="w-2 h-6 bg-dark-danger rounded-full"></div>
                            <h3 class="font-bold text-white text-sm tracking-wide">Incident Queue</h3>
                        </div>
                        <span class="bg-dark-bg text-dark-text border border-dark-border text-xs px-2 py-0.5 rounded"><?= count($alerts) ?></span>
                    </div>
                    
                    <!-- Search -->
                    <div class="p-3 border-b border-dark-border bg-dark-bg">
                        <div class="relative">
                            <i class="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-text text-xs"></i>
                            <input type="text" placeholder="Search by ID or Location..." class="w-full bg-dark-panel border border-dark-border text-white text-xs rounded-lg py-2 pl-8 pr-4 outline-none focus:border-dark-danger">
                        </div>
                    </div>

                    <div class="flex-1 overflow-y-auto scrollbar-hide p-2 space-y-2">
                        <?php if(empty($alerts)): ?>
                            <div class="p-6 text-center text-dark-text border border-dashed border-dark-border rounded-lg m-2">
                                <i class="fas fa-check-circle text-4xl mb-3 opacity-30"></i>
                                <p class="text-xs font-bold uppercase tracking-widest">No Alerts</p>
                            </div>
                        <?php else: ?>
                            <?php foreach($alerts as $i => $alert): 
                                $isActive = $alert['status'] === 'pending';
                                $isSelected = $i === 0; // Simulate first item selected
                            ?>
                            <div class="p-4 border rounded-xl cursor-pointer transition-all <?= $isSelected ? ($isActive ? 'border-dark-danger bg-dark-danger/5' : 'border-dark-border bg-dark-card') : 'border-transparent hover:bg-dark-card/50' ?>">
                                <div class="flex justify-between items-start mb-2">
                                    <span class="px-2 py-0.5 rounded text-[10px] font-bold tracking-widest uppercase <?= $isActive ? 'bg-dark-danger/20 text-dark-danger' : 'bg-green-500/10 text-green-500' ?>">
                                        <?= $isActive ? 'ACTIVE' : 'RESOLVED' ?>
                                    </span>
                                    <span class="text-[10px] font-medium text-dark-text"><?= date('H:i', strtotime($alert['created_at'])) ?></span>
                                </div>
                                <h4 class="font-bold text-sm text-white mb-1"><?= htmlspecialchars($alert['type']) ?></h4>
                                <div class="text-xs text-dark-text mb-2 flex items-center">
                                    <i class="fas fa-map-marker-alt w-4 text-center mr-1"></i> <?= htmlspecialchars($alert['location']) ?>
                                </div>
                                <?php if($alert['details']): ?>
                                <p class="text-[11px] text-dark-text/70 line-clamp-1 italic text-ellipsis overflow-hidden">"<?= htmlspecialchars($alert['details']) ?>"</p>
                                <?php endif; ?>
                            </div>
                            <?php endforeach; ?>
                        <?php endif; ?>
                    </div>
                </div>
                
                <!-- RIGHTPANE: Detail & Map -->
                <div class="flex-1 flex flex-col gap-6 min-w-0">
                    <?php if(!empty($alerts)): $activeAlert = $alerts[0]; $isAlertActive = $activeAlert['status'] === 'pending'; ?>
                    
                    <!-- Alert Map -->
                    <div class="flex-1 bg-dark-bg border border-dark-border rounded-xl relative overflow-hidden min-h-[250px] shadow-inner">
                         <!-- Map base -->
                         <div class="absolute inset-0 bg-[#2b2b40]/50" style="background-image: 
                                linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
                                linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px);
                                background-size: 20px 20px;">
                         </div>
                         
                         <!-- Mock Location Marker -->
                         <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
                             <?php if($isAlertActive): ?>
                                <div class="w-32 h-32 bg-dark-danger rounded-full animate-ping absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-20 pointer-events-none"></div>
                             <?php endif; ?>
                             <div class="relative w-12 h-12 <?= $isAlertActive ? 'bg-dark-danger' : 'bg-dark-border text-dark-text' ?> text-white rounded-xl shadow-2xl flex items-center justify-center border-2 border-dark-bg rotate-45 transform transition-transform hover:scale-110 cursor-pointer">
                                <i class="fas fa-exclamation-triangle -rotate-45 text-lg drop-shadow-md"></i>
                             </div>
                             
                             <!-- Popup info -->
                             <div class="absolute top-full left-1/2 transform -translate-x-1/2 mt-4 bg-dark-panel border border-dark-border shadow-xl rounded-lg p-3 w-48 text-center pointer-events-none">
                                <div class="text-[10px] text-dark-text uppercase tracking-widest font-bold mb-1">Incoming Signal</div>
                                <div class="text-sm font-bold text-white"><?= htmlspecialchars($activeAlert['location']) ?></div>
                             </div>
                         </div>
                    </div>
                    
                    <!-- Operation Control / Chat -->
                    <div class="h-64 bg-dark-panel border border-dark-border rounded-xl flex flex-col overflow-hidden">
                         <div class="p-4 border-b border-dark-border bg-dark-card/30 flex justify-between items-center">
                             <div>
                                <?php if($isAlertActive): ?>
                                    <h3 class="text-dark-danger font-bold text-sm tracking-wide uppercase flex items-center">
                                        <i class="fas fa-circle text-[8px] animate-pulse mr-2"></i> EMERGENCY PROTOCOL ACTIVE
                                    </h3>
                                <?php else: ?>
                                    <h3 class="text-dark-text font-bold text-sm tracking-wide uppercase"><i class="fas fa-check-circle mr-2"></i> Incident Resolved</h3>
                                <?php endif; ?>
                             </div>
                             <div class="text-xs font-bold text-dark-text bg-dark-bg px-2 py-1 rounded border border-dark-border">
                                ID: #<?= str_pad($activeAlert['id'], 5, '0', STR_PAD_LEFT) ?>
                             </div>
                         </div>
                         
                         <!-- Mock Chat Interface -->
                         <div class="flex-1 p-5 overflow-y-auto space-y-4">
                             <!-- Automated system message -->
                             <div class="flex border-l-2 border-orange-500 pl-4 py-1">
                                 <div>
                                     <div class="text-[10px] text-dark-text font-bold uppercase tracking-widest mb-1 flex items-center">
                                         <i class="fas fa-robot mr-1.5 opacity-70"></i> System Dispatch
                                     </div>
                                     <div class="text-sm text-white">Security and medical units have received the coordinates for <span class="text-orange-400 font-bold"><?= htmlspecialchars($activeAlert['location']) ?></span>.</div>
                                 </div>
                             </div>
                             
                             <!-- User detail if provided -->
                             <?php if($activeAlert['details']): ?>
                             <div class="flex border-l-2 border-dark-danger pl-4 py-1">
                                 <div>
                                     <div class="text-[10px] text-dark-text font-bold uppercase tracking-widest mb-1 flex items-center">
                                         <i class="fas fa-mobile-alt mr-1.5 opacity-70"></i> User Device
                                     </div>
                                     <div class="text-sm text-white italic">"<?= htmlspecialchars($activeAlert['details']) ?>"</div>
                                 </div>
                             </div>
                             <?php endif; ?>
                         </div>
                         
                         <!-- Actions -->
                         <div class="p-4 border-t border-dark-border bg-dark-bg flex gap-3">
                             <input type="text" placeholder="Type message to field operators..." class="flex-1 bg-dark-panel border border-dark-border text-white px-4 rounded-lg text-sm outline-none focus:border-dark-danger transition" disabled>
                             <?php if($isAlertActive): ?>
                                 <a href="?tab=sos&resolve_sos=<?= $activeAlert['id'] ?>" class="bg-green-600/10 border border-green-600/30 text-green-500 hover:bg-green-600 hover:text-white px-6 py-2.5 rounded-lg text-xs font-bold tracking-widest uppercase transition flex items-center justify-center whitespace-nowrap">
                                     <i class="fas fa-check mr-2"></i> Mark Resolved
                                 </a>
                             <?php endif; ?>
                         </div>
                    </div>
                    
                    <?php else: ?>
                    <div class="flex-1 border border-dashed border-dark-border rounded-xl flex items-center justify-center text-dark-text">
                        <p class="font-bold tracking-widest uppercase text-sm opacity-50">Select an alert from the queue</p>
                    </div>
                    <?php endif; ?>
                </div>
            </div>

            <?php elseif ($tab === 'pois'): ?>
            <!-- ================= POIs VIEW ================= -->
            <div class="flex justify-between items-end mb-6">
                <div>
                    <h2 class="text-2xl font-bold text-white tracking-wide">Facilities Editor</h2>
                    <p class="text-sm mt-1 text-dark-text">Manage points of interest displayed on the consumer app live map.</p>
                </div>
                <button onclick="newPoi()" class="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-lg text-xs font-bold tracking-wide transition shadow-lg shadow-blue-500/20">
                    <i class="fas fa-plus mr-2"></i> CREATE NEW
                </button>
            </div>
            
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                <!-- Table -->
                <div class="lg:col-span-2 bg-dark-panel border border-dark-border rounded-xl flex flex-col shadow-lg overflow-hidden">
                    <div class="p-5 border-b border-dark-border bg-dark-card/30 flex justify-between items-center">
                        <div class="flex items-center gap-3">
                            <div class="w-2 h-6 bg-blue-500 rounded-full"></div>
                            <h3 class="font-bold text-white text-sm tracking-wide">Database Records</h3>
                        </div>
                        <span class="text-xs font-bold bg-dark-bg text-dark-text border border-dark-border px-3 py-1 rounded-full"><?= count($pois) ?> Items</span>
                    </div>
                    
                    <div class="overflow-x-auto flex-1">
                        <table class="w-full text-left text-sm whitespace-nowrap">
                            <thead class="bg-dark-bg sticky top-0 z-10">
                                <tr>
                                    <th class="py-3 px-5 text-[10px] font-bold text-dark-text uppercase tracking-widest border-b border-dark-border">Name</th>
                                    <th class="py-3 px-5 text-[10px] font-bold text-dark-text uppercase tracking-widest border-b border-dark-border">Category</th>
                                    <th class="py-3 px-5 text-[10px] font-bold text-dark-text uppercase tracking-widest border-b border-dark-border">Status</th>
                                    <th class="py-3 px-5 text-[10px] font-bold text-dark-text uppercase tracking-widest border-b border-dark-border text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-dark-border">
                                <?php foreach($pois as $poi): ?>
                                <tr class="hover:bg-dark-card/50 transition group">
                                    <td class="py-3 px-5 font-bold text-white flex items-center">
                                        <div class="w-8 h-8 rounded bg-dark-bg border border-dark-border flex items-center justify-center mr-3 text-lg">
                                            <?= htmlspecialchars($poi['emoji'] ?: '📍') ?>
                                        </div>
                                        <?= htmlspecialchars($poi['name']) ?>
                                    </td>
                                    <td class="py-3 px-5">
                                        <span class="text-xs font-medium text-dark-text bg-dark-bg border border-dark-border px-2.5 py-1 rounded capitalize">
                                            <?= htmlspecialchars($poi['cat']) ?>
                                        </span>
                                    </td>
                                    <td class="py-3 px-5">
                                        <div class="flex items-center">
                                            <span class="w-2 h-2 rounded-full mr-2 <?= $poi['status']==='open'?'bg-green-500':'bg-dark-text' ?>"></span>
                                            <span class="text-xs font-bold text-white uppercase tracking-wider"><?= $poi['status'] ?></span>
                                        </div>
                                    </td>
                                    <td class="py-3 px-5 text-right space-x-2">
                                        <button type="button" onclick='editPoi(<?= json_encode($poi) ?>)' class="w-8 h-8 rounded bg-dark-bg border border-dark-border text-dark-text hover:text-blue-400 hover:border-blue-400/50 transition">
                                            <i class="fas fa-pen text-xs"></i>
                                        </button>
                                        <a href="?tab=pois&delete_poi=<?= urlencode($poi['id']) ?>" onclick="return confirm('Permanently delete this facility?')" class="inline-flex items-center justify-center w-8 h-8 rounded bg-dark-bg border border-dark-border text-dark-text hover:text-dark-danger hover:border-dark-danger/50 transition">
                                            <i class="fas fa-trash text-xs"></i>
                                        </a>
                                    </td>
                                </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                </div>
                
                <!-- Form Sidebar -->
                <div class="bg-dark-panel border border-dark-border rounded-xl flex flex-col shadow-lg sticky top-6 h-[calc(100vh-140px)] min-h-[600px]">
                    <div class="p-5 border-b border-dark-border bg-dark-panel rounded-t-xl flex justify-between items-center">
                        <h3 class="font-bold text-white text-sm tracking-wide" id="form_title">Edit Property</h3>
                        <button type="button" onclick="newPoi()" class="text-dark-text hover:text-white text-xs underline">Clear</button>
                    </div>
                    
                    <div class="flex-1 p-5 overflow-y-auto scrollbar-hide">
                        <form id="poi_form" method="POST" class="space-y-4">
                            <input type="hidden" name="id" id="poi_form_id">
                            
                            <!-- Basic Info -->
                            <div class="bg-dark-bg p-4 rounded-lg border border-dark-border space-y-4">
                                <h4 class="text-[10px] text-dark-text uppercase tracking-widest font-bold border-b border-dark-border pb-2 mb-3">Core Identity</h4>
                                <div>
                                    <label class="form-label">Short Name</label>
                                    <input type="text" name="name" id="poi_form_name" required class="input-field" placeholder="e.g. Tribuna G">
                                </div>
                                <div>
                                    <label class="form-label">Category</label>
                                    <div class="relative">
                                        <select name="cat" id="poi_form_cat" required class="input-field appearance-none cursor-pointer">
                                            <option value="accés">Access Gate</option>
                                            <option value="parking">Parking</option>
                                            <option value="tribuna">Grandstand</option>
                                            <option value="menjar">Food & Beverage</option>
                                            <option value="servei">Services (WC)</option>
                                            <option value="transport">Transport</option>
                                            <option value="experiència">Experience</option>
                                        </select>
                                        <i class="fas fa-chevron-down absolute right-4 top-1/2 transform -translate-y-1/2 text-dark-text pointer-events-none text-xs"></i>
                                    </div>
                                </div>
                                <div class="grid grid-cols-2 gap-3">
                                    <div>
                                        <label class="form-label">Status</label>
                                        <div class="relative">
                                            <select name="status" id="poi_form_status" class="input-field appearance-none cursor-pointer font-bold">
                                                <option value="open">OPEN</option>
                                                <option value="closed">CLOSED</option>
                                            </select>
                                            <i class="fas fa-chevron-down absolute right-3 top-1/2 transform -translate-y-1/2 text-dark-text pointer-events-none text-[10px]"></i>
                                        </div>
                                    </div>
                                    <div>
                                        <label class="form-label">Emoji Icon</label>
                                        <input type="text" name="emoji" id="poi_form_emoji" class="input-field text-center font-bold" placeholder="🍔">
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Spatial Info -->
                            <div class="bg-dark-bg p-4 rounded-lg border border-dark-border space-y-4">
                                <h4 class="text-[10px] text-dark-text uppercase tracking-widest font-bold border-b border-dark-border pb-2 mb-3">Map Coordinates</h4>
                                <div class="grid grid-cols-2 gap-3">
                                    <div>
                                        <label class="form-label">Latitude</label>
                                        <input type="number" step="any" name="lat" id="poi_form_lat" required class="input-field font-mono text-xs">
                                    </div>
                                    <div>
                                        <label class="form-label">Longitude</label>
                                        <input type="number" step="any" name="lng" id="poi_form_lng" required class="input-field font-mono text-xs">
                                    </div>
                                </div>
                            </div>
                            
                            <div class="pt-2 pb-4">
                                <button type="submit" name="save_poi" value="1" class="w-full bg-blue-600 hover:bg-blue-500 text-white py-3.5 rounded-lg text-sm font-bold tracking-wide transition shadow-lg shadow-blue-500/20 flex items-center justify-center">
                                    <i class="fas fa-save mr-2"></i> SAVE RECORD
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
            
            <script>
            function editPoi(poi) {
                document.getElementById('form_title').innerText = 'Edit ' + poi.name;
                document.getElementById('poi_form_id').value = poi.id;
                document.getElementById('poi_form_name').value = poi.name;
                document.getElementById('poi_form_cat').value = poi.cat;
                document.getElementById('poi_form_lat').value = poi.lat;
                document.getElementById('poi_form_lng').value = poi.lng;
                document.getElementById('poi_form_emoji').value = poi.emoji || '';
                document.getElementById('poi_form_status').value = poi.status || 'open';
                
                // Scroll specifically if mobile
                if(window.innerWidth < 1024) {
                    document.getElementById('poi_form').scrollIntoView({behavior: 'smooth'});
                }
            }
            function newPoi() {
                document.getElementById('form_title').innerText = 'Create New Facility';
                document.getElementById('poi_form').reset();
                document.getElementById('poi_form_id').value = '';
                document.getElementById('poi_form_status').value = 'open';
            }
            </script>
            <?php endif; ?>
            
        </main>
    </div>
</body>
</html>
