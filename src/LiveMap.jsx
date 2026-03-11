import React, { useState, useRef, useCallback, useEffect } from 'react';
import Map, { Marker, Source, Layer } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ChevronLeft, Search, Mic, Layers, Plus, Minus, Locate, TriangleAlert, CornerDownRight, ArrowUp, X, Sun, Moon } from 'lucide-react';
<<<<<<< HEAD
import { POIS } from './data/pois';
=======
>>>>>>> 9ccfe1820fd95432ba8c68d260a8d71e10a12034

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
];

// OSRM walking route fetcher
async function fetchOSRMRoute(origin, dest) {
  const url = `https://router.project-osrm.org/route/v1/foot/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson&steps=true`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes.length) return null;
    const route = data.routes[0];
    const leg = route.legs[0];
    return {
      geojson: { 
        type: 'FeatureCollection', 
        features: [{ type: 'Feature', geometry: route.geometry, properties: {} }] 
      },
      duration: Math.round(route.duration / 60), // minutes
      distance: Math.round(route.distance),       // meters
      steps: leg.steps.map(s => ({
        instruction: translateManeuver(s.maneuver, s.name),
        distance: Math.round(s.distance),
        duration: Math.round(s.duration / 60),
      })).filter(s => s.distance > 5), // skip trivial steps
    };
  } catch (e) {
    console.error('OSRM fetch error:', e);
    return null;
  }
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

// Map styles
const CARTO_DARK = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
const CARTO_LIGHT = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

// Build a satellite raster style object with vector overlays for 3D buildings
function buildSatelliteStyle(brightness) {
  const isDark = brightness === 'noche';
  return {
    version: 8,
    sources: {
      'esri-satellite': {
        type: 'raster',
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
        tileSize: 256,
        maxzoom: 19,
      },
      // OpenMapTiles vector source for buildings & road labels over satellite
      'openmaptiles': {
        type: 'vector',
        url: 'https://tiles.basemaps.cartocdn.com/vector/carto.streets/v1/tiles.json',
      },
    },
    layers: [
      { id: 'satellite-tiles', type: 'raster', source: 'esri-satellite', paint: { 'raster-brightness-max': isDark ? 0.4 : 1 } },
      // Road outlines for context
      {
        id: 'roads-outline',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 14,
        paint: {
          'line-color': isDark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.3)',
          'line-width': 1,
        },
      },
      // Place name labels
      {
        id: 'place-labels',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        layout: {
          'text-field': '{name}',
          'text-size': 12,
          'text-anchor': 'center',
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': 'rgba(0,0,0,0.7)',
          'text-halo-width': 1.5,
        },
      },
    ],
  };
}

function getMapStyle(mapType, brightness) {
  if (mapType === 'satellite') return buildSatelliteStyle(brightness);
  return brightness === 'dia' ? CARTO_LIGHT : CARTO_DARK;
}

export default function LiveMap({ onSOS, onChat, onNotImplemented, isListening, onVoiceInput }) {
  const mapRef = useRef(null);
  const chipsRef = useRef(null);
  const chipsDrag = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const [selectedPOI, setSelectedPOI] = useState(null);
  const [routeMode, setRouteMode] = useState('fastest');
  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [ALL_POIS, setALL_POIS] = useState([]);
  const [activeTab, setActiveTab] = useState('Descripción'); // Info tabs in half/full sheet

<<<<<<< HEAD
  // Load real POIs from our local injected database or LocalStorage if Admin overrode them.
  useEffect(() => {
    const handleStorageChange = () => {
       const saved = localStorage.getItem('admin_pois_layout');
       if (saved) {
         setALL_POIS(JSON.parse(saved));
       } else {
         setALL_POIS(POIS);
       }
    };
    
    // Initial Load
    handleStorageChange();

    // Listen to changes from AdminPanel in real-time
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
=======
  // Fetch real POIs from our newly created backend API
  useEffect(() => {
    fetch('http://mycircuitlive.ct.ws/api/pois.php')
      .then(res => res.json())
      .then(data => setALL_POIS(data))
      .catch(err => console.error("Error fetching live POIs:", err));
>>>>>>> 9ccfe1820fd95432ba8c68d260a8d71e10a12034
  }, []);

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

  const visiblePOIs = ALL_POIS.filter(poi => {
    // Hide markers dynamically based on zoom to prevent clutter
    if (!searchText.trim()) {
      if (mapZoom < 14.3) return false; // Hide completely if zoomed out far
      if (mapZoom < 15.0 && !['accés', 'parking', 'tribuna'].includes(poi.cat)) return false; // Hide minor POIs at medium zoom
    }

    if (activeFilter && poi.cat !== activeFilter) return false;
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      return poi.name.toLowerCase().includes(q) || poi.fullName.toLowerCase().includes(q) || poi.cat.toLowerCase().includes(q);
    }
    return true;
  });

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

  // Start navigation: fetch real OSRM route
  const startNavigation = useCallback(async (poi) => {
    setRouteLoading(true);
    setSheetPhase('navigate');
    setSheetHeight(SNAP_NAV);
    const data = await fetchOSRMRoute(USER_LOCATION, poi);
    if (data) {
      setRouteData(data);
      // Fit map to show the entire route
      if (mapRef.current && data.geojson.geometry.coordinates.length) {
        const coords = data.geojson.geometry.coordinates;
        const lngs = coords.map(c => c[0]);
        const lats = coords.map(c => c[1]);
        mapRef.current.fitBounds(
          [[Math.min(...lngs) - 0.002, Math.min(...lats) - 0.002],
           [Math.max(...lngs) + 0.002, Math.max(...lats) + 0.002]],
          { padding: { top: 100, bottom: 200, left: 40, right: 40 }, duration: 1000 }
        );
      }
      // Auto-collapse sheet so user can see the route
      setTimeout(() => {
        setSheetHeight(SNAP_PEEK);
      }, 300);
    }
    setRouteLoading(false);
  }, [SNAP_NAV, SNAP_PEEK]);

  const stopPreview = useCallback(() => {
    setIsPreviewing(false);
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (mapRef.current && routeData) {
      // Re-fit map to route when stopped
      const coords = routeData.geojson.geometry.coordinates;
      let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;
      coords.forEach(c => {
        if (c[0] < minLng) minLng = c[0];
        if (c[0] > maxLng) maxLng = c[0];
        if (c[1] < minLat) minLat = c[1];
        if (c[1] > maxLat) maxLat = c[1];
      });
      mapRef.current.fitBounds([[minLng, minLat], [maxLng, maxLat]], { padding: 80, duration: 1000, pitch: map3D ? 45 : 0, bearing: 0 });
    }
  }, [routeData, map3D]);

  const startPreview = useCallback(() => {
    if (!mapRef.current || !routeData) return;
    setIsPreviewing(true);
    setSheetHeight(SNAP_PEEK); // Minimize sheet to see map

    const coords = routeData.geojson.geometry.coordinates;
    const steps = routeData.steps || [];
    const animationSpeed = 0.0008; // Slower speed (approx human walking pace)
    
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

    // Helper for TTS
    const speak = (text) => {
        if (!window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'es-ES';
        utterance.rate = 1.0;
        utterance.pitch = 1.1;
        // Try to find a female Spanish voice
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
    if (startSegment.stepText) speak(startSegment.stepText);
    else speak("Iniciando ruta hacia " + selectedPOI.name);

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
                speak("Has llegado a tu destino.");
                stopPreview();
                return;
            }
            // Trigger TTS if this segment has a step instruction
            if (state.segments[state.segmentIndex].stepText) {
                speak(state.segments[state.segmentIndex].stepText);
            }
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

  return (
    <div className="relative flex-1 flex flex-col" style={{ height: 'calc(100vh - 80px)' }}>
      {/* MAP */}
      <div className="absolute inset-0 z-0">
        <Map ref={mapRef}
          initialViewState={{ longitude: CIRCUIT_CENTER.lng, latitude: CIRCUIT_CENTER.lat, zoom: 14.5, pitch: 45, bearing: -20 }}
          onZoom={(e) => setMapZoom(e.viewState.zoom)}
          maxBounds={MAP_BOUNDS}
          style={{ width: '100%', height: '100%' }}
          mapStyle={currentStyle}
          attributionControl={false} dragRotate={true} touchZoomRotate={true}
        >

          {/* Circuit boundary subtle tint */}
          <Source id="circuit-boundary" type="geojson" data={CIRCUIT_BOUNDARY}>
            <Layer id="boundary-fill" type="fill" paint={{
              'fill-color': mapBrightness === 'noche' ? '#1a3a8f' : '#e10600',
              'fill-opacity': 0.04,
            }} />
            <Layer id="boundary-line" type="line" paint={{
              'line-color': '#e10600',
              'line-width': 2,
              'line-opacity': 0.3,
              'line-dasharray': [4, 3],
            }} />
          </Source>

          {/* Circuit track outline */}
          <Source id="circuit-track" type="geojson" data={CIRCUIT_TRACK}>
            <Layer id="track-casing" type="line" paint={{
              'line-color': '#ffffff',
              'line-width': 8,
              'line-opacity': mapBrightness === 'noche' ? 0.15 : 0.4,
            }} />
            <Layer id="track-line" type="line" paint={{
              'line-color': '#e10600',
              'line-width': 3,
              'line-opacity': 0.7,
            }} />
            <Layer id="track-dashes" type="line" paint={{
              'line-color': '#ffffff',
              'line-width': 1,
              'line-opacity': 0.5,
              'line-dasharray': [2, 4],
            }} />
          </Source>

          {/* Turn labels */}
          <Source id="turn-labels" type="geojson" data={TURN_LABELS}>
            <Layer id="turn-label-bg" type="circle" paint={{
              'circle-radius': 10,
              'circle-color': '#121524',
              'circle-opacity': 0.8,
              'circle-stroke-color': '#e10600',
              'circle-stroke-width': 1.5,
            }} minzoom={14.5} />
            <Layer id="turn-label-text" type="symbol" layout={{
              'text-field': ['get', 'label'],
              'text-size': 9,
              'text-font': ['Open Sans Bold'],
              'text-anchor': 'center',
              'text-allow-overlap': true,
            }} paint={{
              'text-color': '#ffffff',
              'text-halo-color': '#121524',
              'text-halo-width': 1,
            }} minzoom={14.5} />
          </Source>

          {/* Enhanced building outlines for circuit area */}
          {mapType !== 'satellite' && (
            <Layer
              id="buildings-outline"
              source="carto"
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
              source="carto"
              source-layer="transportation"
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

          {/* 3D Buildings layer — works in both normal and satellite modes */}
          {map3D && (
            <Layer
              id="3d-buildings"
              source={mapType === 'satellite' ? 'openmaptiles' : 'carto'}
              source-layer="building"
              type="fill-extrusion"
              minzoom={14}
              paint={{
                'fill-extrusion-color': mapType === 'satellite'
                  ? (mapBrightness === 'noche' ? '#1a1f35' : 'rgba(200,200,200,0.6)')
                  : (mapBrightness === 'noche' ? '#1a1f35' : '#ccc'),
                'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8],
                'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
                'fill-extrusion-opacity': mapType === 'satellite' ? 0.5 : 0.7,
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
              onClick={(e) => { e.originalEvent.stopPropagation(); handleMarkerClick(poi); }}>
              <div className="flex flex-col items-center cursor-pointer active:scale-95 transition-transform">
                <div className="w-6 h-6 rounded-full flex items-center justify-center shadow-md border border-white/50"
                  style={{ backgroundColor: poi.color }}>
                  <span className="text-[11px]">{poi.emoji}</span>
                </div>
                <span className="text-[9px] font-bold mt-0.5 text-gray-700 drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)] whitespace-nowrap leading-none">{poi.name}</span>
              </div>
            </Marker>
          ))}
        </Map>
      </div>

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
        <div className="absolute left-3 bottom-6 z-20 flex flex-col gap-2">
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
        <div className="absolute left-3 bottom-[140px] z-30 w-56 bg-[#121524]/95 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl p-4">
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
        <div className="absolute right-3 bottom-6 z-20 flex flex-col gap-2">
          <button onClick={onChat} className="w-11 h-11 rounded-full bg-[#252639] border border-white/10 flex items-center justify-center shadow-xl active:scale-95 transition-transform">
            <span className="text-white font-black text-[13px] italic">IA</span>
          </button>
          <button onClick={() => { mapRef.current?.flyTo({ center: [USER_LOCATION.lng, USER_LOCATION.lat], zoom: 17, pitch: map3D ? 45 : 0, duration: 800 }); }}
            className="w-11 h-11 bg-[#121524]/90 backdrop-blur-md rounded-full border border-white/10 flex items-center justify-center shadow-lg active:scale-95 transition-transform">
            <Locate size={18} className="text-[#e10600]" strokeWidth={2} />
          </button>
        </div>
      )}

      {/* MULTI-PHASE BOTTOM SHEET */}
      {selectedPOI && (
        <div
          className="absolute bottom-0 left-0 right-0 z-30 bg-[#121524] rounded-t-3xl border-t border-white/10 shadow-[0_-10px_40px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col"
          style={{ height: sheetHeight, transition: isDragging ? 'none' : 'height 0.3s ease-out' }}
        >
          {/* Drag handle */}
          <div
            className="flex items-center justify-center py-2.5 cursor-grab active:cursor-grabbing shrink-0"
            onMouseDown={(e) => onDragStart(e.clientY)}
            onTouchStart={(e) => onDragStart(e.touches[0].clientY)}
            onTouchMove={(e) => onDragMove(e.touches[0].clientY)}
            onTouchEnd={onDragEnd}
          >
            <div className="w-10 h-1 bg-white/30 rounded-full"></div>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto scrollbar-hide">

            {/* ── PHASE 1: PEEK BAR ── always visible */}
            <div className="px-4 flex items-center gap-3">
              <button onClick={handleCloseNavigation} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center active:scale-95 transition-transform shrink-0">
                {sheetPhase === 'navigate' ? <ChevronLeft size={16} className="text-white" /> : <X size={16} className="text-white" />}
              </button>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-black text-[15px] uppercase truncate">{selectedPOI.shortName || selectedPOI.name}</h3>
                {sheetPhase === 'navigate' && routeData && (
                  <p className="text-white/40 text-[11px] truncate">{routeData.duration} min · {routeData.distance}m a pie</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {/* Context-aware CTA (only when not navigating/previewing) */}
                {sheetPhase !== 'navigate' && !isPreviewing && (
                  <>
                    {['menjar', 'experiència'].includes(selectedPOI.cat) || (selectedPOI.cat === 'servei' && !selectedPOI.id.startsWith('wc') && !selectedPOI.id.startsWith('med')) ? (
                      <button onClick={() => onNotImplemented('Clic & Collect')}
                        className="bg-[#e10600] text-white text-[10px] font-bold px-3 py-1.5 rounded-full active:scale-95 transition-transform">
                        Clic & Collect
                      </button>
                    ) : selectedPOI.cat === 'transport' ? (
                      <button onClick={() => onNotImplemented('Horarios')}
                        className="bg-[#0078be] text-white text-[10px] font-bold px-3 py-1.5 rounded-full active:scale-95 transition-transform">
                        🕒 Horarios
                      </button>
                    ) : null}
                    <button onClick={() => startNavigation(selectedPOI)}
                      className="w-8 h-8 rounded-full bg-[#e10600] flex items-center justify-center active:scale-95 transition-transform">
                      <CornerDownRight size={14} className="text-white" />
                    </button>
                  </>
                )}

                {/* Previsualizar Ruta (only when in navigate mode AND route loaded) */}
                {sheetPhase === 'navigate' && routeData && !isPreviewing && (
                  <button onClick={startPreview}
                    className="border border-white/20 bg-transparent text-white text-[11px] font-bold px-4 py-1.5 rounded-full active:scale-95 transition-transform whitespace-nowrap">
                    Previsualizar ruta
                  </button>
                )}
                
                {/* Detener Preview (only when previewing) */}
                {isPreviewing && (
                  <button onClick={stopPreview}
                    className="bg-[#e10600] text-white text-[11px] font-bold px-4 py-1.5 rounded-full active:scale-95 transition-transform flex items-center gap-1">
                    <X size={12} /> Detener
                  </button>
                )}

                 {/* Keep navigate button visible but disabled/changed during preview? Actually just hide it as done above or show it as a play icon */}
                 {sheetPhase === 'navigate' && !isPreviewing && (
                    <button className="w-8 h-8 rounded-full bg-[#e10600] flex items-center justify-center active:scale-95 transition-transform"
                      onClick={() => onNotImplemented('Iniciar Navegación Real')}>
                      <CornerDownRight size={14} className="text-white" />
                    </button>
                 )}
              </div>
            </div>

            {/* ── PHASE 2: HALF ── info chips + details (visible when >= half) */}
            {sheetHeight > SNAP_PEEK + 30 && sheetPhase !== 'navigate' && (
              <div className="px-4 mt-4">
                {/* Status row */}
                <div className="flex items-center gap-2 mb-3">
                  {selectedPOI.cat === 'parking' ? (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-blue-400">
                      <div className="w-1.5 h-1.5 bg-blue-400 rounded-full"></div>Plazas disponibles
                    </span>
                  ) : selectedPOI.cat === 'transport' ? (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-[#0078be]">
                      <div className="w-1.5 h-1.5 bg-[#0078be] rounded-full"></div>En servicio
                    </span>
                  ) : selectedPOI.cat === 'accés' ? (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-green-400">
                      <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>Puerta abierta
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-green-400">
                      <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>ABIERTO
                    </span>
                  )}
                  <span className="text-white/40 text-[11px]">{selectedPOI.fullName}</span>
                  <span className="text-white/30 text-[11px] ml-auto">{selectedPOI.distance}m · {selectedPOI.time} min</span>
                </div>

                {/* Info chips row */}
                <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
                  {['Descripción', 'Fotos', 'Horarios'].map((tab) => (
                    <button key={tab}
                      onClick={() => { setActiveTab(tab); setSheetPhase('full'); setSheetHeight(SNAP_FULL); }}
                      className={`text-[11px] font-semibold px-3 py-1.5 rounded-full whitespace-nowrap transition-all ${
                        activeTab === tab ? 'bg-[#e10600] text-white' : 'bg-white/5 text-white/60 border border-white/10'
                      }`}>
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Quick action icons — adapted per category */}
                <div className="flex items-center gap-3 mt-2">
                  <button onClick={() => setBookmarked(b => !b)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${bookmarked ? 'bg-[#e10600] text-white' : 'bg-white/10 text-white/50'}`}>
                    <span className="text-[14px]">{bookmarked ? '★' : '☆'}</span>
                  </button>
                  <button onClick={() => onNotImplemented('Compartir')}
                    className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/50">
                    <span className="text-[14px]">↗</span>
                  </button>
                  {!['parking', 'accés'].includes(selectedPOI.cat) && !selectedPOI.id.startsWith('wc') && (
                    <button onClick={() => onNotImplemented('Llamar')}
                      className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/50">
                      <span className="text-[14px]">📞</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ── PHASE 3: FULL DETAIL ── photos, rating, hours (visible when full) */}
            {sheetPhase === 'full' && sheetHeight > SNAP_HALF + 50 && (
              <div className="px-4 mt-4 mb-20">
                
                {/* Dynamic Content based on activeTab */}
                {activeTab === 'Fotos' && (
                  <div className="grid grid-cols-3 gap-1.5 mb-4">
                    {[1,2,3,4,5].map(i => (
                      <div key={i} className={`bg-white/10 rounded-lg overflow-hidden ${i <= 2 ? 'aspect-[4/3]' : 'aspect-square'} ${i <= 2 ? 'col-span-1' : ''}`}>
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

                {activeTab === 'Descripción' && (
                  <>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-white font-black text-[20px]">4.0</span>
                      <div className="flex gap-0.5">
                        {[1,2,3,4,5].map(s => (
                          <span key={s} className={`text-[12px] ${s <= 4 ? 'text-[#f5a623]' : 'text-white/20'}`}>★</span>
                        ))}
                      </div>
                      <span className="text-white/40 text-[11px] ml-1">(42 reseñas)</span>
                    </div>
                    <div className="bg-white/5 rounded-xl p-3 mb-3 border border-white/5">
                      <p className="text-white/40 text-[10px] font-bold uppercase mb-1">Dirección</p>
                      <p className="text-white text-[13px]">Circuit de Barcelona-Catalunya, Montmeló</p>
                    </div>
                    <p className="text-white/60 text-[12px] leading-relaxed mb-4">
                      {selectedPOI.fullName}. Disfruta de la mejor experiencia y vistas en esta localización. Cuenta con todos los servicios necesarios para tu comodidad.
                    </p>
                  </>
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

                {/* Always visible bottom CTA in full view */}
                <button onClick={() => startNavigation(selectedPOI)}
                  className="w-full h-12 bg-[#e10600] rounded-2xl flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(225,6,0,0.4)] active:scale-[0.98] transition-transform mt-4 mb-8 relative z-10">
                  <CornerDownRight size={16} className="text-white" />
                  <span className="text-white font-bold text-[13px] uppercase">Cómo llegar</span>
                </button>
              </div>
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
}
