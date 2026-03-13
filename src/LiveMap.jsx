import React, { useState, useRef, useCallback, useEffect, useMemo, forwardRef, useImperativeHandle } from 'react';
import Map, { Marker, Source, Layer } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { ChevronLeft, Search, Mic, Layers, Plus, Minus, Locate, TriangleAlert, CornerDownRight, ArrowUp, X, Sun, Moon, Car, Train, ChevronRight } from 'lucide-react';
import { POIS } from './data/pois';

const CIRCUIT_CENTER = { lng: 2.2611, lat: 41.5700 };
const USER_LOCATION = { lat: 41.5705, lng: 2.2605 };
// Expanded south to include Montmeló station
const MAP_BOUNDS = [[2.218, 41.535], [2.285, 41.588]];

// Circuit de Barcelona-Catalunya track layout (approx. GPS trace)
const CIRCUIT_TRACK = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      // Start/Finish straight
      [2.2610, 41.5694], [2.2600, 41.5695], [2.2590, 41.5697], [2.2580, 41.5699],
      // T1 Elf
      [2.2568, 41.5702], [2.2558, 41.5706], [2.2550, 41.5710],
      // T2
      [2.2545, 41.5714], [2.2543, 41.5718],
      // T3 Renault (long right)
      [2.2543, 41.5722], [2.2546, 41.5726], [2.2552, 41.5729],
      // T4 Repsol
      [2.2560, 41.5731], [2.2568, 41.5732], [2.2576, 41.5731],
      // T5 Seat (left)
      [2.2585, 41.5728], [2.2592, 41.5724], [2.2598, 41.5720],
      // T6
      [2.2605, 41.5718], [2.2612, 41.5717],
      // T7-T8 chicane (uphill)
      [2.2620, 41.5715], [2.2628, 41.5712], [2.2635, 41.5708],
      // T9 Campsa (fast right)
      [2.2640, 41.5703], [2.2642, 41.5698], [2.2640, 41.5693],
      // T10 La Caixa
      [2.2636, 41.5688], [2.2630, 41.5684], [2.2624, 41.5681],
      // T11-T12 (south section)
      [2.2618, 41.5678], [2.2612, 41.5676], [2.2606, 41.5675],
      // T13-T14 New Holland
      [2.2598, 41.5675], [2.2590, 41.5677], [2.2584, 41.5680],
      // Back to Start/Finish
      [2.2580, 41.5683], [2.2578, 41.5686], [2.2580, 41.5689],
      [2.2585, 41.5691], [2.2595, 41.5693], [2.2610, 41.5694],
    ],
  },
};

// Circuit boundary polygon (enclosing the facility)
const CIRCUIT_BOUNDARY = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [[
      [2.2530, 41.5670], [2.2530, 41.5740], [2.2650, 41.5740],
      [2.2650, 41.5670], [2.2530, 41.5670],
    ]],
  },
};

// Turn labels
const TURN_LABELS = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { label: 'T1 Elf' }, geometry: { type: 'Point', coordinates: [2.2555, 41.5708] } },
    { type: 'Feature', properties: { label: 'T3' }, geometry: { type: 'Point', coordinates: [2.2542, 41.5725] } },
    { type: 'Feature', properties: { label: 'T4' }, geometry: { type: 'Point', coordinates: [2.2568, 41.5734] } },
    { type: 'Feature', properties: { label: 'T5 Seat' }, geometry: { type: 'Point', coordinates: [2.2592, 41.5727] } },
    { type: 'Feature', properties: { label: 'T7-8' }, geometry: { type: 'Point', coordinates: [2.2628, 41.5715] } },
    { type: 'Feature', properties: { label: 'T9 Campsa' }, geometry: { type: 'Point', coordinates: [2.2644, 41.5698] } },
    { type: 'Feature', properties: { label: 'T10 La Caixa' }, geometry: { type: 'Point', coordinates: [2.2634, 41.5683] } },
    { type: 'Feature', properties: { label: 'T14' }, geometry: { type: 'Point', coordinates: [2.2586, 41.5677] } },
  ],
};

// ────────────────────────────────────────────────
// Real POIs around Circuit de Barcelona-Catalunya (Fetched remotely)
// ────────────────────────────────────────────────

// Category emoji & labels for filter chips
const CATEGORIES = [
  { key: 'tribuna', icon: '🏟️', label: 'Tribunas' },
  { key: 'menjar', icon: '🍽️', label: 'Comida' },
  { key: 'servei', icon: '🚻', label: 'Servicios' },
  { key: 'transport', icon: '🚆', label: 'Transporte' },
  { key: 'parking', icon: '🅿️', label: 'Parking' },
  { key: 'accés', icon: '🚪', label: 'Accesos' },
  { key: 'experiència', icon: '🎯', label: 'Experiencias' },
  { key: 'store', icon: '🛍️', label: 'Tiendas' },
];

// ── POI Clustering ──────────────────────────────────────────────────────────
// Grid-based proximity clustering. Groups POIs of the same category that
// fall within the same grid cell at low zoom levels.
function computeClusters(pois, zoom) {
  if (zoom >= 15.5) return pois.map(p => ({ ...p, _isCluster: false, _count: 1 }));
  // Grid resolution: larger = more aggressive clustering
  const gridSize = zoom < 14 ? 0.006 : 0.003;
  const cells = {};
  pois.forEach(poi => {
    const cx = Math.floor(poi.lng / gridSize);
    const cy = Math.floor(poi.lat / gridSize);
    const key = `${poi.cat}_${cx}_${cy}`;
    if (!cells[key]) cells[key] = [];
    cells[key].push(poi);
  });
  const result = [];
  Object.values(cells).forEach(group => {
    if (group.length === 1) {
      result.push({ ...group[0], _isCluster: false, _count: 1 });
    } else {
      // Use centroid for cluster position
      const lng = group.reduce((s, p) => s + p.lng, 0) / group.length;
      const lat = group.reduce((s, p) => s + p.lat, 0) / group.length;
      result.push({
        ...group[0],
        id: `cluster_${group[0].cat}_${lng}_${lat}`,
        lng, lat,
        _isCluster: true,
        _count: group.length,
        _members: group,
      });
    }
  });
  return result;
}

// SVG icon path resolver — custom filenames for some POIs, fall back to category name
function resolveIconSrc(poi) {
  const overrides = { rodalies: 'rodaliesrenfe', bus_e26: 'sagales' };
  const name = overrides[poi.id] || poi.cat;
  return `/poi-icons/${name}.svg`;
}

function PoiIcon({ poi, size = 14 }) {
  const [useSvg, setUseSvg] = React.useState(true);
  const src = resolveIconSrc(poi);
  if (useSvg) {
    return <img src={src} width={size} height={size} alt={poi.cat} onError={() => setUseSvg(false)} className="object-contain" />;
  }
  return <span style={{ fontSize: size - 2 }}>{poi.emoji}</span>;
}

// Dijkstra Graph Router for internal paths
function calculateInternalRoute(origin, dest, pathsFeatureCollection) {
  if (!pathsFeatureCollection || !pathsFeatureCollection.features.length) {
     return null; // No custom paths available
  }

  // 1. Extract all nodes and edges from LineStrings
  const nodes = [];
  const edges = [];
  
  const getDistance = (p1, p2) => {
    // Haversine formula for distance in meters
    const R = 6371e3;
    const φ1 = p1[1] * Math.PI/180;
    const φ2 = p2[1] * Math.PI/180;
    const Δφ = (p2[1]-p1[1]) * Math.PI/180;
    const Δλ = (p2[0]-p1[0]) * Math.PI/180;
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const findOrAddNode = (coord) => {
     let idx = nodes.findIndex(n => Math.abs(n[0] - coord[0]) < 0.00005 && Math.abs(n[1] - coord[1]) < 0.00005);
     if (idx === -1) {
        nodes.push(coord);
        idx = nodes.length - 1;
     }
     return idx;
  };

  pathsFeatureCollection.features.forEach(f => {
     if (f.geometry.type === 'LineString') {
        const coords = f.geometry.coordinates;
        for (let i = 0; i < coords.length - 1; i++) {
           const u = findOrAddNode(coords[i]);
           const v = findOrAddNode(coords[i+1]);
           const dist = getDistance(nodes[u], nodes[v]);
           edges.push({ u, v, w: dist });
           edges.push({ u: v, v: u, w: dist }); // undirected
        }
     }
  });

  if (nodes.length === 0) return null;

  // 2. Find nearest graph nodes to origin and dest
  let startNode = 0, endNode = 0;
  let minDistStart = Infinity, minDistEnd = Infinity;
  
  nodes.forEach((n, idx) => {
     const dStart = getDistance([origin.lng, origin.lat], n);
     const dEnd = getDistance([dest.lng, dest.lat], n);
     if (dStart < minDistStart) { minDistStart = dStart; startNode = idx; }
     if (dEnd < minDistEnd) { minDistEnd = dEnd; endNode = idx; }
  });

  // 3. Dijkstra
  const distances = Array(nodes.length).fill(Infinity);
  const previous = Array(nodes.length).fill(null);
  const unvisited = new Set(nodes.map((_, i) => i));
  
  distances[startNode] = 0;

  while (unvisited.size > 0) {
     let current = null;
     let minD = Infinity;
     for (let node of unvisited) {
        if (distances[node] < minD) {
           minD = distances[node];
           current = node;
        }
     }
     
     if (current === null || current === endNode) break;
     unvisited.delete(current);

     const neighbors = edges.filter(e => e.u === current);
     for (let edge of neighbors) {
        if (!unvisited.has(edge.v)) continue;
        const alt = distances[current] + edge.w;
        if (alt < distances[edge.v]) {
           distances[edge.v] = alt;
           previous[edge.v] = current;
        }
     }
  }

  // 4. Reconstruct path
  if (previous[endNode] === null && startNode !== endNode) return null; // No route

  const pathCoords = [];
  let curr = endNode;
  while (curr !== null) {
     pathCoords.unshift(nodes[curr]);
     curr = previous[curr];
  }

  // Prepend actual origin, append actual dest
  const fullCoords = [
     [origin.lng, origin.lat],
     ...pathCoords,
     [dest.lng, dest.lat]
  ];

  const totalDist = distances[endNode] + minDistStart + minDistEnd;

  return {
      geojson: { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: fullCoords }, properties: {} }] },
      duration: Math.round(totalDist / 80), // approx 80 meters per minute walking (~4.8 km/h)
      distance: Math.round(totalDist),
      steps: [{ instruction: 'Sigue la ruta marcada en el mapa', distance: Math.round(totalDist), duration: Math.round(totalDist / 80) }]
  };
}

// Translate OSRM maneuver to Spanish instruction
function translateManeuver(maneuver, streetName) {
  const name = streetName || 'el camino';
  const types = {
    'depart': `Sal hacia ${name}`,
    'arrive': `Llegas a tu destino`,
    'turn': '',
    'new name': `Continúa por ${name}`,
    'merge': `Incorpórate a ${name}`,
    'fork': '',
    'end of road': '',
    'continue': `Continúa por ${name}`,
    'roundabout': `Entra en la rotonda`,
  };
  const mods = {
    'left': 'Gira a la izquierda',
    'right': 'Gira a la derecha',
    'slight left': 'Gira ligeramente a la izquierda',
    'slight right': 'Gira ligeramente a la derecha',
    'sharp left': 'Gira fuerte a la izquierda',
    'sharp right': 'Gira fuerte a la derecha',
    'straight': 'Sigue recto',
    'uturn': 'Da la vuelta',
  };
  if (maneuver.type === 'depart') return types['depart'];
  if (maneuver.type === 'arrive') return types['arrive'];
  const mod = mods[maneuver.modifier] || '';
  const base = types[maneuver.type];
  if (base) return base;
  return mod ? `${mod} hacia ${name}` : `Continúa por ${name}`;
}

// Mapbox token & styles
const MAPBOX_TOKEN = 'pk.eyJ1IjoiZmFvbnNvNTYiLCJhIjoiY21tbnBpeGdyMDZkcTJycjh3eXF3MXQzcyJ9.AiCAGvSpelj_bbZzyOQ2Kw';

const MAPBOX_STYLES = {
  normal_dia:    'mapbox://styles/mapbox/streets-v12',
  normal_noche:  'mapbox://styles/mapbox/dark-v11',
  satellite_dia:   'mapbox://styles/mapbox/satellite-streets-v12',
  satellite_noche: 'mapbox://styles/mapbox/satellite-streets-v12',
};

function getMapStyle(mapType, brightness) {
  return MAPBOX_STYLES[`${mapType}_${brightness}`] || MAPBOX_STYLES.normal_dia;
}

// Renfe Rodalies R2 Nord timetable (simplified)
const TRAIN_SCHEDULE = [
  { line: 'R2 Nord', dest: 'Barcelona Passeig de Gràcia', times: ['09:15', '09:45', '10:15', '10:45', '11:15', '11:45'] },
  { line: 'R2 Nord', dest: 'Maçanet-Massanes', times: ['09:22', '09:52', '10:22', '10:52', '11:22', '11:52'] },
];
// Bus E26 timetable (simplified)
const BUS_SCHEDULE = [
  { line: 'E26', dest: 'Parets del Vallès', times: ['09:30', '10:00', '10:30', '11:00', '11:30', '12:00'] },
  { line: 'E26', dest: 'Mollet del Vallès', times: ['09:35', '10:05', '10:35', '11:05', '11:35', '12:05'] },
];

const LiveMap = forwardRef(function LiveMap({ onSOS, onChat, onNotImplemented, isListening, onVoiceInput }, ref) {
  const mapRef = useRef(null);
  const chipsRef = useRef(null);
  const chipsDrag = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const [selectedPOI, setSelectedPOI] = useState(null);
  const [routeMode, setRouteMode] = useState('fastest');
  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [ALL_POIS, setALL_POIS] = useState([]);
  const [activeTab, setActiveTab] = useState('Descripción');
  const [previewInstruction, setPreviewInstruction] = useState(null); // { text, dist } shown during preview
  const [walkablePaths, setWalkablePaths] = useState({ type: 'FeatureCollection', features: [] });

  // Load real POIs from our local injected database or API
  const loadPois = useCallback(() => {
     fetch('/api/pois.php')
      .then(res => res.json())
      .then(data => {
         if (!data.error && Array.isArray(data)) {
            setALL_POIS(data.length > 0 ? data : POIS);
         }
      })
      .catch(err => {
         console.error('Failed to load POIs from API, falling back to static:', err);
         setALL_POIS(POIS);
      });
  }, []);

  // Load walkable paths for internal routing
  const loadPaths = useCallback(() => {
     fetch('/api/paths.php')
      .then(res => res.json())
      .then(data => {
         if (data && data.type === 'FeatureCollection') {
            setWalkablePaths(data);
         }
      })
      .catch(err => console.error('Failed to load walkable paths:', err));
  }, []);

  useEffect(() => {
    // Initial Load
    loadPois();
    loadPaths();

    // Listen to changes from AdminPanel directly if on same browser, otherwise relies on reload
    window.addEventListener('storage', loadPois);
    return () => window.removeEventListener('storage', loadPois);
  }, [loadPois, loadPaths]);

  // Map settings
  const [mapType, setMapType] = useState('normal'); // 'normal' | 'satellite'
  const [map3D, setMap3D] = useState(true);
  const [mapBrightness, setMapBrightness] = useState('dia'); // 'dia' | 'noche'
  const [showSettings, setShowSettings] = useState(false);
  const [mapZoom, setMapZoom] = useState(14.5);

  // Bottom sheet phases: 'peek' (80px), 'half' (240px), 'full' (calc), 'navigate' (calc)
  const [sheetPhase, setSheetPhase] = useState('peek');
  const [sheetHeight, setSheetHeight] = useState(80);
  const [isDragging, setIsDragging] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [routeData, setRouteData] = useState(null); // { geojson, duration, distance, steps }

  // Volver (return home) state
  const [volverMode, setVolverMode] = useState(null); // null | 'selector' | 'coche' | 'tp'
  const [volverParkingId, setVolverParkingId] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  
  // Preview State
  const [isPreviewing, setIsPreviewing] = useState(false);
  const animationRef = useRef(null);
  const previewStateRef = useRef({ phase: 0, coords: [] });

  const dragStartY = useRef(0);
  const dragStartHeight = useRef(0);
  const SNAP_PEEK = 80;
  const SNAP_HALF = 260;
  const SNAP_FULL = typeof window !== 'undefined' ? window.innerHeight - 160 : 600;
  const SNAP_NAV = typeof window !== 'undefined' ? window.innerHeight - 160 : 600;

  const currentStyle = getMapStyle(mapType, mapBrightness);

  const filteredPOIs = useMemo(() => ALL_POIS.filter(poi => {
    // Hide markers dynamically based on zoom to prevent clutter
    if (!searchText.trim()) {
      if (mapZoom < 14.3) return false;
      if (mapZoom < 15.0 && !['accés', 'parking', 'tribuna'].includes(poi.cat)) return false;
      if (mapZoom < 15.8 && poi.cat === 'servei' && poi.id.startsWith('wc_')) return false; // Bathrooms only at high zoom
    }
    if (activeFilter && poi.cat !== activeFilter) return false;
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      return poi.name.toLowerCase().includes(q) || poi.fullName.toLowerCase().includes(q) || poi.cat.toLowerCase().includes(q);
    }
    return true;
  }), [ALL_POIS, searchText, activeFilter, mapZoom]);

  const visiblePOIs = useMemo(() => computeClusters(filteredPOIs, mapZoom), [filteredPOIs, mapZoom]);
  const parkingPOIs = useMemo(() => ALL_POIS.filter(p => p.cat === 'parking'), [ALL_POIS]);

  const searchResults = searchText.trim().length >= 2
    ? ALL_POIS.filter(p => p.name.toLowerCase().includes(searchText.toLowerCase()) || p.fullName.toLowerCase().includes(searchText.toLowerCase()))
    : [];

  const handleMarkerClick = useCallback((poi) => {
    setSelectedPOI(poi);
    setSheetPhase('half');
    setSheetHeight(SNAP_HALF);
    setBookmarked(false);
    setRouteData(null);
    setSearchOpen(false);
    setSearchText('');
    if (mapRef.current) {
      mapRef.current.flyTo({ center: [poi.lng, poi.lat], zoom: 16, pitch: map3D ? 50 : 0, duration: 1000 });
    }
  }, [map3D]);

  const handleCloseNavigation = useCallback(() => {
    // Stop preview if active
    if (isPreviewing) stopPreview();

    // If in navigate phase, go back to detail view first
    if (sheetPhase === 'navigate') {
      setSheetPhase('half');
      setSheetHeight(SNAP_HALF);
      setRouteData(null);
      return;
    }
    // Otherwise close entirely
    setSelectedPOI(null);
    setSheetPhase('peek');
    setRouteData(null);
    if (mapRef.current) {
      mapRef.current.flyTo({ center: [CIRCUIT_CENTER.lng, CIRCUIT_CENTER.lat], zoom: 14.5, pitch: map3D ? 45 : 0, bearing: -20, duration: 1000 });
    }
  }, [map3D, sheetPhase]);

  useEffect(() => {
    if (mapRef.current) mapRef.current.easeTo({ pitch: map3D ? 45 : 0, duration: 500 });
  }, [map3D]);

  // Drag support
  const onDragStart = useCallback((clientY) => {
    setIsDragging(true);
    dragStartY.current = clientY;
    dragStartHeight.current = sheetHeight;
  }, [sheetHeight]);

  const onDragMove = useCallback((clientY) => {
    if (!isDragging) return;
    const delta = dragStartY.current - clientY;
    const newH = Math.max(SNAP_PEEK, Math.min(SNAP_FULL, dragStartHeight.current + delta));
    setSheetHeight(newH);
  }, [isDragging, SNAP_FULL]);

  const onDragEnd = useCallback(() => {
    setIsDragging(false);
    // When in navigate phase, only snap between nav-peek and nav-full
    if (sheetPhase === 'navigate') {
      setSheetHeight(prev => {
        if (prev < (SNAP_PEEK + SNAP_NAV) / 2) return SNAP_PEEK; // drag down goes to peek bar, keeps route
        return SNAP_NAV;
      });
      return;
    }
    // Normal phases: peek / half / full
    setSheetHeight(prev => {
      if (prev < (SNAP_PEEK + SNAP_HALF) / 2) { setSheetPhase('peek'); return SNAP_PEEK; }
      if (prev < (SNAP_HALF + SNAP_FULL) / 2) { setSheetPhase('half'); return SNAP_HALF; }
      setSheetPhase('full'); return SNAP_FULL;
    });
  }, [SNAP_FULL, SNAP_NAV, sheetPhase]);

  useEffect(() => {
    if (!isDragging) return;
    const hm = (e) => onDragMove(e.clientY);
    const hu = () => onDragEnd();
    window.addEventListener('mousemove', hm);
    window.addEventListener('mouseup', hu);
    return () => { window.removeEventListener('mousemove', hm); window.removeEventListener('mouseup', hu); };
  }, [isDragging, onDragMove, onDragEnd]);

  // Start navigation: calculate internal custom route
  const startNavigation = useCallback(async (poi) => {
    setRouteLoading(true);
    setSheetPhase('navigate');
    setSheetHeight(SNAP_NAV);
    
    // Fall back to old routing behaviour if there are no walkable paths defined by admin yet
    let data;
    if (walkablePaths.features.length > 0) {
       data = calculateInternalRoute(USER_LOCATION, poi, walkablePaths);
    } else {
       data = {
          geojson: { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: [[USER_LOCATION.lng, USER_LOCATION.lat], [poi.lng, poi.lat]] }, properties: {} }] },
          duration: 5,
          distance: 400,
          steps: [{ instruction: 'Sigue la línea recta hasta el destino (rutas no disponibles)', distance: 400, duration: 5 }]
       };
    }
    
    if (data) {
      setRouteData(data);
      // Fit map to show the entire route
      if (mapRef.current) {
        const coords = data.geojson.features[0]?.geometry?.coordinates;
        if (coords && coords.length) {
          const lngs = coords.map(c => c[0]);
          const lats = coords.map(c => c[1]);
          mapRef.current.fitBounds(
            [[Math.min(...lngs) - 0.002, Math.min(...lats) - 0.002],
             [Math.max(...lngs) + 0.002, Math.max(...lats) + 0.002]],
            { padding: { top: 100, bottom: 200, left: 40, right: 40 }, duration: 1000 }
          );
        }
      }
      // Auto-collapse sheet so user can see the route
      setTimeout(() => { setSheetHeight(SNAP_PEEK); }, 300);
    } else {
      alert("No se ha podido calcular una ruta (quizás el destino está muy lejos de los viales).");
      setSheetPhase('full');
      setSheetHeight(SNAP_FULL);
    }
    setRouteLoading(false);
  }, [SNAP_NAV, SNAP_PEEK, SNAP_FULL, walkablePaths]);

  const stopPreview = useCallback(() => {
    setIsPreviewing(false);
    setPreviewInstruction(null);
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (mapRef.current && routeData) {
      const coords = routeData.geojson.features[0]?.geometry?.coordinates || [];
      if (coords.length) {
        let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;
        coords.forEach(c => {
          if (c[0] < minLng) minLng = c[0]; if (c[0] > maxLng) maxLng = c[0];
          if (c[1] < minLat) minLat = c[1]; if (c[1] > maxLat) maxLat = c[1];
        });
        mapRef.current.fitBounds([[minLng, minLat], [maxLng, maxLat]], { padding: 80, duration: 1000, pitch: map3D ? 45 : 0, bearing: 0 });
      }
    }
  }, [routeData, map3D]);

  const startPreview = useCallback(() => {
    if (!mapRef.current || !routeData) return;
    setIsPreviewing(true);
    setPreviewInstruction(null);
    setSheetHeight(SNAP_PEEK);

    const coords = routeData.geojson.features[0]?.geometry?.coordinates || [];
    if (!coords.length) { setIsPreviewing(false); return; }
    const steps = routeData.steps || [];
    const animationSpeed = 0.000035; // realistic walking speed ~1.4 m/s
    
    // Flatten segments
    let segments = [];
    let stepIndex = 0;
    let accumulatedDist = 0;
    for (let i = 0; i < coords.length - 1; i++) {
        const p1 = coords[i];
        const p2 = coords[i+1];
        // Calculate distance and bearing
        const dLng = p2[0] - p1[0];
        const dLat = p2[1] - p1[1];
        const dist = Math.sqrt(dLng * dLng + dLat * dLat);
        const bearing = Math.atan2(dLng, dLat) * (180 / Math.PI);
        if (dist > 0.00001) {
            accumulatedDist += dist * 100000; // rough approx to meters for triggering steps
            // Check if we hit a new step
            let stepText = null;
            if (stepIndex < steps.length && accumulatedDist >= steps[stepIndex].distance) {
               stepText = steps[stepIndex].instruction;
               accumulatedDist = 0;
               stepIndex++;
            }
            segments.push({ p1, p2, dist, bearing, dLng, dLat, stepText });
        }
    }
    
    if (segments.length === 0) return;

    previewStateRef.current = {
        segmentIndex: 0,
        progress: 0,
        segments: segments
    };

    // Helper for TTS + visual instruction
    const speak = (text, dist) => {
        setPreviewInstruction({ text, dist });
        if (!window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'es-ES';
        utterance.rate = 0.95;
        utterance.pitch = 1.1;
        const voices = window.speechSynthesis.getVoices();
        const esVoice = voices.find(v => v.lang.startsWith('es') && (v.name.includes('Female') || v.name.includes('Monica') || v.name.includes('Laura')));
        if (esVoice) utterance.voice = esVoice;
        window.speechSynthesis.speak(utterance);
    };

    // Initial setup for the first segment
    const startSegment = segments[0];
    mapRef.current.jumpTo({
        center: startSegment.p1,
        zoom: 18.5,
        pitch: 70,
        bearing: startSegment.bearing
    });

    // Speak initial instruction if exists
    if (startSegment.stepText) speak(startSegment.stepText, null);
    else speak('Iniciando ruta hacia ' + selectedPOI.name, null);

    let lastTime = performance.now();

    const frame = (time) => {
        if (!previewStateRef.current) return;
        const state = previewStateRef.current;
        const dt = time - lastTime;
        lastTime = time;

        const currentSegment = state.segments[state.segmentIndex];
        
        // Advance progress
        state.progress += (animationSpeed * dt) / currentSegment.dist;

        if (state.progress >= 1) {
            // Move to next segment
            state.segmentIndex++;
            state.progress = 0;
            if (state.segmentIndex >= state.segments.length) {
                // Done
                speak('Has llegado a tu destino.', 0);
                setPreviewInstruction(null);
                stopPreview();
                return;
            }
            // Trigger TTS if this segment has a step instruction
            const nextStep = state.segments[state.segmentIndex];
            if (nextStep?.stepText) speak(nextStep.stepText, nextStep.dist);
            else setPreviewInstruction(null);
        }

        const seg = state.segments[state.segmentIndex];
        // Interpolate position
        const lng = seg.p1[0] + seg.dLng * state.progress;
        const lat = seg.p1[1] + seg.dLat * state.progress;

        // Animate camera
        if (mapRef.current) {
            mapRef.current.jumpTo({
                center: [lng, lat],
                zoom: 18.5,
                pitch: 70,
                bearing: seg.bearing
            });
        }

        animationRef.current = requestAnimationFrame(frame);
    };

    animationRef.current = requestAnimationFrame(frame);

  }, [routeData, SNAP_PEEK, stopPreview]);

  // Cleanup map animation
  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const routeGeoJSON = routeData?.geojson || null;
  const totalTime = routeData ? routeData.duration + (routeMode === 'less_crowded' ? 3 : 0) : (selectedPOI ? selectedPOI.time : 0);
  const totalDistance = routeData ? routeData.distance : (selectedPOI ? selectedPOI.distance : 0);
  const arrivalTime = () => { const n = new Date(); n.setMinutes(n.getMinutes() + totalTime); return n.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); };

  // Expose findAndNavigatePOI for 'IR A [POI]' voice command from App.jsx
  useImperativeHandle(ref, () => ({
    findAndNavigatePOI(query) {
      const match = ALL_POIS.find(p =>
        p.name.toLowerCase().includes(query) ||
        p.fullName.toLowerCase().includes(query) ||
        p.shortName?.toLowerCase().includes(query)
      );
      if (!match) return null;
      handleMarkerClick(match);
      setTimeout(() => startNavigation(match), 400);
      return match.name;
    }
  }), [ALL_POIS, handleMarkerClick, startNavigation]);

  return (
    <div className="relative w-full h-full">
      {/* MAP */}
      <div className="absolute inset-0 z-0">
        <Map ref={mapRef}
          initialViewState={{ longitude: CIRCUIT_CENTER.lng, latitude: CIRCUIT_CENTER.lat, zoom: 14.5, pitch: 45, bearing: -20 }}
          onZoom={(e) => setMapZoom(e.viewState.zoom)}
          maxBounds={MAP_BOUNDS}
          style={{ width: '100%', height: '100%' }}
          mapStyle={currentStyle}
          mapboxAccessToken={MAPBOX_TOKEN}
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
              try { map.setLayoutProperty(id, 'visibility', 'none'); } catch (_) {}
            });
            const container = map.getContainer();
            const ro = new ResizeObserver(() => map.resize());
            ro.observe(container);
            map.resize();
          }}
        >





          {/* Turn labels removed per user request */}

          {/* Enhanced building outlines for circuit area */}
          {mapType !== 'satellite' && (
            <Layer
              id="buildings-outline"
              source="composite"
              source-layer="building"
              type="line"
              minzoom={15}
              paint={{
                'line-color': mapBrightness === 'noche' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.15)',
                'line-width': 1,
              }}
            />
          )}

          {/* Enhanced paths/walkways */}
          {mapType !== 'satellite' && (
            <Layer
              id="paths-highlight"
              source="composite"
              source-layer="road"
              type="line"
              filter={['in', 'class', 'path', 'footway', 'pedestrian', 'steps']}
              minzoom={15}
              paint={{
                'line-color': mapBrightness === 'noche' ? 'rgba(225,6,0,0.2)' : 'rgba(225,6,0,0.15)',
                'line-width': 2,
                'line-dasharray': [2, 1],
              }}
            />
          )}

          {/* 3D Buildings layer */}
          {map3D && (
            <Layer
              id="3d-buildings"
              source="composite"
              source-layer="building"
              type="fill-extrusion"
              minzoom={14}
              paint={{
                'fill-extrusion-color': mapBrightness === 'noche' ? '#1a1f35' : '#d4cfc9',
                'fill-extrusion-height': ['coalesce', ['get', 'height'], 8],
                'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0],
                'fill-extrusion-opacity': 0.7,
              }}
            />
          )}

          {/* Render Route layer ON TOP of all map vector data */}
          {routeGeoJSON && (
            <Source id="route" type="geojson" data={routeGeoJSON}>
              <Layer id="route-bg" type="line" layout={{'line-join': 'round', 'line-cap': 'round'}} paint={{ 'line-color': '#e10600', 'line-width': 8, 'line-opacity': 0.3 }} />
              <Layer id="route-fg" type="line" layout={{'line-join': 'round', 'line-cap': 'round'}} paint={{ 'line-color': '#e10600', 'line-width': 5, 'line-opacity': 1 }} />
            </Source>
          )}

          <Marker longitude={USER_LOCATION.lng} latitude={USER_LOCATION.lat} anchor="center">
            <div className="flex flex-col items-center">
              <div className="relative">
                <div className="w-4 h-4 bg-[#e10600] rounded-full shadow-[0_0_0_6px_rgba(225,6,0,0.25)] animate-pulse z-10 relative"></div>
                <div className="absolute inset-0 w-4 h-4 bg-[#e10600] rounded-full animate-ping opacity-30"></div>
              </div>
              <div className="mt-1 bg-black/80 backdrop-blur-sm px-2 py-0.5 rounded text-white text-[10px] font-bold shadow-lg">Tú</div>
            </div>
          </Marker>

          {visiblePOIs.map(poi => (
            <Marker key={poi.id} longitude={poi.lng} latitude={poi.lat} anchor="center"
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                if (poi._isCluster) {
                  // Zoom in to dissolve cluster
                  mapRef.current?.flyTo({ center: [poi.lng, poi.lat], zoom: mapZoom + 1.5, duration: 600 });
                } else {
                  handleMarkerClick(poi);
                }
              }}>
              {poi._isCluster ? (
                // ── Cluster Marker ──
                <div className="flex flex-col items-center cursor-pointer">
                  <div className="relative flex flex-col items-center">
                    <PoiIcon poi={poi} size={Math.round(28 + (mapZoom - 14) * 3)} />
                    <span className="absolute -top-2 -right-2 bg-[#e10600] text-white text-[8px] font-black rounded-full w-5 h-5 flex items-center justify-center shadow">
                      {poi._count}
                    </span>
                  </div>
                </div>
              ) : (
                // ── Individual POI Marker ──
                <div className="flex flex-col items-center cursor-pointer active:scale-95 transition-transform">
                  <PoiIcon poi={poi} size={Math.max(18, Math.round(20 + (mapZoom - 14) * 2.5))} />
                  <span className="text-[9px] font-bold mt-0.5 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] whitespace-nowrap leading-none">{poi.name}</span>
                </div>
              )}
            </Marker>
          ))}
        </Map>
      </div>

      {/* ── PREVIEW INSTRUCTION OVERLAY ── */}
      {isPreviewing && previewInstruction && (
        <div className="absolute top-24 left-4 right-4 z-30 pointer-events-none">
          <div className="bg-[#121524]/95 backdrop-blur-md rounded-2xl px-4 py-3 border border-white/10 shadow-xl flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#e10600] flex items-center justify-center shrink-0 mt-0.5">
              <CornerDownRight size={14} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold text-[14px] leading-snug">{previewInstruction.text}</p>
              {previewInstruction.dist != null && (
                <p className="text-white/40 text-[11px] mt-0.5">En {previewInstruction.dist}m</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOP BAR */}
      <div className="relative z-20 px-3 pt-12 pb-2 pointer-events-none">
        {selectedPOI && sheetPhase === 'navigate' && (
          <div className="pointer-events-auto">
            {/* Origin -> Destination Box */}
            <div className="bg-[#121524]/95 backdrop-blur-md rounded-2xl p-4 mb-4 border border-white/10 shadow-xl">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex flex-col items-center gap-1">
                  <div className="w-3.5 h-3.5 rounded-full border-[2.5px] border-white/60"></div>
                  <div className="w-0.5 h-6 bg-white/20"></div>
                  <div className="w-3.5 h-3.5 rounded-full bg-[#e10600]"></div>
                </div>
                <div className="flex-1 space-y-3">
                  <div>
                    <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-0.5">DESDE</p>
                    <p className="text-white text-[14px] font-bold">Mi ubicación</p>
                  </div>
                  <div>
                    <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-0.5">HASTA</p>
                    <p className="text-white text-[14px] font-bold">{selectedPOI.shortName || selectedPOI.name}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {!selectedPOI && (
          <>
            <div className="flex items-center gap-2 mb-2 pointer-events-auto">
              <div className="flex-1 flex items-center gap-2 bg-[#121524]/90 backdrop-blur-md rounded-xl px-3 py-2.5 border border-white/10 shadow-lg">
                <Search size={16} className="text-white/50" strokeWidth={2} />
                <input type="text" placeholder="Busca tribunas, servicios, transporte..." value={searchText}
                  onChange={e => { setSearchText(e.target.value); setSearchOpen(true); }}
                  onFocus={() => setSearchOpen(true)}
                  className="flex-1 bg-transparent text-white text-[14px] placeholder-white/40 outline-none" />
                {searchText && (
                  <button onClick={() => { setSearchText(''); setSearchOpen(false); }} className="text-white/40 hover:text-white transition-colors">
                    <X size={14} />
                  </button>
                )}
                <button onClick={onVoiceInput} className={`p-1 rounded-full ${isListening ? 'text-[#e10600] animate-pulse' : 'text-white/60 hover:text-white'} transition-colors`}>
                  <Mic size={16} strokeWidth={2} />
                </button>
              </div>
              <button onClick={onSOS} className="w-11 h-11 bg-[#e10600] rounded-full flex items-center justify-center shadow-[0_4px_16px_rgba(225,6,0,0.5)] active:scale-95 transition-transform">
                <span className="text-white font-black text-[12px] tracking-tight">SOS</span>
              </button>
            </div>

            {/* Search results dropdown */}
            {searchOpen && searchResults.length > 0 && (
              <div className="bg-[#121524]/95 backdrop-blur-md rounded-xl border border-white/10 shadow-xl mb-2 max-h-52 overflow-y-auto pointer-events-auto">
                {searchResults.map(poi => (
                  <button key={poi.id} onClick={() => handleMarkerClick(poi)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-colors text-left border-b border-white/5 last:border-0">
                    <span className="text-[18px]">{poi.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-[13px] font-semibold truncate">{poi.name}</p>
                      <p className="text-white/40 text-[11px] truncate">{poi.fullName}</p>
                    </div>
                    <span className="text-white/30 text-[11px] shrink-0">{poi.distance}m</span>
                  </button>
                ))}
              </div>
            )}

            {/* Filter chips — drag-scrollable */}
            <div ref={chipsRef}
              className="flex gap-2 pb-1 overflow-x-auto scrollbar-hide select-none cursor-grab active:cursor-grabbing pointer-events-auto"
              onMouseDown={(e) => {
                chipsDrag.current = { active: true, startX: e.pageX - chipsRef.current.offsetLeft, scrollLeft: chipsRef.current.scrollLeft };
              }}
              onMouseMove={(e) => {
                if (!chipsDrag.current.active) return;
                e.preventDefault();
                const x = e.pageX - chipsRef.current.offsetLeft;
                chipsRef.current.scrollLeft = chipsDrag.current.scrollLeft - (x - chipsDrag.current.startX);
              }}
              onMouseUp={() => { chipsDrag.current.active = false; }}
              onMouseLeave={() => { chipsDrag.current.active = false; }}
            >
              {CATEGORIES.map(c => (
                <button key={c.key}
                  onClick={() => setActiveFilter(prev => prev === c.key ? null : c.key)}
                  className={`flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 rounded-full whitespace-nowrap shadow active:scale-95 transition-all ${
                    activeFilter === c.key
                      ? 'bg-[#e10600] text-white border border-[#e10600]'
                      : 'bg-[#121524]/90 backdrop-blur-md text-white border border-white/10'
                  }`}>
                  <span>{c.icon}</span>{c.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* LEFT CONTROLS */}
      {!selectedPOI && (
        <div className="absolute left-3 bottom-[90px] z-20 flex flex-col gap-2 transition-all">
          <button onClick={() => setShowSettings(s => !s)} className="w-10 h-10 bg-[#121524]/90 backdrop-blur-md rounded-xl border border-white/10 flex items-center justify-center shadow-lg active:scale-95 transition-transform">
            <Layers size={18} className="text-white" strokeWidth={1.5} />
          </button>
          <button onClick={() => mapRef.current?.zoomIn({ duration: 300 })} className="w-10 h-10 bg-[#121524]/90 backdrop-blur-md rounded-t-xl border border-white/10 flex items-center justify-center shadow active:scale-95 transition-transform">
            <Plus size={18} className="text-white" strokeWidth={2} />
          </button>
          <button onClick={() => mapRef.current?.zoomOut({ duration: 300 })} className="w-10 h-10 bg-[#121524]/90 backdrop-blur-md rounded-b-xl border-x border-b border-white/10 flex items-center justify-center shadow active:scale-95 transition-transform -mt-1">
            <Minus size={18} className="text-white" strokeWidth={2} />
          </button>
        </div>
      )}

      {/* MAP SETTINGS PANEL */}
      {showSettings && !selectedPOI && (
        <div className="absolute left-3 bottom-[220px] z-30 w-56 bg-[#121524]/95 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl p-4">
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

      {/* RIGHT CONTROLS */}
      {!selectedPOI && (
        <div className="absolute right-3 bottom-[90px] z-20 flex flex-col gap-2 transition-all">
          {/* Volver button */}
          <button onClick={() => setVolverMode('selector')}
            className="w-11 h-11 rounded-full bg-[#252639] border border-white/10 flex items-center justify-center shadow-xl active:scale-95 transition-transform">
            <ChevronLeft size={18} className="text-white" />
          </button>
          <button onClick={onChat} className="w-11 h-11 rounded-full bg-[#252639] border border-white/10 flex items-center justify-center shadow-xl active:scale-95 transition-transform">
            <span className="text-white font-black text-[13px] italic">IA</span>
          </button>
          <button onClick={() => { mapRef.current?.flyTo({ center: [USER_LOCATION.lng, USER_LOCATION.lat], zoom: 17, pitch: map3D ? 45 : 0, duration: 800 }); }}
            className="w-11 h-11 bg-[#121524]/90 backdrop-blur-md rounded-full border border-white/10 flex items-center justify-center shadow-lg active:scale-95 transition-transform">
            <Locate size={18} className="text-[#e10600]" strokeWidth={2} />
          </button>
        </div>
      )}

      {/* ── VOLVER MODAL ── */}
      {volverMode && (
        <div className="absolute inset-0 z-40 flex items-end justify-center pb-24 px-4">
          <div className="w-full max-w-sm bg-[#121524] rounded-3xl overflow-hidden shadow-2xl">
            {/* Header: corporate red */}
            <div className="flex items-center justify-between px-5 py-4 bg-[#e10600]">
              <h3 className="text-white font-black text-[16px] uppercase tracking-wide">
                {volverMode === 'selector' ? 'Volver al inicio' : volverMode === 'coche' ? '🚗 Ruta al Parking' : '🚆 Transporte Público'}
              </h3>
              <button onClick={() => { setVolverMode(null); setVolverParkingId(null); }}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center active:scale-95 text-white">
                <X size={14} />
              </button>
            </div>

            <div className="p-5">
              {/* ── SELECTOR TAB ── */}
              {volverMode === 'selector' && (
                <div className="flex gap-3">
                  <button onClick={() => setVolverMode('coche')}
                    className="flex-1 flex flex-col items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl py-5 active:scale-95 transition-all">
                    <span className="text-3xl">🚗</span>
                    <span className="text-white font-bold text-[13px]">Coche</span>
                    <span className="text-white/40 text-[10px] text-center">Ruta a tu parking</span>
                  </button>
                  <button onClick={() => setVolverMode('tp')}
                    className="flex-1 flex flex-col items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl py-5 active:scale-95 transition-all">
                    <span className="text-3xl">🚆</span>
                    <span className="text-white font-bold text-[13px]">Transporte</span>
                    <span className="text-white/40 text-[10px] text-center">Tren y bus</span>
                  </button>
                </div>
              )}

              {/* ── COCHE TAB ── */}
              {volverMode === 'coche' && (
                <div>
                  <p className="text-white/50 text-[11px] font-bold uppercase tracking-wider mb-3">Selecciona tu parking</p>
                  <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-hide mb-4">
                    {parkingPOIs.map(p => (
                      <button key={p.id} onClick={() => setVolverParkingId(p.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left ${
                          volverParkingId === p.id ? 'bg-[#e10600]/20 border border-[#e10600]/50' : 'bg-white/5 border border-white/5 hover:bg-white/10'
                        }`}>
                        <span className="text-xl">{p.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-bold text-[12px] truncate">{p.name}</p>
                          <p className="text-white/40 text-[10px] truncate">{p.fullName}</p>
                        </div>
                        {volverParkingId === p.id && <span className="text-[#e10600] text-[16px]">✓</span>}
                      </button>
                    ))}
                  </div>
                  <button disabled={!volverParkingId}
                    onClick={() => {
                      const poi = parkingPOIs.find(p => p.id === volverParkingId);
                      if (poi) { setVolverMode(null); handleMarkerClick(poi); setTimeout(() => startNavigation(poi), 300); }
                    }}
                    className={`w-full h-12 rounded-2xl flex items-center justify-center gap-2 font-bold text-[13px] uppercase transition-all ${
                      volverParkingId ? 'bg-[#e10600] text-white shadow-[0_4px_20px_rgba(225,6,0,0.4)] active:scale-[0.98]' : 'bg-white/10 text-white/30 cursor-not-allowed'
                    }`}>
                    <CornerDownRight size={16} /> Ir al Parking
                  </button>
                </div>
              )}

              {/* ── TRANSPORTE PÚBLICO TAB ── */}
              {volverMode === 'tp' && (
                <div className="space-y-4">
                  {/* Train */}
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">🚆</span>
                      <p className="text-white font-bold text-[13px]">Rodalies R2 Nord · Montmeló</p>
                    </div>
                    <div className="bg-white/5 rounded-xl divide-y divide-white/5 overflow-hidden mb-2">
                      {TRAIN_SCHEDULE.map((row, i) => (
                        <div key={i} className="px-3 py-2">
                          <p className="text-white/50 text-[9px] font-bold uppercase tracking-widest mb-1">→ {row.dest}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {row.times.map(t => (
                              <span key={t} className="bg-[#0078be]/20 text-[#60b3f8] text-[10px] font-bold px-2 py-0.5 rounded">{t}</span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => {
                      const poi = ALL_POIS.find(p => p.id === 'rodalies');
                      if (poi) { setVolverMode(null); handleMarkerClick(poi); setTimeout(() => startNavigation(poi), 300); }
                    }} className="w-full bg-[#0078be] text-white font-bold text-[11px] uppercase py-2 rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-transform">
                      <CornerDownRight size={14} /> Ir a la Estación
                    </button>
                  </div>

                  {/* Bus */}
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">🚌</span>
                      <p className="text-white font-bold text-[13px]">Bus E26 · Parets del Vallès</p>
                    </div>
                    <div className="bg-white/5 rounded-xl divide-y divide-white/5 overflow-hidden mb-2">
                      {BUS_SCHEDULE.map((row, i) => (
                        <div key={i} className="px-3 py-2">
                          <p className="text-white/50 text-[9px] font-bold uppercase tracking-widest mb-1">→ {row.dest}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {row.times.map(t => (
                              <span key={t} className="bg-green-900/30 text-green-400 text-[10px] font-bold px-2 py-0.5 rounded">{t}</span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => {
                      const poi = ALL_POIS.find(p => p.id === 'bus_e26');
                      if (poi) { setVolverMode(null); handleMarkerClick(poi); setTimeout(() => startNavigation(poi), 300); }
                    }} className="w-full bg-green-700 text-white font-bold text-[11px] uppercase py-2 rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-transform">
                      <CornerDownRight size={14} /> Ir a la Parada
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MULTI-PHASE BOTTOM SHEET */}
      {selectedPOI && (
        <div
          className="absolute bottom-0 left-0 right-0 z-30 bg-[#121524] rounded-t-3xl border-t border-white/10 shadow-[0_-10px_40px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col"
          style={{ height: sheetHeight, transition: isDragging ? 'none' : 'height 0.3s ease-out' }}
        >
          {/* Draggable Header Area */}
          <div
            className="cursor-grab active:cursor-grabbing shrink-0 bg-[#121524] z-10"
            onMouseDown={(e) => onDragStart(e.clientY)}
            onTouchStart={(e) => onDragStart(e.touches[0].clientY)}
            onTouchMove={(e) => onDragMove(e.touches[0].clientY)}
            onTouchEnd={onDragEnd}
          >
            {/* Drag handle */}
            <div className="flex items-center justify-center py-2.5">
              <div className="w-10 h-1 bg-white/30 rounded-full"></div>
            </div>

            {/* Header: Arrow / Title / RouteCTA */}
            <div className="px-4 flex items-start gap-3 pb-2">
              <button onClick={handleCloseNavigation} onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center active:scale-95 transition-transform shrink-0 mt-0.5">
                {sheetPhase === 'navigate' ? <ChevronLeft size={16} className="text-white" /> : <X size={16} className="text-white" />}
              </button>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-black text-[18px] uppercase leading-tight">{selectedPOI.shortName || selectedPOI.name}</h3>
                {sheetPhase === 'navigate' && routeData && (
                  <p className="text-white/40 text-[11px] truncate mt-0.5">{routeData.duration} min · {routeData.distance}m a pie</p>
                )}
              </div>
              <div className="shrink-0 flex items-start">
                {sheetPhase !== 'navigate' && !isPreviewing && (
                  <button onClick={() => startNavigation(selectedPOI)} onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}
                    className="w-9 h-9 rounded-full bg-[#e10600] flex items-center justify-center shadow-[0_2px_12px_rgba(225,6,0,0.4)] active:scale-95 transition-transform">
                    <CornerDownRight size={14} className="text-white" />
                  </button>
                )}
                {sheetPhase === 'navigate' && routeData && !isPreviewing && (
                  <button onClick={startPreview} onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}
                    className="border border-white/20 bg-transparent text-white text-[11px] font-bold px-4 py-1.5 rounded-full active:scale-95 transition-transform whitespace-nowrap">
                    Previsualizar ruta
                  </button>
                )}
                {isPreviewing && (
                  <button onClick={stopPreview} onMouseDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}
                    className="bg-[#e10600] text-white text-[11px] font-bold px-4 py-1.5 rounded-full active:scale-95 transition-transform flex items-center gap-1">
                    <X size={12} /> Detener
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Scrollable content (Loads instantly) */}
          <div className="flex-1 overflow-y-auto scrollbar-hide px-4 pb-20">
            {sheetPhase !== 'navigate' && (
              <>
                {/* ESTADO */}
                <div className="flex items-center gap-2 mb-4 mt-2">
                  {selectedPOI.cat === 'parking' ? (
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-blue-400">
                      <div className="w-2 h-2 bg-blue-400 rounded-full"></div>Plazas disponibles
                    </span>
                  ) : selectedPOI.cat === 'transport' ? (
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#0078be]">
                      <div className="w-2 h-2 bg-[#0078be] rounded-full"></div>En servicio
                    </span>
                  ) : selectedPOI.cat === 'accés' ? (
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-green-400">
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>Puerta abierta
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-green-400">
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>ABIERTO
                    </span>
                  )}
                  <span className="text-white/30 text-[11px] ml-auto">{selectedPOI.distance}m · {selectedPOI.time} min</span>
                </div>

                {/* BOTONES CÓMO LLEGAR (Primary big button) */}
                <button onClick={() => startNavigation(selectedPOI)}
                  className="w-full h-12 bg-[#e10600] rounded-xl flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(225,6,0,0.4)] active:scale-[0.98] transition-transform mb-5 relative z-10">
                  <CornerDownRight size={16} className="text-white" />
                  <span className="text-white font-bold text-[13px] uppercase tracking-wide">Cómo llegar</span>
                </button>

                {/* VENTANAS/TABS & ACCIONES (Compact Row) */}
                <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-4 pb-1">
                  {['Descripción', 'Fotos', 'Horarios'].map((tab) => (
                    <button key={tab}
                      onClick={() => { setActiveTab(tab); if(sheetHeight < SNAP_HALF) { setSheetHeight(SNAP_FULL); setSheetPhase('full'); } }}
                      className={`text-[12px] font-semibold px-4 py-2 rounded-full whitespace-nowrap transition-all ${
                        activeTab === tab ? 'bg-[#e10600] text-white' : 'bg-white/5 text-white/60 border border-white/10'
                      }`}>
                      {tab}
                    </button>
                  ))}
                  
                  {/* Action Buttons (Inline Icons) */}
                  <div className="flex gap-2 ml-auto shrink-0 border-l border-white/10 pl-2">
                    <button onClick={() => setBookmarked(b => !b)} className={`w-9 h-9 rounded-full flex items-center justify-center transition-all bg-white/5 border border-white/10 ${bookmarked ? 'text-[#e10600]' : 'text-white/60 hover:bg-white/10'}`}>
                      <span className="text-[16px] leading-none mb-0.5">{bookmarked ? '★' : '☆'}</span>
                    </button>
                    <button onClick={() => onNotImplemented('Compartir')} className="w-9 h-9 rounded-full flex items-center justify-center transition-all bg-white/5 border border-white/10 text-white/60 hover:bg-white/10">
                      <span className="text-[16px] leading-none">↗</span>
                    </button>
                  </div>
                </div>

                {/* TAB CONTENT */}
                {activeTab === 'Descripción' && (
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-white font-black text-[20px]">4.0</span>
                      <div className="flex gap-0.5">
                        {[1,2,3,4,5].map(s => (
                          <span key={s} className={`text-[12px] ${s <= 4 ? 'text-[#f5a623]' : 'text-white/20'}`}>★</span>
                        ))}
                      </div>
                      <span className="text-white/40 text-[11px] ml-1">(42 reseñas)</span>
                    </div>
                    <div className="mb-6">
                      <p className="text-white/60 text-[12px] leading-relaxed">
                        {selectedPOI.fullName}. Disfruta de la mejor experiencia y vistas en esta localización. Cuenta con todos los servicios necesarios para tu comodidad.
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === 'Fotos' && (
                  <div className="grid grid-cols-3 gap-1.5 mb-4">
                    {[1,2,3,4,5].map(i => (
                      <div key={i} className={`bg-white/10 rounded-lg overflow-hidden ${i <= 2 ? 'aspect-[4/3] col-span-1' : 'aspect-square'}`}>
                        {selectedPOI.image ? (
                          <img src={selectedPOI.image} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-white/20 text-[10px] font-bold">
                            <span className="text-xl mb-1">📷</span> FOTO {i}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'Horarios' && (
                  <div className="bg-white/5 rounded-xl border border-white/5 overflow-hidden mb-4">
                    {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((dia, idx) => (
                      <div key={dia} className={`flex justify-between p-3 text-[12px] ${idx !== 6 ? 'border-b border-white/5' : ''}`}>
                        <span className={`font-semibold ${idx === 5 || idx === 6 ? 'text-white' : 'text-white/60'}`}>{dia}</span>
                        <span className={idx === 5 || idx === 6 ? 'text-green-400 font-bold' : 'text-white/40'}>09:00 – 21:00</span>
                      </div>
                    ))}
                  </div>
                )}



                {/* DIRECCIÓN */}
                <div className="mb-4 mt-2">
                  <p className="text-white/40 text-[10px] font-bold uppercase mb-1">Dirección / Ref</p>
                  <p className="text-white text-[13px] font-medium">{selectedPOI.fullName}</p>
                </div>
              </>
            )}

            {/* ── PHASE 4: NAVIGATION ── route planning */}
            {sheetPhase === 'navigate' && (
              <div className="px-4 mt-3">
                {/* Route card */}
                <div className="bg-white/5 rounded-xl px-4 py-3 mb-4 border border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-center gap-0.5">
                      <div className="w-3 h-3 rounded-full border-2 border-white/60"></div>
                      <div className="w-0.5 h-4 bg-white/20"></div>
                      <div className="w-3 h-3 rounded-full bg-[#e10600]"></div>
                    </div>
                    <div className="flex-1">
                      <div className="mb-2">
                        <p className="text-white/40 text-[9px] font-bold uppercase tracking-wider">DESDE</p>
                        <p className="text-white text-[13px] font-semibold">Mi ubicación</p>
                      </div>
                      <div>
                        <p className="text-white/40 text-[9px] font-bold uppercase tracking-wider">HASTA</p>
                        <p className="text-white text-[13px] font-semibold">{selectedPOI.shortName || selectedPOI.name}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Time */}
                <div className="mb-4">
                  {routeLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-[#e10600] border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-white/60 text-[14px]">Calculando ruta...</span>
                    </div>
                  ) : (
                    <div className="flex items-baseline justify-between">
                      <div>
                        <h2 className="text-white font-black text-[32px] leading-none">{totalTime} min</h2>
                        <p className="text-white/40 text-[13px] mt-0.5">{totalDistance}m · Llegar {arrivalTime()}</p>
                      </div>
                      <div className="flex items-center gap-1 text-[#e10600] text-[12px] font-bold"><span>⚡</span> MÁS RÁPIDO</div>
                    </div>
                  )}
                </div>

                {/* Route mode chips */}
                <div className="flex gap-2 mb-4">
                  <button onClick={() => setRouteMode('fastest')}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-bold transition-all ${routeMode === 'fastest' ? 'bg-[#e10600] text-white shadow-lg' : 'bg-white/5 text-white/60 border border-white/10'}`}>
                    ⚡ Más rápido
                  </button>
                  <button onClick={() => setRouteMode('less_crowded')}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-bold transition-all ${routeMode === 'less_crowded' ? 'bg-[#e10600] text-white shadow-lg' : 'bg-white/5 text-white/60 border border-white/10'}`}>
                    👤 Menos gente (+3 min)
                  </button>
                </div>

                {/* Real turn-by-turn from OSRM */}
                <div className="space-y-3 mb-4">
                  {routeData?.steps?.map((step, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center shrink-0 mt-0.5">
                        {i === 0 ? <ArrowUp size={14} className="text-white/60" /> : <CornerDownRight size={14} className="text-white/60" />}
                      </div>
                      <div>
                        <p className="text-white text-[13px] font-semibold">{step.instruction}</p>
                        <p className="text-white/40 text-[12px]">Camina {step.distance}m</p>
                      </div>
                    </div>
                  ))}
                  {!routeData && !routeLoading && (
                    <p className="text-white/30 text-[12px] text-center">No se pudo obtener la ruta</p>
                  )}
                </div>

                {/* Start navigation */}
                <button onClick={() => onNotImplemented('Navegación AR')}
                  className="w-full h-14 bg-[#e10600] rounded-2xl flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(225,6,0,0.4)] active:scale-[0.98] transition-transform mb-4">
                  <TriangleAlert size={18} className="text-white" />
                  <span className="text-white font-black text-[15px] tracking-widest uppercase">INICIAR NAVEGACIÓN</span>
                </button>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
});

export default LiveMap;





