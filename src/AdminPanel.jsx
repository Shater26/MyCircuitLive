import React, { useState, useEffect } from 'react';
import { Layers, PieChart, ShieldAlert, Map as MapIcon, Users, Search, Bell, TrendingUp, Clock, TrafficCone, Radio, CheckCircle, Crosshair, Plus, Minus, Power, Smartphone, BotMessageSquare, Save, Edit3, MapPin, Grid, ToggleRight, ToggleLeft, AlertTriangle, X, Edit, Download, Sun, Moon, Locate } from 'lucide-react';
import Map, { Marker, Source, Layer, useControl } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import { NavCircuitIcon } from './NavCircuitIcon';
import { POIS } from './data/pois';

const MAPBOX_TOKEN = 'pk.eyJ1IjoiZmFvbnNvNTYiLCJhIjoiY21tbnBpeGdyMDZkcTJycjh3eXF3MXQzcyJ9.AiCAGvSpelj_bbZzyOQ2Kw';

const MAPBOX_STYLES = {
  normal_dia:    'mapbox://styles/mapbox/streets-v12',
  normal_noche:  'mapbox://styles/mapbox/dark-v11',
  satellite_dia:   'mapbox://styles/mapbox/satellite-streets-v12',
  satellite_noche: 'mapbox://styles/mapbox/satellite-streets-v12',
};

// Custom DrawControl for react-map-gl integration
function DrawControl(props) {
  useControl(
    () => new MapboxDraw(props),
    ({map}) => {
      map.on('draw.create', props.onUpdate);
      map.on('draw.update', props.onUpdate);
      map.on('draw.delete', props.onUpdate);
      map.on('draw.selectionchange', props.onSelectionChange);
    },
    ({map}) => {
      map.off('draw.create', props.onUpdate);
      map.off('draw.update', props.onUpdate);
      map.off('draw.delete', props.onUpdate);
      map.off('draw.selectionchange', props.onSelectionChange);
    },
    {
      position: props.position
    }
  );

  return null;
}

export default function AdminPanel({ onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  
  // Day Type State
  const [tipoDia, setTipoDia] = useState('F1_DIA3');
  const [searchQuery, setSearchQuery] = useState('');

  const CATEGORIES = [
    { key: 'tribuna', icon: '🏟️', label: 'Tribunas' },
    { key: 'menjar', icon: '🍽️', label: 'Comida' },
    { key: 'visita', icon: '🏛️', label: 'Punts de visita' },
    { key: 'servei', icon: '🚻', label: 'WC' },
    { key: 'transport', icon: '🚆', label: 'Transporte' },
    { key: 'parking', icon: '🅿️', label: 'Parking' },
    { key: 'accés', icon: '🚪', label: 'Accesos' },
    { key: 'experiència', icon: '🎯', label: 'Experiencias' },
    { key: 'store', icon: '🛍️', label: 'Tiendas' },
  ];
  
  // Real-time clock Europe/Madrid
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const madridFormatter = new Intl.DateTimeFormat('es-ES', { 
    timeZone: 'Europe/Madrid',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
  const madridTimeStr = madridFormatter.format(currentTime);
  const timeParts = madridTimeStr.split(':');

  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem('admin_auth') === 'true');
  const [currentUserRole, setCurrentUserRole] = useState(() => localStorage.getItem('admin_role') || 'visualizador');
  const [currentUserName, setCurrentUserName] = useState(() => localStorage.getItem('admin_name') || 'Invitado');
  
  // Login Form
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [users, setUsers] = useState([]);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [showMasterErrorModal, setShowMasterErrorModal] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', lastname: '', username: '', role: 'visualizador', password: '' });

  // Fetch users continuously (or on mount)
  const fetchUsers = () => {
    fetch('/api/users.php')
      .then(res => res.json())
      .then(data => {
         if (!data.error) setUsers(data);
      })
      .catch(console.error);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = (e) => {
    e.preventDefault();
    const email = `${newUser.username}@mycircuitlive.ct.ws`;
    const fullName = `${newUser.name} ${newUser.lastname}`.trim();
    
    const method = editingUserId ? 'PUT' : 'POST';
    const payload = { name: fullName, email, role: newUser.role, password: newUser.password };
    if (editingUserId) payload.id = editingUserId;
    fetch(editingUserId ? `/api/users.php?id=${editingUserId}` : '/api/users.php', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        if (data.success || !data.error) {
           setIsUserModalOpen(false);
           setEditingUserId(null);
           setNewUser({ name: '', lastname: '', username: '', role: 'visualizador', password: '' });
           fetchUsers();
        } else {
           alert(data.error || "Error guardando usuario");
        }
    });
  };

  const openEditModal = (user) => {
     const names = user.name.split(' ');
     const lastname = names.slice(1).join(' ');
     const name = names[0];
     const username = user.email.split('@')[0];
     
     setNewUser({ name, lastname, username, role: user.role, password: '' });
     setEditingUserId(user.id);
     setIsUserModalOpen(true);
  };

  const handleDeleteUser = (id) => {
    if (id === "1" || id === 1) {
       setShowMasterErrorModal(true);
       return;
    }

    if (confirm('¿Seguro que quieres eliminar este usuario permanentemente?')) {
        fetch(`/api/users.php?id=${id}`, { method: 'DELETE' })
          .then(res => res.json())
          .then(data => {
             if (data.success) fetchUsers();
             else alert(data.error);
          });
     }
  };

  // Map & POI State
  const [adminPois, setAdminPois] = useState([]);
  const [adminPaths, setAdminPaths] = useState({ type: 'FeatureCollection', features: [] });
  const [selectedPathId, setSelectedPathId] = useState(null);
  
  useEffect(() => {
    // Fetch POIs
    fetch('/api/pois.php')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setAdminPois(data);
        } else {
          setAdminPois(POIS);
        }
      })
      .catch(() => setAdminPois(POIS));

    // Fetch Paths
    fetch('/api/paths.php')
      .then(res => res.json())
      .then(data => {
        if (data && data.type === 'FeatureCollection') {
          setAdminPaths(data);
        }
      })
      .catch(console.error);
  }, []);
  const [heatMapActive, setHeatMapActive] = useState(false);
  const [editModeActive, setEditModeActive] = useState(false);
  const [selectedPoiId, setSelectedPoiId] = useState(null);
  const [poiSidebarTab, setPoiSidebarTab] = useState('pois'); // 'pois' or 'saves'
  const [savedLayouts, setSavedLayouts] = useState(() => {
     const saves = localStorage.getItem('admin_poi_saves');
     return saves ? JSON.parse(saves) : [];
  });
  
  // Map Settings states (Synced with user app)
  const [mapType, setMapType] = useState('normal'); // 'normal' | 'satellite'
  const [mapBrightness, setMapBrightness] = useState('noche'); // 'dia' | 'noche'
  const [map3D, setMap3D] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  
  const mapRef = React.useRef(null);
  const poiRefs = React.useRef({});
  
  const saveLayout = () => {
     fetch('/api/pois.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminPois)
     })
     .then(res => res.json())
     .then(data => {
        if (data.success) {
           alert('Distribución de POIs guardada en el servidor.');
        } else {
           alert('Error al guardar: ' + (data.error || 'Error desconocido'));
        }
     })
     .catch(err => {
        console.error(err);
        alert('Error de conexión al guardar.');
     });
  };

  const savePaths = () => {
     fetch('/api/paths.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminPaths)
     })
     .then(res => res.json())
     .then(data => {
        if (data.success) alert('Red de caminos guardada en el servidor.');
        else alert('Error: ' + data.error);
     })
     .catch(err => {
        console.error(err);
        alert('Error de conexión al guardar caminos.');
     });
  };

  const togglePathWalkability = () => {
    if (!selectedPathId) return;
    const newFeatures = adminPaths.features.map(f => {
      if (f.id === selectedPathId) {
        return { ...f, properties: { ...f.properties, walkable: !f.properties.walkable } };
      }
      return f;
    });
    setAdminPaths({ ...adminPaths, features: newFeatures });
  };

  const handleImportCSV = () => {
     const input = document.createElement('input');
     input.type = 'file';
     input.accept = '.csv, .tsv';
     input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
           const text = event.target.result;
           const lines = text.split('\n');
           const newPois = [];
           for (let i = 1; i < lines.length; i++) {
              const line = lines[i].trim();
              if (!line) continue;
              const separator = line.includes('\t') ? '\t' : (line.includes(';') ? ';' : ',');
              const parts = line.split(separator);
              if (parts.length >= 4) {
                 const catStr = parts[1].toLowerCase().trim();
                 const catNorm = catStr.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                 const categoryColors = {
                    'tribuna': '#ef4444',
                    'servei': '#6b7280',
                    'parking': '#3b82f6',
                    'acces': '#6b7280',
                    'menjar': '#f5a623',
                    'store': '#7c3aed',
                    'transport': '#0078be',
                    'experiencia': '#8b5cf6'
                 };
                 newPois.push({
                    id: 'imported_' + Date.now() + '_' + i,
                    name: parts[0].trim(),
                    cat: parts[1].toLowerCase().trim(),
                    lat: parseFloat(parts[2].trim().replace(',', '.')),
                    lng: parseFloat(parts[3].trim().replace(',', '.')),
                    emoji: '📍',
                    color: categoryColors[catNorm] || '#e10600',
                    status: 'open'
                 });
              }
           }
           if (newPois.length > 0) {
              if (window.confirm('Se han encontrado ' + newPois.length + ' ubicaciones. ¿Deseas reemplazar todos los POIs actuales con estos nuevos?')) {
                 setAdminPois(newPois);
                 alert('Importación completada con éxito.');
              }
           } else {
              alert('No se han encontrado datos válidos. Asegúrese de que tenga las columnas: Nombre, Tipo, Lat, Lng');
           }
        };
        reader.readAsText(file);
     };
     input.click();
  };

  const handleExportCSV = () => {
    if (adminPois.length === 0) {
      alert("No hay ubicaciones para exportar.");
      return;
    }
    const headers = ["Nombre", "Tipo", "Lat", "Lng"];
    const rows = adminPois.map(poi => [
      poi.name,
      poi.cat,
      poi.lat,
      poi.lng
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(";")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `exportacion_pois_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle real logout
  const handleRealLogout = () => {
     localStorage.setItem('admin_auth', 'false');
     localStorage.removeItem('admin_role');
     localStorage.removeItem('admin_name');
     setIsAuthenticated(false);
     onLogout();
  };

  // SVG icon path resolver
  const resolveIconSrc = (poi) => {
    const overrides = { rodalies: 'rodaliesrenfe', bus_e26: 'sagales', 'experiència': 'experience' };
    const name = overrides[poi?.id] || overrides[poi?.cat] || poi?.cat;
    return `/poi-icons/${name}.svg?v=1.0.2`;
  };

  const PoiIcon = ({ poi, cat, emoji, size = 16 }) => {
    const [useSvg, setUseSvg] = useState(true);
    const effectiveCat = cat || poi?.cat;
    const src = resolveIconSrc(poi || { cat: effectiveCat });
    
    if (useSvg && effectiveCat) {
      return (
        <div className="flex-shrink-0 flex items-center justify-center bg-white/5 rounded-lg border border-white/5 overflow-hidden" 
             style={{ width: size + 8, height: size + 8 }}>
          <img 
            src={src} 
            width={size} 
            height={size} 
            alt={effectiveCat} 
            onError={() => setUseSvg(false)} 
            className="w-full h-full object-contain p-1" 
          />
        </div>
      );
    }
    return (
      <div className="flex-shrink-0 flex items-center justify-center bg-white/5 rounded-lg border border-white/5 overflow-hidden" 
           style={{ width: size + 8, height: size + 8 }}>
        <span style={{ fontSize: size - 4 }}>{emoji || poi?.emoji || '📍'}</span>
      </div>
    );
  };

  const pendingAlerts = [
    { id: 1, type: 'SOS Crítico', location: 'Tribuna A, Sector 4', details: 'Usuario reporta síntomas de golpe de calor', time: 'Hace 2m', color: 'red' },
    { id: 2, type: 'Congestión', location: 'Puerta 12', details: 'Capacidad excede 95%. Sugiere redirigir', time: 'Hace 8m', color: 'orange' },
    { id: 3, type: 'SOS Crítico', location: 'Zona Merchandising 3', details: 'Niño perdido reportado', time: 'Hace 22m', color: 'red' }
  ];

  // LOGIN SCREEN
  if (!isAuthenticated) {
     return (
        <div className="bg-[#131620] text-[#a1a5b7] font-sans h-screen flex flex-col items-center justify-center relative overflow-hidden">
           {/* Background decorative elements */}
           <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#e10600] rounded-full mix-blend-multiply filter blur-[150px] opacity-20"></div>
           <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#e10600] rounded-full mix-blend-multiply filter blur-[150px] opacity-10"></div>

           <div className="absolute top-8 left-8">
              <img src="/logocircuit.svg" alt="Circuit Logo" className="h-10 sm:h-12 w-auto" onError={(e) => {
                 e.target.style.display = 'none';
                 e.target.parentNode.innerHTML = '<span class="text-white font-black italic text-xl tracking-tighter">CIRCUIT<span class="text-[#e10600]">CATALUNYA</span></span>';
              }} />
           </div>
           
           <div className="bg-[#1b1b29] w-[90%] max-w-md p-8 sm:p-10 rounded-2xl shadow-2xl border border-[#2B2B40] relative z-10 flex flex-col">
              <div className="mb-8 text-center">
                 <h2 className="text-white font-black text-3xl mb-2">Acceso Admin</h2>
                 <p className="text-[#a1a5b7] text-sm font-medium">Inicie sesión con sus credenciales corporativas</p>
              </div>
              
              <form onSubmit={e => {
                 e.preventDefault();
                 setIsLoggingIn(true);
                 setLoginError('');
                 const email = `${loginForm.username}@mycircuitlive.ct.ws`;
                 fetch('/api/auth.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password: loginForm.password })
                 })
                 .then(res => res.json())
                 .then(data => {
                    setIsLoggingIn(false);
                    if (data.success) {
                       localStorage.setItem('admin_auth', 'true');
                       localStorage.setItem('admin_role', data.user.role);
                       localStorage.setItem('admin_name', data.user.name);
                       setCurrentUserRole(data.user.role);
                       setCurrentUserName(data.user.name);
                       setIsAuthenticated(true);
                    } else {
                       setLoginError(data.error || 'Credenciales inválidas');
                    }
                 })
                  .catch(err => {
                     setIsLoggingIn(false);
                     if (import.meta.env.DEV) {
                        console.log("MODO DESARROLLO: Bypass de login activado.");
                        localStorage.setItem('admin_auth', 'true');
                        localStorage.setItem('admin_role', 'master');
                        localStorage.setItem('admin_name', 'Fernando (Dev)');
                        setCurrentUserRole('master');
                        setCurrentUserName('Fernando (Dev)');
                        setIsAuthenticated(true);
                     } else {
                        setLoginError('Error de red. Asegúrate de compilar y subir a pro.');
                     }
                  });
              }} className="space-y-5 flex-1">
                 <div>
                    <label className="block text-[#a1a5b7] text-xs font-bold mb-2 uppercase tracking-wider">Usuario</label>
                    <div className="flex rounded-lg overflow-hidden border border-[#323248] focus-within:border-[#e10600] transition-colors bg-[#131620]">
                       <input 
                         required 
                         type="text" 
                         value={loginForm.username} 
                         onChange={e => setLoginForm({...loginForm, username: e.target.value.toLowerCase().replace(/\s+/g, '')})} 
                         className="w-full bg-transparent text-white px-4 py-3 outline-none font-medium placeholder-[#5e6278] text-sm" 
                         placeholder="user173"
                       />
                       <div className="bg-[#323248] text-[#a1a5b7] text-xs px-3 py-3 flex items-center font-semibold border-l border-[#2B2B40] whitespace-nowrap">
                          @mycircuitlive.ct.ws
                       </div>
                    </div>
                 </div>
                 
                 <div>
                    <label className="block text-[#a1a5b7] text-xs font-bold mb-2 uppercase tracking-wider">Contraseña</label>
                    <input 
                      required 
                      type="password" 
                      value={loginForm.password} 
                      onChange={e => setLoginForm({...loginForm, password: e.target.value})} 
                      className="w-full bg-[#131620] text-white border border-[#323248] rounded-lg px-4 py-3 outline-none font-medium placeholder-[#5e6278] text-sm focus:border-[#e10600] transition-colors" 
                      placeholder="••••••••"
                    />
                 </div>
                 
                 {loginError && (
                     <div className="bg-red-500/10 border border-red-500/50 text-red-500 rounded-lg p-3 text-sm font-medium text-center flex items-center justify-center space-x-2">
                         <AlertTriangle size={16} />
                         <span>{loginError}</span>
                     </div>
                 )}
                 
                 <div className="pt-2">
                     <button 
                         type="submit" 
                         disabled={isLoggingIn} 
                         className="w-full bg-[#e10600] hover:bg-[#c20500] text-white font-bold py-3.5 rounded-lg transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                     >
                         {isLoggingIn ? (
                             <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                         ) : (
                             <span>Ingresar al Panel</span>
                         )}
                     </button>
                 </div>
              </form>
           </div>
           
           <div className="absolute bottom-6 text-[#5e6278] text-xs font-medium">
              A-GPL 3.0 ITICBCN - Fernando Afonso
           </div>
        </div>
     );
  }

  return (
    <div className="bg-[#131620] text-[#a1a5b7] font-sans h-screen flex overflow-hidden">
      
      {/* SIDEBAR */}
      <aside className="w-64 bg-[#1e1e2d] border-r border-[#323248] flex-shrink-0 flex flex-col hidden lg:flex relative z-20">
        <div className="h-16 flex items-center px-6 border-b border-[#323248] bg-[#1e1e2d]">
          <div className="w-8 h-8 mr-3 flex items-center justify-center">
            <span className="w-8 h-8 rounded-lg bg-[#e10600] flex items-center justify-center shadow-[0_0_15px_rgba(225,6,0,0.4)]">
               <NavCircuitIcon className="w-5 h-5 text-white" />
            </span>
          </div>
          <h1 className="text-lg font-black text-white tracking-widest leading-none">
             CIRCUIT<br/><span className="text-[#e10600] text-sm tracking-widest">CATALUNYA</span>
          </h1>
        </div>
        
        <div className="flex-1 overflow-y-auto py-6">
          <button onClick={() => setActiveTab('overview')} className={`w-full text-left flex items-center px-6 py-3.5 text-sm font-medium transition-all duration-200 border-l-4 ${activeTab === 'overview' ? 'text-white bg-[#2b2b40]/50 border-[#e10600]' : 'border-transparent hover:text-white hover:bg-[#2b2b40]/30'}`}>
            <PieChart size={18} className="mr-3 opacity-70" /> Resumen
          </button>
          <button onClick={() => setActiveTab('map')} className={`w-full text-left flex items-center px-6 py-3.5 text-sm font-medium transition-all duration-200 border-l-4 ${activeTab === 'map' ? 'text-white bg-[#2b2b40]/50 border-[#e10600]' : 'border-transparent hover:text-white hover:bg-[#2b2b40]/30'}`}>
            <MapIcon size={18} className="mr-3 opacity-70" /> Mapa
          </button>
          <button onClick={() => setActiveTab('sos')} className={`w-full text-left flex items-center px-6 py-3.5 text-sm font-medium transition-all duration-200 border-l-4 ${activeTab === 'sos' ? 'text-white bg-[#2b2b40]/50 border-[#e10600]' : 'border-transparent hover:text-white hover:bg-[#2b2b40]/30'}`}>
            <ShieldAlert size={18} className="mr-3 opacity-70" /> Central SOS
            <span className="ml-auto bg-[#e10600] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-[0_0_8px_rgba(225,6,0,0.4)] animate-pulse">3</span>
          </button>

          {(currentUserRole === 'master' || currentUserRole === 'admin') && (
             <button onClick={() => setActiveTab('users')} className={`w-full text-left flex items-center px-6 py-3.5 text-sm font-medium transition-all duration-200 border-l-4 ${activeTab === 'users' ? 'text-white bg-[#2b2b40]/50 border-[#e10600]' : 'border-transparent hover:text-white hover:bg-[#2b2b40]/30'}`}>
               <Users size={18} className="mr-3 opacity-70" /> Administración de Usuarios
             </button>
          )}

          <button onClick={() => setActiveTab('settings')} className={`w-full text-left flex items-center px-6 py-3.5 text-sm font-medium transition-all duration-200 border-l-4 ${activeTab === 'settings' ? 'text-white bg-[#2b2b40]/50 border-[#e10600]' : 'border-transparent hover:text-white hover:bg-[#2b2b40]/30 mt-4'}`}>
            <Grid size={18} className="mr-3 opacity-70" /> Configuración
          </button>
        </div>
        
        <div className="p-4 border-t border-[#323248] bg-[#1e1e2d]">
          <div className="flex items-center">
            <div className="w-9 h-9 rounded-full bg-[#2b2b40] flex items-center justify-center text-white font-bold text-sm ring-1 ring-[#323248]">
              A
            </div>
            <div className="ml-3">
              <p className="text-xs text-white font-bold leading-tight">{currentUserName}</p>
              <p className="text-[10px] mt-0.5 uppercase text-[#e10600] font-bold">{currentUserRole}</p>
            </div>
            <button onClick={handleRealLogout} className="ml-auto w-8 h-8 rounded-lg bg-[#131620] border border-[#323248] flex items-center justify-center hover:text-[#e10600] transition">
              <Power size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* CONTENT BLOCK */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#131620] relative overflow-hidden">
        
        {/* TOPBAR */}
        <header className="h-16 bg-[#1e1e2d] border-b border-[#323248] flex items-center justify-between px-6 flex-shrink-0 z-10 w-full relative">
          <div className="flex items-center flex-1">
            <div className="relative w-64 mr-6">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a1a5b7]/50" />
              <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Buscar parámetros, ubicaciones, usuarios..." className="bg-[#131620] border border-[#323248] text-xs text-white px-3 py-1.5 pl-8 rounded-md outline-none focus:border-[#e10600] w-full" />
            </div>
            
            <span className="bg-[#e10600]/10 text-[#e10600] text-[9px] font-bold px-2 py-0.5 rounded tracking-widest flex items-center shadow-[0_0_10px_rgba(225,6,0,0.2)]">
              <span className="w-1.5 h-1.5 bg-[#e10600] rounded-full mr-1.5 animate-pulse"></span> LIVE
            </span>
          </div>

          <div className="hidden xl:flex mx-auto absolute left-1/2 -translate-x-1/2 flex-col items-center">
             <select value={tipoDia} onChange={e => setTipoDia(e.target.value)} className="bg-[#1e1e2d] border border-[#323248] text-white text-[11px] font-bold tracking-widest uppercase rounded px-4 py-1.5 outline-none focus:border-[#e10600] cursor-pointer appearance-none text-center shadow">
               <option value="NORMAL">DÍA NORMAL</option>
               <option value="F1_DIA1">F1 | DÍA 1</option>
               <option value="F1_DIA2">F1 | DÍA 2</option>
               <option value="F1_DIA3">F1 | DÍA 3 - CARRERA</option>
               <option value="MOTOGP">Moto GP</option>
               <option value="ALTRES">Altres events</option>
            </select>
          </div>
          
          <div className="flex items-center gap-6 flex-1 justify-end">
            <div className="hidden sm:flex items-center text-lg font-mono font-bold text-white tracking-widest bg-[#131620] px-3 py-1 rounded-md border border-[#323248]">
              {timeParts && (
                 <span>{timeParts[0]} <span className="text-[#e10600] animate-pulse">:</span> {timeParts[1]} <span className="text-[#a1a5b7]">: {timeParts[2] || '00'}</span></span>
              )}
            </div>
            <div className="hidden md:flex items-center bg-[#131620] border border-[#323248] px-3 py-1.5 rounded-md">
              <span className="text-[9px] font-bold uppercase mr-2 text-right leading-tight">Estado<br/>General</span>
              <span className="text-[10px] text-green-500 font-bold tracking-widest flex items-center">
                NORMAL <span className="w-2 h-2 rounded-full bg-green-500 ml-2 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
              </span>
            </div>
            <button className="relative hover:text-white transition">
              <Bell size={20} />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#e10600] border-2 border-[#1e1e2d] rounded-full"></span>
            </button>
          </div>
        </header>

        {/* MAIN VIEW */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          
          {/* ================= OVERVIEW VIEW ================= */}
          {activeTab === 'overview' && (
            <div className="animate-in fade-in duration-300">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <div className="bg-[#1e1e2d] border border-[#323248] rounded-xl p-5 flex flex-col justify-between h-32 relative overflow-hidden">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-[10px] text-[#a1a5b7]/80 uppercase font-bold tracking-widest">Aforo Total</h3>
                    <TrendingUp size={14} className="text-green-500" />
                  </div>
                  <div className="flex items-end gap-2 mb-4">
                    <span className="text-3xl font-bold text-white">142,500</span><span className="text-xs text-green-500 font-bold">-5.2%</span>
                  </div>
                  <div className="w-full bg-[#e10600]/20 h-0.5 relative rounded-full"><div className="absolute left-0 top-0 h-full bg-[#e10600] w-[80%] opacity-80 rounded-full"></div></div>
                </div>

                <div className="bg-[#1e1e2d] border border-[#e10600]/30 rounded-xl p-5 flex flex-col justify-between h-32 relative overflow-hidden shadow-[inset_0_0_20px_rgba(225,6,0,0.1)]">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-[10px] text-[#e10600] uppercase font-bold tracking-widest">SOS Activos</h3>
                    <ShieldAlert size={14} className="text-[#e10600] animate-pulse" />
                  </div>
                  <div className="flex items-end gap-2 mb-2">
                    <span className="text-3xl font-bold text-white">3</span><span className="text-xs text-[#e10600] font-bold">Crítico</span>
                  </div>
                  <p className="text-[10px] leading-tight italic truncate">Sector 4 y 7 bajo alta presión</p>
                </div>

                <div className="bg-[#1e1e2d] border border-[#323248] rounded-xl p-5 flex flex-col justify-between h-32 relative overflow-hidden">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-[10px] text-[#a1a5b7]/80 uppercase font-bold tracking-widest">Tiempo Medio de Espera</h3>
                    <Clock size={14} className="text-blue-400" />
                  </div>
                  <div className="flex items-end gap-2 mb-4">
                    <span className="text-3xl font-bold text-white">14m</span><span className="text-xs text-green-500 font-bold">-2.1%</span>
                  </div>
                  <div className="flex gap-1 h-1.5 w-full"><div className="flex-1 bg-green-500/80 rounded-full"></div><div className="flex-1 bg-green-500/50 rounded-full"></div><div className="flex-1 bg-[#131620] rounded-full"></div><div className="flex-1 bg-[#131620] rounded-full"></div></div>
                </div>

                <div className="bg-[#1e1e2d] border border-[#323248] rounded-xl p-5 flex flex-col justify-between h-32 relative overflow-hidden">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-[10px] text-[#a1a5b7]/80 uppercase font-bold tracking-widest">Zonas Colapsadas</h3>
                    <TrafficCone size={14} className="text-orange-400" />
                  </div>
                  <div className="flex items-end gap-2 mb-4">
                    <span className="text-3xl font-bold text-white">6</span><span className="text-[11px] font-normal">Estable</span>
                  </div>
                  <div className="flex gap-1.5">
                    <span className="w-6 h-6 rounded-full bg-[#e10600]/20 text-[#e10600] text-[9px] font-bold flex items-center justify-center border border-[#e10600]/30">Z4</span>
                    <span className="w-6 h-6 rounded-full bg-orange-500/20 text-orange-500 text-[9px] font-bold flex items-center justify-center border border-orange-500/30">Z7</span>
                    <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 text-[9px] font-bold flex items-center justify-center">+4</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-3 flex flex-col gap-6">
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => setActiveTab('map')} className="bg-[#e10600] hover:bg-red-600 text-white rounded-lg py-4 flex flex-col items-center justify-center shadow-lg transition shadow-[0_4px_16px_rgba(225,6,0,0.3)]">
                      <Radio size={20} className="mb-1.5" />
                      <span className="text-[9px] font-bold tracking-widest uppercase text-center px-1">Transmitir a Todos</span>
                    </button>
                    <button className="bg-[#2b2b40] hover:bg-[#323248] border border-[#323248] text-white rounded-lg py-4 flex flex-col items-center justify-center shadow-lg transition">
                      <ShieldAlert size={20} className="mb-1.5 text-blue-400" />
                      <span className="text-[9px] font-bold tracking-widest uppercase text-center px-1">Desplegar Médico</span>
                    </button>
                  </div>
                  
                  <div className="bg-[#1e1e2d] border border-[#323248] rounded-xl flex flex-col flex-1 min-h-[400px]">
                    <div className="p-4 border-b border-[#323248] flex justify-between items-center">
                      <h3 className="font-bold text-white text-[10px] uppercase tracking-widest">Feed de Alertas</h3>
                      <span className="text-[9px] font-bold text-[#e10600] bg-[#e10600]/10 px-1.5 py-0.5 rounded">LIVE</span>
                    </div>
                    <div className="p-4 space-y-3 overflow-y-auto">
                      {pendingAlerts.map(alert => (
                        <div key={alert.id} className="bg-[#131620] border border-[#323248] rounded-lg p-3 relative overflow-hidden">
                          <div className={`absolute left-0 top-0 w-1 h-full bg-${alert.color}-500`}></div>
                          <div className="flex justify-between items-center mb-2 pl-1">
                            <span className={`text-[9px] font-bold text-${alert.color}-500 uppercase tracking-widest`}>{alert.type}</span>
                            <span className="text-[9px]">{alert.time}</span>
                          </div>
                          <p className="text-xs text-white leading-relaxed pl-1 mb-2">{alert.details} en {alert.location}.</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-9 bg-[#1e1e2d] border border-[#323248] rounded-xl min-h-[500px] p-5 flex flex-col">
                  <h3 className="font-bold text-white text-sm tracking-wide">Afluencia de Público - {tipoDia.replace('_', ' ')}</h3>
                  <p className="text-[10px] uppercase font-bold tracking-widest mt-0.5">Integración telemetría en tiempo real</p>
                  
                  <div className="flex-1 relative mt-6 border-b border-[#323248] flex items-end">
                     <svg className="w-full h-[80%]" viewBox="0 0 100 100" preserveAspectRatio="none">
                       <path d="M0,100 L0,80 L10,60 L20,70 L30,40 L40,55 L50,20 L60,40 L70,10 L80,30 L90,5 L100,20 L100,100 Z" fill="rgba(225,6,0,0.1)" stroke="#e10600" strokeWidth="2" strokeLinejoin="round"/>
                     </svg>
                  </div>
                  <div className="flex justify-between pt-4 text-[9px] font-bold uppercase">
                    <span>08 AM</span><span>12 PM</span><span>04 PM</span><span>08 PM</span>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ================= MAP (EX-HEATMAP & EX-POIS) VIEW ================= */}
          {activeTab === 'map' && (
            <div className="animate-in fade-in h-full bg-[#1e1e2d] border border-[#323248] rounded-xl overflow-hidden relative shadow-lg min-h-[700px] flex">
              
              {/* Map Controls */}
              <div className="absolute top-6 left-6 z-20 flex flex-col gap-4">
                  {/* Editor Toggles removed - now using floating map pills */}
                 
                 {/* CUSTOM MASTER ERROR MODAL */}
                 {showMasterErrorModal && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 shadow-2xl">
                       <div className="bg-[#1b1b29] w-full max-w-sm border-2 border-red-600 shadow-2xl relative">
                          <div className="bg-red-600 px-4 py-2 flex justify-between items-center text-white font-bold text-sm tracking-widest shadow-md">
                             <div className="flex items-center gap-2">
                                <AlertTriangle size={16} className="text-white"/>
                                FATAL ERROR
                             </div>
                             <button onClick={() => setShowMasterErrorModal(false)} className="hover:bg-red-800 p-1"><X size={16}/></button>
                          </div>
                          
                          <div className="p-6 bg-[#1b1b29] flex gap-4 mt-2">
                             <div className="text-red-500 shrink-0 mt-1">
                                <X size={40} className="border-4 border-red-500 rounded-full p-1" />
                             </div>
                             <div>
                                <p className="text-white text-sm font-medium leading-relaxed">
                                   Superuser account cannot be deleted, it will delete the main security group of the domain tree.
                                </p>
                             </div>
                          </div>
                          
                          <div className="bg-[#131620] px-4 py-3 flex justify-end border-t border-[#323248]">
                             <button onClick={() => setShowMasterErrorModal(false)} className="bg-[#e10600] hover:bg-red-700 text-white px-8 py-1.5 font-bold shadow-md text-sm transition">
                                Aceptar
                             </button>
                          </div>
                       </div>
                    </div>
                 )}
              </div>

              {/* Map Container */}
              <div className={`flex-1 relative transition-all duration-300 ${editModeActive ? 'mr-96' : ''}`}>
                  <Map ref={mapRef}
                     initialViewState={{ longitude: 2.2611, latitude: 41.5700, zoom: 14.5, pitch: 45, bearing: -20 }}
                     onMove={evt => setViewport(evt.viewState)}
                     mapStyle={MAPBOX_STYLES[`${mapType}_${mapBrightness}`] || MAPBOX_STYLES.normal_noche}
                     mapboxAccessToken={MAPBOX_TOKEN}
                     style={{ width: '100%', height: '100%' }}
                     attributionControl={false} dragRotate={true} touchZoomRotate={true}
                     pitchWithRotate={true}
                     onLoad={(e) => {
                        const map = e.target;
                        const layersToHide = [
                          'poi-label', 'transit-label', 'airport-label',
                          'settlement-label', 'settlement-subdivision-label',
                          'state-label', 'country-label',
                        ];
                        layersToHide.forEach(id => {
                          if (map.getLayer(id)) {
                             try { map.setLayoutProperty(id, 'visibility', 'none'); } catch (_) {}
                          }
                        });
                      }}
                   >
                      {/* ROAD SYSTEM LAYERS (Invisible to consumer app) */}
                      <Source id="admin-paths" type="geojson" data={adminPaths}>
                         {/* Walkable paths (Green) */}
                         <Layer
                            id="walkable-paths"
                            type="line"
                            filter={['==', ['get', 'walkable'], true]}
                            paint={{
                               'line-color': '#10b981',
                               'line-width': 3,
                               'line-dasharray': [2, 1]
                            }}
                         />
                         {/* Non-walkable paths (Red) */}
                         <Layer
                            id="non-walkable-paths"
                            type="line"
                            filter={['!=', ['get', 'walkable'], true]}
                            paint={{
                               'line-color': '#ef4444',
                               'line-width': 3,
                               'line-dasharray': [2, 1]
                            }}
                         />
                      </Source>

                      {/* Mapbox Draw Control */}
                      {poiSidebarTab === 'trazado' && (
                         <DrawControl
                            position="top-right"
                            displayControlsDefault={false}
                            controls={{
                               line_string: true,
                               trash: true
                            }}
                            defaultMode="draw_line_string"
                            onUpdate={(e) => {
                               const {features} = e.target.draw.getAll();
                               setAdminPaths({ type: 'FeatureCollection', features });
                            }}
                            onSelectionChange={(e) => {
                               if (e.features.length > 0) {
                                  setSelectedPathId(e.features[0].id);
                               } else {
                                  setSelectedPathId(null);
                               }
                            }}
                         />
                      )}
                     {/* MAP SETTINGS TOGGLE (Synced with user app) */}
                     <div className="absolute left-3 bottom-6 z-20 transition-all">
                        <button onClick={() => setShowSettings(s => !s)} className="w-10 h-10 bg-[#121524]/90 backdrop-blur-md rounded-xl border border-white/10 flex items-center justify-center shadow-lg active:scale-95 transition-transform">
                           <Layers size={18} className="text-white" strokeWidth={1.5} />
                        </button>
                     </div>

                     {/* MAP SETTINGS PANEL (Synced with user app) */}
                     {showSettings && (
                        <div className="absolute left-3 bottom-[88px] z-30 w-56 bg-[#121524]/95 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl p-4 animate-in slide-in-from-bottom-4">
                           <div className="flex items-center justify-between mb-3">
                              <h4 className="text-white font-bold text-[13px]">Ajustes de mapa</h4>
                              <button onClick={() => setShowSettings(false)} className="text-white/40 hover:text-white"><X size={14} /></button>
                           </div>

                           {/* Map type */}
                           <div className="mb-3">
                              <p className="text-white/40 text-[10px] uppercase tracking-wider font-bold mb-1.5">Tipo de mapa</p>
                              <div className="flex gap-1.5">
                                 {[{ k: 'normal', l: 'Normal' }, { k: 'satellite', l: 'Satélite' }].map(o => (
                                 <button key={o.k} onClick={() => setMapType(o.k)}
                                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${mapType === o.k ? 'bg-[#e10600] text-white' : 'bg-white/5 text-white/60 border border-white/10'}`}>{o.l}</button>
                                 ))}
                              </div>
                           </div>

                           {/* 3D toggle */}
                           <div className="mb-3">
                              <p className="text-white/40 text-[10px] uppercase tracking-wider font-bold mb-1.5">Detalles 3D</p>
                              <div className="flex gap-1.5">
                                 {[{ k: true, l: 'Sí' }, { k: false, l: 'No' }].map(o => (
                                 <button key={String(o.k)} onClick={() => setMap3D(o.k)}
                                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${map3D === o.k ? 'bg-[#e10600] text-white' : 'bg-white/5 text-white/60 border border-white/10'}`}>{o.l}</button>
                                 ))}
                              </div>
                           </div>

                           {/* Brightness */}
                           <div>
                              <p className="text-white/40 text-[10px] uppercase tracking-wider font-bold mb-1.5">Luminosidad</p>
                              <div className="flex gap-1.5">
                                 {[{ k: 'dia', l: 'Día', icon: <Sun size={12} /> }, { k: 'noche', l: 'Noche', icon: <Moon size={12} /> }].map(o => (
                                 <button key={o.k} onClick={() => setMapBrightness(o.k)}
                                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${mapBrightness === o.k ? 'bg-[#e10600] text-white' : 'bg-white/5 text-white/60 border border-white/10'}`}>{o.icon}{o.l}</button>
                                 ))}
                              </div>
                           </div>
                        </div>
                     )}


                     {/* Map Controls: Floating Pill Buttons */}
                     <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
                        <button 
                           onClick={() => setHeatMapActive(!heatMapActive)}
                           className={`h-9 px-6 rounded-full flex items-center justify-center gap-2 backdrop-blur-md transition-all shadow-lg ${heatMapActive ? 'bg-[#e10600] text-white' : 'bg-[#1b1b29]/80 text-[#a1a5b7] border border-white/10'}`}
                        >
                           <TrendingUp size={16} />
                        </button>
                        <button 
                           onClick={() => setEditModeActive(!editModeActive)}
                           className={`h-9 px-6 rounded-full flex items-center justify-center gap-2 backdrop-blur-md transition-all shadow-lg ${editModeActive ? 'bg-blue-600 text-white' : 'bg-[#1b1b29]/80 text-[#a1a5b7] border border-white/10'}`}
                        >
                           <Edit3 size={16} />
                        </button>
                     </div>

                     {/* Heatmap overlay when active */}
                     {heatMapActive && (
                       <div className="absolute inset-0 z-10 pointer-events-none mix-blend-screen opacity-70"
                            style={{
                               background: 'radial-gradient(circle at 45% 45%, rgba(225,6,0,0.8) 0%, rgba(234,179,8,0.5) 20%, rgba(0,0,0,0) 40%), radial-gradient(circle at 60% 70%, rgba(225,6,0,0.6) 0%, rgba(234,179,8,0.3) 25%, rgba(0,0,0,0) 45%)',
                               filter: 'blur(30px)'
                            }} />
                     )}
                     
                     {/* Real POIs from state (Filtered by search & Generic Marker Cleanup) */}
                     {adminPois
                        .filter(poi => {
                           const isSearchMatch = poi.name.toLowerCase().includes(searchQuery.toLowerCase()) || poi.cat.toLowerCase().includes(searchQuery.toLowerCase());
                           const isGeneric = (poi.id.startsWith('marker_') && !poi.name);
                           return isSearchMatch && !isGeneric;
                        })
                        .map(poi => (
                       <Marker key={poi.id} longitude={poi.lng} latitude={poi.lat} anchor="center" draggable={editModeActive}
                          onClick={(e) => {
                             e.originalEvent.stopPropagation();
                             if (editModeActive && currentUserRole !== 'visualizador') {
                                setSelectedPoiId(poi.id);
                                if (poiRefs.current[poi.id]) {
                                   poiRefs.current[poi.id].scrollIntoView({ behavior: 'smooth', block: 'center' });
                                }
                             }
                          }}
                          onDragEnd={e => {
                             const newPois = adminPois.map(p => p.id === poi.id ? {...p, lng: e.lngLat.lng, lat: e.lngLat.lat} : p);
                             setAdminPois(newPois);
                          }}>
                         <div className={`flex flex-col items-center marker-poi ${editModeActive ? 'cursor-grab active:cursor-grabbing hover:scale-125' : ''} transition-transform ${selectedPoiId === poi.id ? 'scale-150 drop-shadow-[0_0_20px_rgba(255,255,255,0.8)]' : 'drop-shadow-md hover:scale-110'}`}>
                             <PoiIcon poi={poi} size={28} />
                          </div>
                       </Marker>
                     ))}
                  </Map>
              </div>

              {/* Right Sidebar - POI Editor */}
              {editModeActive && currentUserRole !== 'visualizador' && (
                 <div className="absolute right-0 top-0 bottom-0 w-96 bg-[#1e1e2d] border-l border-[#323248] z-20 flex flex-col shadow-[-10px_0_30px_rgba(0,0,0,0.3)] animate-in slide-in-from-right">
                     <div className="p-4 border-b border-[#323248] bg-[#1b1b29]">
                        <div className="flex justify-between items-center mb-4">
                           <h3 className="font-black text-white text-sm uppercase tracking-widest">Editor de Mapa</h3>
                           {poiSidebarTab === 'pois' ? (
                              <button onClick={saveLayout} className="bg-[#e10600] flex items-center gap-2 hover:bg-red-600 font-bold text-white px-3 py-1.5 text-[11px] rounded shadow-md transition-colors">
                                 <Save size={14}/> APLICAR EN LÍNEA
                              </button>
                           ) : poiSidebarTab === 'trazado' ? (
                              <button onClick={savePaths} className="bg-blue-600 flex items-center gap-2 hover:bg-blue-700 font-bold text-white px-3 py-1.5 text-[11px] rounded shadow-md transition-colors">
                                 <Save size={14}/> GUARDAR RED
                              </button>
                           ) : null}
                        </div>
                        <div className="bg-[#131620] rounded-xl p-1 flex gap-1">
                           <button onClick={() => setPoiSidebarTab('pois')} className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all ${poiSidebarTab === 'pois' ? 'bg-[#2b2b40] text-white shadow-lg' : 'text-[#a1a5b7] hover:text-white'}`}>
                               POI
                            </button>
                            <button onClick={() => setPoiSidebarTab('trazado')} className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all ${poiSidebarTab === 'trazado' ? 'bg-[#2b2b40] text-white shadow-lg' : 'text-[#a1a5b7] hover:text-white'}`}>
                               Caminos
                            </button>
                            <button onClick={() => setPoiSidebarTab('saves')} className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all ${poiSidebarTab === 'saves' ? 'bg-[#2b2b40] text-white shadow-lg' : 'text-[#a1a5b7] hover:text-white'}`}>
                               PREFABS
                            </button>
                        </div>
                     </div>

                     {poiSidebarTab === 'pois' ? (
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                           <button 
                             onClick={handleImportCSV}
                             className="w-full bg-[#3b4252] hover:bg-[#4c566a] text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-xs transition-colors mb-2"
                           >
                             <Smartphone size={16} /> Importar desde Hoja de Cálculo
                           </button>

                           <button 
                             onClick={handleExportCSV}
                             className="w-full bg-[#1e2230] hover:bg-[#2b2b40] text-gray-300 font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-xs transition-colors border border-white/5 mb-2"
                           >
                             <Download size={16} /> Exportar desde Hoja de Cálculo
                           </button>
                       {CATEGORIES.map(catObj => {
                           const cat = catObj.key;
                           const catPois = adminPois.filter(p => p.cat === cat);
                           if (catPois.length === 0) return null;
                           return (
                              <div key={cat} className="bg-[#131620] border border-[#323248] rounded-xl overflow-hidden">
                                 <div className="p-3 bg-[#2b2b40]/50 border-b border-[#323248] flex justify-between items-center">
                                    <span className="text-[11px] font-bold text-white uppercase">{catObj.label} ({catPois.length})</span>
                                   <button className="text-gray-400 hover:text-white"><Plus size={14}/></button>
                                </div>
                                <div className="max-h-64 overflow-y-auto divide-y divide-[#323248]">
                                   {catPois.map(poi => (
                                     <div key={poi.id} 
                                          ref={el => poiRefs.current[poi.id] = el}
                                          onClick={() => setSelectedPoiId(poi.id)}
                                          className={`p-3 flex flex-col gap-2 group transition-colors cursor-pointer ${selectedPoiId === poi.id ? 'bg-[#2b2b40]/60 border-l-2 border-[#e10600]' : 'hover:bg-[#2b2b40]/20'}`}>
                                        <div className="flex justify-between items-center">
                                           <div className="flex items-center w-full">
                                               <span className="mr-3 shrink-0 flex items-center justify-center">
                                                  <PoiIcon poi={poi} size={20} />
                                               </span>
                                              <input type="text"
                                                className="bg-transparent border-none text-[12px] text-white focus:outline-none focus:border-b focus:border-[#e10600] w-full"
                                                value={poi.name}
                                                onClick={e => e.stopPropagation()}
                                                onChange={e => {
                                                  const newPois = adminPois.map(p => p.id === poi.id ? {...p, name: e.target.value} : p);
                                                  setAdminPois(newPois);
                                                }}
                                              />
                                           </div>
                                        </div>
                                        <div className={`flex gap-2 transition-all duration-300 ${selectedPoiId === poi.id ? 'opacity-100 h-auto mt-2' : 'opacity-0 h-0 overflow-hidden'}`}>
                                           <div className="flex-1">
                                             <label className="text-[8px] uppercase text-gray-500 font-bold mb-0.5 block">Latitud</label>
                                             <input type="number" step="0.000001"
                                                className="bg-[#1e1e2d] border border-[#323248] rounded px-2 py-1 text-[10px] text-gray-300 w-full focus:outline-none focus:border-blue-400"
                                                value={poi.lat}
                                                onClick={e => e.stopPropagation()}
                                                onChange={e => {
                                                  const newPois = adminPois.map(p => p.id === poi.id ? {...p, lat: parseFloat(e.target.value)} : p);
                                                  setAdminPois(newPois);
                                                }}
                                             />
                                           </div>
                                           <div className="flex-1">
                                             <label className="text-[8px] uppercase text-gray-500 font-bold mb-0.5 block">Longitud</label>
                                             <input type="number" step="0.000001"
                                                className="bg-[#1e1e2d] border border-[#323248] rounded px-2 py-1 text-[10px] text-gray-300 w-full focus:outline-none focus:border-blue-400"
                                                value={poi.lng}
                                                onClick={e => e.stopPropagation()}
                                                onChange={e => {
                                                  const newPois = adminPois.map(p => p.id === poi.id ? {...p, lng: parseFloat(e.target.value)} : p);
                                                  setAdminPois(newPois);
                                                }}
                                             />
                                           </div>
                                           <button className="text-red-400 hover:bg-red-500/10 p-1.5 rounded self-end shrink-0" title="Eliminar"><Minus size={14}/></button>
                                        </div>
                                     </div>
                                   ))}
                                </div>
                             </div>
                          );
                       })}
                     </div>
                     ) : poiSidebarTab === 'trazado' ? (
                         <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                            <div className="p-4 border-b border-[#323248] bg-[#1b1b29]">
                               <h4 className="text-white text-xs font-bold mb-3 uppercase tracking-widest">Herramientas de Caminos</h4>
                               <div className="flex gap-2 mb-4">
                                  <p className="text-[#a1a5b7] text-[10px] leading-relaxed">
                                     Trazado de red de viales para navegación interna. Los caminos verdes son caminables, los rojos son bloqueos.
                                  </p>
                               </div>
                               
                               <div className="bg-[#131620] rounded-xl p-4 border border-[#323248]">
                                  {selectedPathId ? (
                                     <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                           <span className="text-[10px] font-bold text-white uppercase">Segmento seleccionado</span>
                                           <span className="text-[9px] font-mono text-gray-500">{selectedPathId.toString().slice(0,8)}</span>
                                        </div>
                                        
                                        <div className="flex items-center justify-between p-2 bg-[#1e1e2d] rounded-lg border border-white/5">
                                           <div className="flex items-center gap-2">
                                              <div className={`w-3 h-3 rounded-full ${adminPaths.features.find(f => f.id === selectedPathId)?.properties?.walkable ? 'bg-[#10b981]' : 'bg-[#ef4444]'}`}></div>
                                              <span className="text-[11px] font-bold text-white">
                                                 {adminPaths.features.find(f => f.id === selectedPathId)?.properties?.walkable ? 'CAMINABLE' : 'NO CAMINABLE'}
                                              </span>
                                           </div>
                                           <button 
                                              onClick={togglePathWalkability}
                                              className="bg-[#2b2b40] hover:bg-[#323248] p-1.5 rounded transition-colors text-[#a1a5b7] hover:text-white"
                                           >
                                              {adminPaths.features.find(f => f.id === selectedPathId)?.properties?.walkable ? <ToggleRight size={20}/> : <ToggleLeft size={20}/>}
                                           </button>
                                        </div>
                                        
                                        <p className="text-[9px] text-[#a1a5b7] italic">
                                           Puede mover los nodos directamente sobre el mapa para ajustar el trazado.
                                        </p>
                                     </div>
                                  ) : (
                                     <div className="text-center py-4 flex flex-col items-center gap-3">
                                        <div className="w-10 h-10 bg-[#2b2b40]/30 rounded-full flex items-center justify-center border border-white/5">
                                           <Crosshair size={20} className="text-[#a1a5b7]/40" />
                                        </div>
                                        <p className="text-[10px] text-[#a1a5b7]/60 font-bold uppercase">Seleccione un camino para editar</p>
                                     </div>
                                  )}
                               </div>
                            </div>
                            
                            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                               <h5 className="text-[10px] font-bold text-white/40 uppercase tracking-widest pl-1">Segmentos ({adminPaths.features.length})</h5>
                               {adminPaths.features.length === 0 ? (
                                  <div className="text-center py-10 opacity-30">
                                     <Radio size={24} className="mx-auto mb-2" />
                                     <p className="text-[10px] font-bold uppercase">Sin trazados</p>
                                  </div>
                               ) : (
                                  adminPaths.features.map(f => (
                                     <div 
                                        key={f.id} 
                                        onClick={() => setSelectedPathId(f.id)}
                                        className={`p-3 rounded-xl border transition-all cursor-pointer ${selectedPathId === f.id ? 'bg-[#2b2b40] border-[#e10600] shadow-lg' : 'bg-[#131620] border-[#323248] hover:border-[#474761]'}`}
                                     >
                                        <div className="flex items-center justify-between">
                                           <div className="flex items-center gap-3">
                                              <div className={`w-2 h-2 rounded-full ${f.properties?.walkable ? 'bg-[#10b981]' : 'bg-[#ef4444]'}`}></div>
                                              <div>
                                                 <p className="text-[10px] font-bold text-white uppercase">{f.properties?.walkable ? 'Caminable' : 'Bloqueo'}</p>
                                                 <p className="text-[9px] text-gray-500 font-mono">ID: {f.id.toString().slice(0,10)}</p>
                                              </div>
                                           </div>
                                           <Grid size={12} className="text-gray-600" />
                                        </div>
                                     </div>
                                  ))
                               )}
                            </div>
                         </div>
                     ) : (
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                           <div className="bg-[#131620] border border-[#323248] p-4 rounded-xl mb-2 shadow-inner">
                              <h4 className="text-white text-xs font-bold mb-2 uppercase tracking-widest">Crear Nuevo Prefab</h4>
                              <div className="flex gap-2">
                                 <input type="text" id="newPrefabName" placeholder="Ej: F1_GP_2026" className="flex-1 bg-[#1e1e2d] border border-[#323248] rounded px-3 py-1.5 text-[10px] font-bold text-white outline-none focus:border-[#e10600] uppercase placeholder:normal-case"/>
                                 <button onClick={() => {
                                    const name = document.getElementById('newPrefabName').value;
                                    if (!name.trim()) return;
                                    const newSaved = [...savedLayouts, { id: Date.now(), name, pois: adminPois, date: new Date().toISOString() }];
                                    setSavedLayouts(newSaved);
                                    localStorage.setItem('admin_poi_saves', JSON.stringify(newSaved));
                                    document.getElementById('newPrefabName').value = '';
                                 }} className="bg-[#2b2b40] hover:bg-[#323248] text-white px-3 py-1.5 rounded text-[10px] font-bold transition border border-[#474761]">
                                    Guardar
                                 </button>
                              </div>
                           </div>
                           
                           <div className="space-y-3">
                              {savedLayouts.length === 0 && <p className="text-[10px] text-gray-500 text-center font-bold uppercase mt-8">No hay prefabs guardados</p>}
                              {savedLayouts.map(save => (
                                 <div key={save.id} className="bg-[#131620] border border-[#323248] rounded-xl p-3 flex flex-col gap-2 group hover:border-[#474761] transition-colors relative overflow-hidden">
                                    <div className="absolute left-0 top-0 h-full w-1 bg-blue-500/50"></div>
                                    <div className="flex justify-between items-start pl-2">
                                       <div>
                                          <h4 className="text-white text-xs font-bold tracking-wide uppercase">{save.name}</h4>
                                          <p className="text-[9px] text-[#a1a5b7] mt-0.5 font-bold">{new Date(save.date).toLocaleString()} • {save.pois?.length || 0} POIs</p>
                                       </div>
                                       <button onClick={() => {
                                          if(confirm(`¿Eliminar prefab ${save.name}?`)) {
                                             const newSaved = savedLayouts.filter(s => s.id !== save.id);
                                             setSavedLayouts(newSaved);
                                             localStorage.setItem('admin_poi_saves', JSON.stringify(newSaved));
                                          }
                                       }} className="text-[#a1a5b7] hover:text-[#e10600] transition">
                                          <X size={14}/>
                                       </button>
                                    </div>
                                    <div className="pl-2 mt-1">
                                       <button onClick={() => {
                                          if(confirm(`¿Cargar prefab ${save.name}? Se perderán los cambios locales no guardados.`)) {
                                             setAdminPois(save.pois);
                                          }
                                       }} className="w-full bg-[#1e1e2d] hover:bg-[#2b2b40] border border-[#323248] hover:border-[#474761] text-blue-400 py-1.5 rounded text-[9px] font-bold uppercase transition flex items-center justify-center gap-2">
                                          <Save size={12} className="rotate-180"/> 
                                          Cargar Prefab
                                       </button>
                                    </div>
                                 </div>
                              ))}
                           </div>
                        </div>
                     ) }
                 </div>
              )}
            </div>
          )}

          {/* ================= SOS ================= */}
          {activeTab === 'sos' && (
            <div className="animate-in fade-in h-full flex flex-col gap-6 lg:flex-row">
               <div className="w-full lg:w-96 flex flex-col bg-[#1e1e2d] border border-[#323248] rounded-xl overflow-hidden shrink-0">
                 <div className="p-4 border-b border-[#323248] bg-gradient-to-r from-[#1e1e2d] to-[#e10600]/5">
                   <h3 className="font-bold text-white tracking-wide">Cola de Incidentes</h3>
                 </div>
                 <div className="p-2 space-y-2 flex-1 overflow-y-auto">
                    {pendingAlerts.map((alert, i) => (
                      <div key={alert.id} className={`p-4 border rounded-xl cursor-pointer ${i === 0 ? 'border-[#e10600] bg-[#e10600]/5' : 'border-[#323248] bg-[#2b2b40]'}`}>
                        <div className="flex justify-between items-center mb-2">
                           <span className="text-[10px] font-bold text-[#e10600] bg-[#e10600]/20 px-2 py-0.5 rounded uppercase">ACTIVO</span>
                           <span className="text-[10px]">{alert.time}</span>
                        </div>
                        <h4 className="font-bold text-white text-sm mb-1">{alert.type}</h4>
                        <p className="text-xs flex items-center gap-1 mb-2 text-[#a1a5b7]"><MapPin size={12}/> {alert.location}</p>
                        <p className="text-[11px] italic text-[#a1a5b7]/80 line-clamp-1">"{alert.details}"</p>
                      </div>
                    ))}
                 </div>
               </div>
               
               <div className="flex-1 flex flex-col gap-6">
                 <div className="bg-[#131620] border border-[#323248] rounded-xl flex-1 relative overflow-hidden min-h-[300px]">
                    <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)', backgroundSize: '15px 15px' }}></div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                       <div className="w-32 h-32 bg-[#e10600] rounded-full animate-ping opacity-20 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>
                       <div className="relative w-12 h-12 bg-[#e10600] text-white rounded-xl shadow-2xl flex items-center justify-center border-2 border-[#151521] rotate-45 z-10">
                          <ShieldAlert size={20} className="-rotate-45" />
                       </div>
                       <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-[#1e1e2d] border border-[#323248] px-4 py-2 rounded-lg whitespace-nowrap z-20 shadow-xl">
                          <p className="text-white font-bold text-xs">Tribuna A, Sector 4</p>
                       </div>
                    </div>
                 </div>
                 
                 <div className="bg-[#1e1e2d] border border-[#323248] rounded-xl p-4">
                    <div className="flex justify-between items-center mb-4 border-b border-[#323248] pb-4">
                      <h3 className="text-[#e10600] font-bold text-sm uppercase flex items-center"><span className="w-2 h-2 bg-[#e10600] rounded-full animate-pulse mr-2"></span> Protocolo Emergencia</h3>
                      <button className={`px-6 py-2 rounded-lg text-xs font-bold uppercase flex items-center transition ${currentUserRole === 'visualizador' ? 'bg-gray-500/10 text-gray-500 border border-gray-500/30 cursor-not-allowed' : 'bg-green-500/10 text-green-500 border border-green-500/30 hover:bg-green-500 hover:text-white'}`} disabled={currentUserRole === 'visualizador'}>
                        <CheckCircle size={14} className="mr-2" /> Marcar Resuelto
                      </button>
                    </div>
                    
                    <div className="space-y-4 max-h-40 overflow-y-auto mb-4">
                      <div className="border-l-2 border-orange-500 pl-4 py-1">
                         <p className="text-[10px] uppercase tracking-widest text-[#a1a5b7] mb-1 flex items-center"><BotMessageSquare size={12} className="mr-1"/> Sistema Central</p>
                         <p className="text-sm text-white">Unidades médicas y de seguridad notificadas para acudir a Tribuna A.</p>
                      </div>
                      <div className="border-l-2 border-[#e10600] pl-4 py-1">
                         <p className="text-[10px] uppercase tracking-widest text-[#a1a5b7] mb-1 flex items-center"><Smartphone size={12} className="mr-1"/> App Usuario</p>
                         <p className="text-sm text-white italic">"Usuario reporta síntomas de golpe de calor cerca de Tribuna A, Sector 4."</p>
                      </div>
                    </div>
                 </div>
               </div>
            </div>
          )}

          {/* ================= USERS CRUD ================= */}
          {activeTab === 'users' && (currentUserRole === 'master' || currentUserRole === 'admin') && (
             <div className="animate-in fade-in h-full bg-[#1e1e2d] border border-[#323248] rounded-xl p-6 lg:min-h-[700px]">
                <div className="flex justify-between items-center mb-6">
                   <div>
                      <h2 className="text-white font-bold text-lg">Administración de Usuarios</h2>
                      <p className="text-xs text-gray-400 mt-1">Control de accesos y roles (RBAC)</p>
                   </div>
                   <button onClick={() => { setEditingUserId(null); setNewUser({ name: '', lastname: '', username: '', role: 'visualizador', password: '' }); setIsUserModalOpen(true); }} className="bg-[#e10600] hover:bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-bold uppercase flex items-center shadow">
                      <Plus size={16} className="mr-2"/> Nuevo Usuario
                   </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#323248] bg-[#131620]">
                   <table className="w-full text-left text-sm text-gray-400">
                      <thead className="bg-[#2b2b40]/30 text-[10px] uppercase font-bold text-white border-b border-[#323248]">
                         <tr>
                            <th className="px-6 py-4">Nombre</th>
                            <th className="px-6 py-4">Usuario Completo</th>
                            <th className="px-6 py-4">Rol Asignado</th>
                            <th className="px-6 py-4">Acciones</th>
                         </tr>
                      </thead>
                      <tbody>
                         {users.filter(u => u.name.toLowerCase().includes(searchQuery.toLowerCase()) || u.email.toLowerCase().includes(searchQuery.toLowerCase())).map(u => {
                            const canDelete = currentUserRole === 'master' || (currentUserRole === 'admin' && u.role !== 'master' && u.role !== 'admin');
                            return (
                             <tr key={u.id} className="border-b border-[#323248]/50 hover:bg-[#2b2b40]/20">
                                <td className="px-6 py-4 font-bold text-white">{u.name}</td>
                                <td className="px-6 py-4 text-xs">{u.email}</td>
                                <td className="px-6 py-4">
                                   <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold tracking-wider ${
                                      u.role === 'master' ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30' :
                                      u.role === 'admin' ? 'bg-purple-500/20 text-purple-400' :
                                      u.role === 'staff' ? 'bg-blue-500/20 text-blue-400' :
                                      'bg-gray-500/20 text-gray-400'
                                   }`}>
                                      {u.role}
                                   </span>
                                </td>
                                <td className="px-6 py-4 flex gap-3">
                                   {currentUserRole === 'master' && (
                                       <button className="text-blue-400 hover:text-blue-300 transition" onClick={() => openEditModal(u)}>
                                          <Edit size={16}/>
                                       </button>
                                   )}
                                   <button className={`transition ${canDelete ? 'text-red-400 hover:text-red-300' : 'text-gray-600 cursor-not-allowed'}`} disabled={!canDelete} onClick={() => handleDeleteUser(u.id)}>
                                      <Minus size={16}/>
                                   </button>
                                </td>
                             </tr>
                            );
                         })}
                      </tbody>
                   </table>
                </div>

                {/* MODAL NUEVO USUARIO */}
                {isUserModalOpen && (
                   <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
                      <div className="bg-[#1e1e2d] border border-[#323248] rounded-2xl w-full max-w-md shadow-2xl relative overflow-hidden flex flex-col">
                         <div className="p-6 border-b border-[#323248] flex justify-between items-center bg-[#131620]">
                            <h3 className="text-white font-bold text-lg"><Layers className="inline mr-2 text-[#e10600]"/> {editingUserId ? 'Editar Usuario' : 'Crear Usuario'}</h3>
                            <button onClick={() => setIsUserModalOpen(false)} className="text-gray-400 hover:text-white"><X size={20}/></button>
                         </div>
                         
                         <div className="p-6 overflow-y-auto">
                            {/* Fake SSO Buttons - Solo en creación, no en edición */}
                            {!editingUserId && (
                                <>
                                   <div className="flex gap-3 mb-6">
                                      <button type="button" className="flex-1 bg-white hover:bg-gray-100 text-black font-bold py-2.5 rounded-lg text-xs flex items-center justify-center transition border border-gray-300">
                                         <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-4 h-4 mr-2" alt="G" /> Google
                                      </button>
                                      <button type="button" className="flex-1 bg-[#2F2F2F] hover:bg-[#3F3F3F] text-white font-bold py-2.5 rounded-lg text-xs flex items-center justify-center transition border border-[#4F4F4F]">
                                         <img src="https://www.svgrepo.com/show/303108/microsoft-4-logo.svg" className="w-4 h-4 mr-2" alt="M" /> Microsoft
                                      </button>
                                   </div>

                                   <div className="flex items-center gap-4 mb-6">
                                      <div className="h-px bg-[#323248] flex-1"></div>
                                      <span className="text-xs text-gray-500 font-bold uppercase tracking-widest">Creación Local</span>
                                      <div className="h-px bg-[#323248] flex-1"></div>
                                   </div>
                                </>
                            )}

                            <form onSubmit={handleCreateUser} className="space-y-4">
                               <div className="grid grid-cols-2 gap-4">
                                  <div>
                                     <label className="block text-[10px] text-gray-400 uppercase font-bold mb-1.5">Nombre</label>
                                     <input required type="text" value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} className="w-full bg-[#131620] border border-[#323248] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#e10600]" placeholder="Fernando"/>
                                  </div>
                                  <div>
                                     <label className="block text-[10px] text-gray-400 uppercase font-bold mb-1.5">Apellidos</label>
                                     <input type="text" value={newUser.lastname} onChange={e => setNewUser({...newUser, lastname: e.target.value})} className="w-full bg-[#131620] border border-[#323248] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#e10600]" placeholder="Alonso"/>
                                  </div>
                               </div>

                               <div>
                                  <label className="block text-[10px] text-gray-400 uppercase font-bold mb-1.5">Nombre de Usuario (Login)</label>
                                  <div className="flex bg-[#131620] border border-[#323248] rounded-lg overflow-hidden focus-within:border-[#e10600]">
                                     <input required type="text" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value.toLowerCase().replace(/\s+/g, '')})} className="w-full bg-transparent px-3 py-2.5 text-sm text-white focus:outline-none border-none" placeholder="user172"/>
                                     <div className="bg-[#2b2b40] px-3 py-2.5 text-xs text-gray-400 font-medium flex items-center select-none border-l border-[#323248]">
                                        @mycircuitlive.ct.ws
                                     </div>
                                  </div>
                               </div>

                               <div>
                                  <label className="block text-[10px] text-gray-400 uppercase font-bold mb-1.5">Contraseña Acceso {editingUserId && '(Opcional)'}</label>
                                  <input required={!editingUserId} type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} className="w-full bg-[#131620] border border-[#323248] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#e10600]" placeholder={editingUserId ? "Dejar en blanco para mantener actual" : "••••••••"}/>
                               </div>

                               <div>
                                  <label className="block text-[10px] text-gray-400 uppercase font-bold mb-1.5">Rol de Operaciones</label>
                                  <select value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})} className="w-full bg-[#131620] border border-[#323248] rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#e10600] cursor-pointer appearance-none">
                                     <option value="admin">Administrador</option>
                                     <option value="staff">Staff</option>
                                     <option value="visualizador">Visualizador</option>
                                  </select>
                               </div>

                               <button type="submit" className="w-full bg-[#e10600] hover:bg-red-600 text-white font-bold py-3 mt-4 rounded-lg shadow-[0_4px_16px_rgba(225,6,0,0.3)] transition transform hover:-translate-y-0.5">
                                  {editingUserId ? 'Guardar Cambios' : 'Crear Cuenta'}
                               </button>
                            </form>
                         </div>
                      </div>
                   </div>
                )}
             </div>
          )}

        </main>
      </div>
    </div>
  );
}





