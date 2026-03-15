import React, { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, Clock, PlayCircle, Trophy, Settings, Award, Users, ShoppingCart, FileText, Camera, HelpCircle, Phone, Medal, UserRound, Mic, Search, Locate, Layers, Plus, Minus, Send, X, AlertCircle, ShieldAlert, Navigation, TriangleAlert } from 'lucide-react';

import { NavHomeIcon } from './NavHomeIcon';
import { NavEventsIcon } from './NavEventsIcon';
import { NavTicketsIcon } from './NavTicketsIcon';
import { NavLiveIcon } from './NavLiveIcon';
import { NavCircuitIcon } from './NavCircuitIcon';
import { NavAccountIcon } from './NavAccountIcon';
import LiveMap from './LiveMap';
import AdminPanel from './AdminPanel';
import PWAInstallPrompt from './PWAInstallPrompt';

export default function App() {
  const [isAdminView, setIsAdminView] = useState(window.location.pathname.startsWith('/admin'));
  const [toast, setToast] = useState({ show: false, message: '' });
  const [activeTab, setActiveTab] = useState('home'); 
  const [detailSubTab, setDetailSubTab] = useState('sobre_evento');
  const [liveSubView, setLiveSubView] = useState('map'); // 'map' | 'sos_selection' | 'sos_calling'
  const [sosType, setSosType] = useState('altercat'); // 'sanitaria' | 'altercat'
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { id: 1, sender: 'bot', text: '¡Hola! Soy CirculA, tu asistente inteligente de viaje. ¿En qué puedo ayudarte hoy?', time: '10:42 AM' },
  ]);
  const [mapZoom, setMapZoom] = useState(1);
  const [mapLayer, setMapLayer] = useState('standard'); // 'standard' | 'satellite'

  const botReplies = [
    'He localizado tu reserva. Tienes un trayecto programado para las 16:30. ¿Te gustaría ver los detalles de tu asiento o pedir algún servicio a bordo?',
    'El WC más cercano está a 350 metros por la Tribuna Principal. ¿Quieres que te guíe hasta ahí?',
    'Hay 3 puestos de comida cerca de ti: Burger Food Truck (50m), Bar Tribuna G (120m) y Fan Zone Snacks (200m).',
    'El parking más cercano a tu ubicación es el Parking C. Tiempo estimado a pie: 8 minutos.',
    'Entendido. ¿Hay algo más en lo que pueda ayudarte durante el evento?',
  ];

  const liveMapRef = useRef(null); // ref to trigger navigation from IR A command

  const handleChatSend = (text) => {
    const msg = text || chatInput.trim();
    if (!msg) return;
    const userMsg = { id: Date.now(), sender: 'user', text: msg, time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) };

    // ── IR A [POI] command ──
    const irMatch = msg.match(/^ir\s+a\s+(.+)$/i);
    if (irMatch && liveMapRef.current) {
      const query = irMatch[1].trim().toLowerCase();
      const found = liveMapRef.current.findAndNavigatePOI(query);
      if (found) {
        const botMsg = { id: Date.now() + 1, sender: 'bot', text: `✅ Navegando a ${found}. Abriendo ruta…`, time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) };
        setChatMessages(prev => [...prev, userMsg, botMsg]);
        setChatInput('');
        setShowChat(false); // close chat to show map
        return;
      }
    }

    setChatMessages(prev => {
      const reply = { id: Date.now() + 1, sender: 'bot', text: botReplies[Math.floor(Math.random() * botReplies.length)], time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) };
      return [...prev, userMsg, reply];
    });
    setChatInput('');
  };

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      handleNotImplemented('Reconocimiento de voz');
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'es-ES';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => { setChatInput(event.results[0][0].transcript); };
    recognition.start();
  };

  // Notificación para funciones no implementadas (Demo Visual)
  const handleNotImplemented = (featureName = 'Esta función') => {
    setToast({ show: true, message: `${featureName} no está disponible en la demo visual.` });
    setTimeout(() => setToast({ show: false, message: '' }), 3000);
  };

  const navigationItems = [
    { id: 'home', icon: NavHomeIcon, label: 'Home' },
    { id: 'events', icon: NavEventsIcon, label: 'Eventos' },
    { id: 'tickets', icon: NavTicketsIcon, label: 'Mis tickets' },
    { id: 'live', icon: NavLiveIcon, label: 'Live' },
    { id: 'circuit', icon: NavCircuitIcon, label: 'Circuito' },
    { id: 'account', icon: NavAccountIcon, label: 'Cuenta' },
  ];

  // Datos de eventos utilizados en Home y Eventos con las fotos corregidas
  const upcomingEvents = [
    {
      id: 1,
      title: 'FORMULA 1 MSC CRUISES GRAN PREMIO DE BARCELONA - CATALUNYA 2026',
      date: '12 jun - 14 jun',
      image: 'https://www.circuitcat.com/wp-content/uploads/2025/06/2506012321_piastri_norris-scaled.jpg', 
    },
    {
      id: 2,
      title: 'RallySprint RACC Circuit de Barcelona-Catalunya 2025',
      date: '21 dic - 21 dic',
      image: 'https://www.circuitcat.com/wp-content/uploads/2025/07/2412150091-1024x683.jpg', 
    },
    {
      id: 3,
      title: 'Gran Premi Monster Energy de Catalunya de MotoGP 2026',
      date: '15 may - 17 may',
      image: 'https://www.circuitcat.com/wp-content/uploads/2025/09/2405261120.jpg', 
    }
  ];

  const recommendedItems = [
    {
      id: 1,
      title: 'Visitas guiadas',
      subtitle: 'Los secretos del Circuit al descubierto',
      image: 'https://www.circuitcat.com/wp-content/uploads/2017/01/2405250562-2048x1365-1.jpg'
    },
    {
      id: 2,
      title: 'Racing Tests',
      subtitle: 'Entrenamientos para vehículos de competición',
      image: 'https://www.circuitcat.com/wp-content/uploads/2017/01/1109230241-1.jpg'
    },
    {
      id: 3,
      title: 'Visitas Educativas',
      subtitle: 'Una experiencia educativa en el Circuit',
      image: 'https://www.circuitcat.com/wp-content/uploads/2021/10/Cap%C3%A7alera_Neta.jpg'
    }
  ];

  if (isAdminView) {
    return (
      <AdminPanel onLogout={() => {
        window.history.pushState({}, '', '/');
        setIsAdminView(false);
      }} />
    );
  }
  return (
    <div className="min-h-screen bg-[#131620] flex flex-col items-center font-sans selection:bg-red-500/30">
      <PWAInstallPrompt />
      {/* Contenedor principal de la aplicación */}
      <div className="w-full h-screen sm:w-[393px] bg-[#131620] overflow-hidden relative flex flex-col">
        
        {/* Área de scroll de contenido */}
        <div className="flex-1 overflow-y-auto relative bg-[#131620] text-white scroll-smooth pb-[72px]">
          
          {/* ========================================================= */}
          {/* VISTA HOME */}
          {/* ========================================================= */}
          <div className={activeTab === 'home' ? 'block' : 'hidden'}>
            {/* Hero Banner Home */}
            <div className="relative h-[500px] w-full flex flex-col justify-end pb-8">
              <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20">
                <img src="https://www.circuitcat.com/wp-content/themes/morillas-child/assets/img/LOGO_CIRCUIT_DE_CATALUNYA_BY_FIRA-positiu.png" alt="Circuit Logo" className="h-10 w-auto" />
              </div>
              <div className="absolute inset-0 z-0">
                 <img src="https://www.circuitcat.com/wp-content/uploads/2025/06/2506012321_piastri_norris-scaled.jpg" alt="Home Hero" className="w-full h-full object-cover" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#131620] via-[#131620]/80 to-transparent z-10"></div>
              
              <div className="relative z-20 flex flex-col items-center px-6">
                <div className="flex text-[11px] font-bold italic -skew-x-12 mb-3 drop-shadow-md">
                  <div className="bg-white text-[#e10600] px-3 py-1 uppercase tracking-tight">Próximamente</div>
                  <div className="bg-white/30 text-white px-3 py-1 lowercase tracking-tight">12 jun - 14 jun</div>
                </div>
                <h1 className="text-white font-black italic text-[24px] uppercase text-center leading-[1.1] mb-6 drop-shadow-lg">
                  FORMULA 1 MSC CRUISES<br/>GRAN PREMIO DE BARCELONA<br/>- CATALUNYA 2026
                </h1>
                
                <div className="w-full space-y-3 px-2">
                  <button onClick={() => {setActiveTab('event_detail'); setDetailSubTab('sobre_evento');}} className="w-full bg-[#4a5477] hover:bg-[#5a668a] py-3.5 -skew-x-12 transition-colors active:scale-95">
                    <div className="skew-x-12 text-white font-black italic uppercase text-sm tracking-wider">Ver evento</div>
                  </button>
                  <button onClick={() => handleNotImplemented('Comprar Entradas')} className="w-full bg-[#ff0000] hover:bg-[#cc0000] py-3.5 -skew-x-12 relative overflow-hidden flex items-center justify-center active:scale-95">
                    <svg className="absolute bottom-0 left-0 h-[100%] w-auto text-white opacity-[0.2] pointer-events-none skew-x-12" viewBox="0 0 160 80" fill="none" preserveAspectRatio="xMinYMax meet">
                       <path d="M160 10 Q 110 10 70 25 C 20 45 15 80 45 80 C 60 80 75 65 90 70 C 110 75 130 80 160 80" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="skew-x-12 text-white font-black italic uppercase text-sm tracking-wider z-10">Comprar entradas</div>
                  </button>
                </div>
              </div>
            </div>

            {/* Listado Próximos Eventos */}
            <div className="px-5 py-6">
              <h2 className="text-[22px] font-black italic text-white leading-none mb-4 uppercase">Próximos eventos</h2>
              <div className="space-y-3">
                {upcomingEvents.map(event => (
                  <button key={event.id} onClick={() => {setActiveTab('event_detail'); setDetailSubTab('sobre_evento');}} className="w-full flex bg-[#1e2130] rounded-xl overflow-hidden text-left hover:bg-[#282c3f] transition-colors min-h-[105px]">
                    <div className="relative w-[115px] shrink-0">
                      <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-red-600/30 mix-blend-multiply"></div>
                    </div>
                    <div className="flex-1 p-3.5 flex flex-col justify-center">
                      <h3 className="font-bold italic text-[15px] leading-[1.15] mb-1.5 text-white uppercase">{event.title}</h3>
                      <p className="text-gray-400 italic text-[13px]">{event.date}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Recomendado */}
            <div className="px-5 pb-8 pt-2">
              <h2 className="text-[22px] font-black italic text-white leading-none mb-4 uppercase">Recomendado</h2>
              <div className="space-y-4">
                {recommendedItems.map(item => (
                  <button key={item.id} onClick={() => handleNotImplemented(item.title)} className="w-full bg-[#222534] rounded-xl overflow-hidden text-left hover:bg-[#282c3f] transition-colors flex flex-col">
                    <div className="w-full h-[140px] relative bg-gray-700">
                      <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-[16px] text-white mb-1">{item.title}</h3>
                      <p className="text-[#a0a4b8] text-[13px]">{item.subtitle}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* VISTA EVENTOS */}
          {/* ========================================================= */}
          <div className={activeTab === 'events' ? 'block' : 'hidden'}>
            <div className="relative min-h-[550px] w-full flex flex-col justify-end pb-8 pt-16">
              <div className="absolute inset-0 z-0">
                 <img src="https://www.circuitcat.com/wp-content/uploads/2025/06/2506012321_piastri_norris-scaled.jpg" alt="Eventos Hero" className="w-full h-full object-cover" />
                 <div className="absolute inset-0 bg-black/20"></div>
              </div>
              <div className="absolute top-8 left-6 z-20">
                <h1 className="text-white font-black italic text-[32px] uppercase tracking-wider drop-shadow-lg font-sans">EVENTOS</h1>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#131620] via-[#131620]/90 to-transparent z-10"></div>
              <div className="relative z-20 flex flex-col items-center px-6 mt-auto">
                {/* Badge Fecha con decorativos inclinados */}
                <div className="flex items-stretch -skew-x-12 font-black italic mb-5 h-[34px]">
                  <div className="w-1 bg-white mr-1"></div>
                  <div className="w-2 bg-white mr-1.5"></div>
                  <div className="bg-white text-[#e10600] px-4 flex items-center justify-center gap-1 min-w-[85px]">
                    <span className="text-[22px] leading-none">12</span><span className="text-[13px] lowercase font-normal pt-1">jun</span>
                  </div>
                  <div className="bg-[#e5e7eb] text-[#e10600] px-4 flex items-center justify-center gap-1 min-w-[85px]">
                    <span className="text-[22px] leading-none">14</span><span className="text-[13px] lowercase font-normal pt-1">jun</span>
                  </div>
                  <div className="w-2 bg-white ml-1.5"></div>
                  <div className="w-1 bg-white ml-1"></div>
                </div>
                <h2 className="text-white font-black italic text-[26px] uppercase text-center leading-[1.05] mb-8">
                  FORMULA 1 MSC CRUISES<br/>GRAN PREMIO DE BARCELONA<br/>- CATALUNYA 2026
                </h2>
                <button onClick={() => {setActiveTab('event_detail'); setDetailSubTab('sobre_evento');}} className="bg-[#e10600] hover:bg-[#cc0000] px-10 py-3.5 -skew-x-12 shadow-[0_4px_20px_rgba(225,6,0,0.5)] active:scale-95 transition-all">
                  <div className="skew-x-12 text-white font-black italic uppercase tracking-widest text-[17px]">PRÓXIMAMENTE</div>
                </button>
              </div>
            </div>

            <div className="px-6 py-8 flex flex-col items-center">
              <h3 className="text-[#a0a4b8] font-black italic uppercase tracking-widest text-[13px] mb-4 font-sans">EVENTOS POSTERIORES</h3>
              <div className="w-[80%] h-[2px] bg-gradient-to-r from-transparent via-[#e10600]/80 to-transparent"></div>
            </div>

            <div className="px-5 pb-12 space-y-12">
              {upcomingEvents.map((event) => {
                const dates = event.date.split(' - ');
                const date1 = dates[0].split(' ');
                const date2 = dates.length > 1 ? dates[1].split(' ') : null;

                return (
                  <div key={event.id} className="w-full flex flex-col relative cursor-pointer group" onClick={() => {setActiveTab('event_detail'); setDetailSubTab('sobre_evento');}}>
                    <div className="relative w-full mt-3">
                       <div className="absolute top-[-12px] left-1 z-10 flex -skew-x-12 font-black italic shadow-lg">
                          <div className="bg-[#e10600] text-white pl-4 pr-3 py-1 flex items-baseline gap-1">
                            <span className="text-[20px] leading-none">{date1[0]}</span>
                            <span className="text-[12px] lowercase font-normal">{date1[1]}</span>
                          </div>
                          {date2 && (
                            <div className="bg-[#990000] text-white px-4 py-1 flex items-baseline gap-1 shadow-inner">
                              <span className="text-[20px] leading-none">{date2[0]}</span>
                              <span className="text-[12px] lowercase font-normal">{date2[1]}</span>
                            </div>
                          )}
                       </div>
                       <div className="w-full h-[200px] overflow-hidden border-b-2 border-transparent group-hover:border-[#e10600] transition-colors rounded-sm">
                         <img src={event.image} alt={event.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                       </div>
                    </div>
                    <div className="pt-3 pb-1 text-white">
                      <h4 className="font-black italic text-[18px] leading-[1.15] uppercase">{event.title}</h4>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ========================================================= */}
          {/* VISTA DETALLE EVENTO */}
          {/* ========================================================= */}
          <div className={activeTab === 'event_detail' ? 'flex flex-col min-h-full pb-[80px]' : 'hidden'}>
            <div className="relative w-full min-h-[360px] flex flex-col justify-end pt-12">
              <button onClick={() => setActiveTab('events')} className="absolute top-8 left-4 z-50 p-2 text-white bg-black/20 rounded-full backdrop-blur-sm active:scale-95 transition-transform">
                <ChevronLeft size={28} />
              </button>
              <div className="absolute inset-0 z-0">
                 <img src="https://www.circuitcat.com/wp-content/uploads/2025/06/2506012321_piastri_norris-scaled.jpg" alt="Detail Hero" className="w-full h-full object-cover" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#131620] via-[#131620]/60 to-transparent z-10"></div>
              
              <div className="relative z-20 px-6 pb-6 text-white">
                <h1 className="font-black italic text-[24px] uppercase leading-[1.1] mb-5 drop-shadow-lg">
                  FORMULA 1 MSC CRUISES<br/>GRAN PREMIO DE BARCELONA<br/>- CATALUNYA 2026
                </h1>
                
                {/* Badge Fecha con decorativos laterales */}
                <div className="flex items-stretch -skew-x-12 font-black italic h-[26px] ml-16 drop-shadow-md">
                  <div className="w-[3px] bg-[#5c6470] mr-1 opacity-50"></div>
                  <div className="w-1.5 bg-[#5c6470] mr-1"></div>
                  
                  <div className="bg-[#5c6470] text-white px-3 flex items-center justify-center gap-1 min-w-[75px]">
                    <span className="text-[16px] leading-none">12</span><span className="text-[11px] lowercase font-normal pt-0.5">jun</span>
                  </div>
                  <div className="bg-[#444b55] text-white px-3 flex items-center justify-center gap-1 min-w-[75px]">
                    <span className="text-[16px] leading-none">14</span><span className="text-[11px] lowercase font-normal pt-0.5">jun</span>
                  </div>

                  <div className="w-1.5 bg-[#444b55] ml-1"></div>
                  <div className="w-[3px] bg-[#444b55] ml-1 opacity-50"></div>
                </div>
              </div>
            </div>

            {/* Accesos rápidos */}
            <div className="flex justify-center gap-6 items-center px-4 py-6 bg-[#131620]">
              <button onClick={() => handleNotImplemented('Horarios')} className="flex items-center gap-2 text-[#858896] hover:text-white transition-colors">
                <Clock size={16} /><span className="text-[11px] font-black italic uppercase tracking-wider">Horarios</span>
              </button>
              <button onClick={() => handleNotImplemented('Directo')} className="flex items-center gap-2 text-[#858896] hover:text-white transition-colors">
                <PlayCircle size={16} /><span className="text-[11px] font-black italic uppercase tracking-wider">Directo</span>
              </button>
              <button onClick={() => handleNotImplemented('Resultados')} className="flex items-center gap-2 text-[#858896] hover:text-white transition-colors">
                <Trophy size={16} /><span className="text-[11px] font-black italic uppercase tracking-wider">Resultados</span>
              </button>
            </div>

            {/* Sistema de pestañas curvas */}
            <div className="relative w-full h-[60px] flex bg-[#0d0f1a] overflow-hidden border-b border-gray-800">
              <button 
                onClick={() => setDetailSubTab('sobre_evento')}
                className={`relative flex-1 flex items-center justify-center z-20 transition-colors duration-500 ${
                  detailSubTab === 'sobre_evento' ? 'bg-[#131620]' : 'bg-[#4a0505]'
                }`}
              >
                <span className={`font-black italic uppercase text-[14px] tracking-wider transition-colors ${detailSubTab === 'sobre_evento' ? 'text-white' : 'text-white/40'}`}>
                  Sobre el evento
                </span>
              </button>
              <button 
                onClick={() => setDetailSubTab('menu')}
                className={`relative flex-1 flex items-center justify-center z-20 transition-colors duration-500 ${
                  detailSubTab === 'menu' ? 'bg-[#131620]' : 'bg-[#1c202f]'
                }`}
              >
                <span className={`font-black italic uppercase text-[14px] tracking-wider transition-colors ${detailSubTab === 'menu' ? 'text-white' : 'text-white/40'}`}>
                  Menú
                </span>
              </button>
              <div className="absolute inset-0 pointer-events-none z-30">
                <svg width="100%" height="100%" viewBox="0 0 400 60" preserveAspectRatio="none" className="transition-all duration-500">
                  {detailSubTab === 'sobre_evento' ? (
                    <path d="M 200 0 L 200 35 Q 200 60 230 60 L 400 60" stroke="#e10600" strokeWidth="3" fill="none" />
                  ) : (
                    <path d="M 0 60 L 170 60 Q 200 60 200 35 L 200 0" stroke="#e10600" strokeWidth="3" fill="none" />
                  )}
                </svg>
              </div>
            </div>

            <div className="px-6 py-6 text-white min-h-[400px]">
               {detailSubTab === 'sobre_evento' ? (
                 <div className="text-[14px] leading-relaxed font-light space-y-4 text-white">
                    <p>¡Llega la F1 del futuro!</p>
                    <p>Del 12 al 14 de junio, el Gran Circo hará su habitual parada en el Circuit de Barcelona-Catalunya para celebrar el FORMULA 1 MSC CRUISES GRAN PREMIO DE BARCELONA – CATALUNYA 2026.</p>
                    <p>Lo hará, además, en un contexto completamente rompedor. La categoría reina del automovilismo estrena reglamento técnico: ¡coches más ligeros, más cortos y más sostenibles! Siguiendo con las novedades, Renault abandona el Mundial como motorista, pero entran escuderías como Audi, con unidad propia de potencia, y Cadillac, que montará motores Ferrari.</p>
                    <p>Fernando Alonso, Lewis Hamilton, Max Verstappen, Lando Norris, Oscar Piastri, Charles Leclerc... El asturiano, además, contará con un monoplaza desarrollado por el mismísimo Adrian Newey.</p>
                 </div>
               ) : (
                 <div className="space-y-6">
                   <h3 className="text-white font-black italic text-[22px] uppercase tracking-wide">Te puede interesar</h3>
                   <div onClick={() => handleNotImplemented('Festival de la Velocidad')} className="w-full h-[480px] relative rounded-xl overflow-hidden group cursor-pointer active:scale-[0.98] transition-all shadow-xl">
                     <img src="https://www.circuitcat.com/wp-content/uploads/2017/01/2405250562-2048x1365-1.jpg" alt="Festival" className="w-full h-full object-cover grayscale-[20%]" />
                     <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent"></div>
                     <div className="absolute bottom-10 left-6 right-6">
                        <h4 className="text-white font-black italic text-[28px] uppercase leading-[1.05]">
                          FESTIVAL DE LA VELOCIDAD DE BARCELONA - GT WORLD CHALLENGE POWERED BY AWS
                        </h4>
                     </div>
                   </div>
                 </div>
               )}
            </div>
          </div>

          {/* ========================================================= */}
          {/* VISTA CIRCUITO (Circuit Menu) */}
          {/* ========================================================= */}
          {/* ========================================================= */}
          {/* VISTA CIRCUITO (Circuit Menu) */}
          {/* ========================================================= */}
          <div className={activeTab === 'circuit' ? 'relative flex flex-col min-h-full pb-[80px] bg-[#121524]' : 'hidden'}>
            
            {/* Global Background Image for the entire tab */}
            <div className="absolute top-0 left-0 right-0 h-[60%] z-0">
               <img src="https://www.circuitcat.com/wp-content/uploads/2024/06/2406221104_f1_academy1-1024x683.jpg" alt="Background" className="w-full h-full object-cover" />
            </div>
            
            {/* Global Gradient starting from bottom covering half the screen */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#121524] via-[#121524] via-45% to-[#121524]/10 z-10"></div>
            
            {/* Decorative Track SVG in Top Right */}
            <div className="absolute top-6 right-4 z-10 opacity-20 text-[#34d399] -rotate-12 scale-150 transform-origin-right">
              <svg width="180" height="180" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="0.5">
                 <path d="M9.57043 3.57269C9.87048 3.57002 10.1705 3.56734 10.4797 3.56459C10.9641 3.56281 10.9641 3.56281 11.4582 3.561C11.9585 3.55862 11.9585 3.55862 12.4689 3.5562C13.1746 3.55357 13.8803 3.55175 14.586 3.55068C15.6633 3.54798 16.7405 3.53934 17.8178 3.53057C18.5038 3.52875 19.1899 3.52729 19.876 3.52622C20.1972 3.52278 20.5185 3.51935 20.8494 3.51581C22.801 3.52119 24.3212 3.61023 25.8687 4.91107C25.9985 5.06962 26.1284 5.22817 26.2622 5.39152C26.3963 5.54864 26.5305 5.70576 26.6687 5.86763C27.3131 6.92713 27.307 8.11099 27.3158 9.32364C27.3184 9.62366 27.3211 9.92369 27.3239 10.2328C27.325 10.5543 27.3262 10.8758 27.3274 11.207C27.329 11.5401 27.3306 11.8733 27.3323 12.2165C27.3349 12.9205 27.3367 13.6246 27.3378 14.3286C27.3405 15.4035 27.3491 16.4782 27.3579 17.553C27.3597 18.2378 27.3612 18.9226 27.3622 19.6074C27.3657 19.9278 27.3691 20.2481 27.3726 20.5782C27.3667 22.7206 27.1864 24.1321 25.7926 25.8273C24.0337 27.2589 22.0444 27.0819 19.8814 27.086C19.5432 27.0879 19.205 27.0897 18.8565 27.0916C18.1421 27.0944 17.4278 27.0957 16.7135 27.0957C15.624 27.0969 14.5347 27.107 13.4453 27.1175C12.75 27.1192 12.0546 27.1203 11.3593 27.1208C11.0352 27.1248 10.711 27.1288 10.3771 27.1329C8.28148 27.1212 6.65853 26.9689 5.12836 25.4436C3.8559 23.7631 3.97294 21.8883 3.9894 19.8618C3.98807 19.4996 3.98674 19.1374 3.98536 18.7643C3.98332 18.0008 3.98626 17.2376 3.99279 16.4741C4.00072 15.5009 3.99615 14.5283 3.98782 13.5551C3.98156 12.6195 3.98596 11.684 3.9894 10.7483C3.98658 10.4016 3.98376 10.0548 3.98086 9.69757C4.00761 7.70389 4.19486 6.24616 5.56556 4.73062C6.84452 3.7636 7.99667 3.58404 9.57043 3.57269Z"/>
              </svg>
            </div>

            {/* Header Section */}
            <div className="relative w-full h-[120px]">
              <div className="absolute top-16 left-6 z-20">
                <h1 className="text-white text-[34px] font-black italic tracking-wide drop-shadow-md" style={{fontFamily: "'Saira', sans-serif"}}>
                  CIRCUIT
                </h1>
              </div>
            </div>

            {/* List Section */}
            <div className="relative z-20 px-0 flex-1 ml-2 mt-2">
              {[
                { id: 'abonados', icon: Users, label: 'Abonados' },
                { id: 'experiencias', icon: Trophy, label: 'Experiencias' },
                { id: 'hospitalidad', icon: Award, label: 'Hospitalidad' },
                { id: 'oficiales', icon: Medal, label: 'Oficiales' },
                { id: 'tienda', icon: ShoppingCart, label: 'Tienda' },
                { id: 'noticias', icon: FileText, label: 'Noticias' },
                { id: 'galeria', icon: Camera, label: 'Galería' },
                { id: 'faq', icon: HelpCircle, label: 'Preguntas frecuentes' },
                { id: 'contacto', icon: Phone, label: 'Contacto' },
              ].map((item, index) => (
                <div 
                  key={item.id}
                  className="flex items-center justify-between px-6 py-3 cursor-pointer hover:bg-white/5 transition-colors border-b border-white/[0.08]"
                  onClick={() => handleNotImplemented(item.label)}
                >
                  <div className="flex items-center gap-[15px]">
                    <item.icon size={18} className="text-white" strokeWidth={1.5} />
                    <span className="text-white text-[13px] font-semibold">{item.label}</span>
                  </div>
                  <ChevronRight size={16} className="text-white mr-2" opacity={0.8} strokeWidth={2.5} />
                </div>
              ))}
            </div>
          </div>

          {/* ========================================================= */}
          {/* VISTA LIVE */}
          {/* ========================================================= */}
          <div className={activeTab === 'live' ? 'flex flex-col' : 'hidden'} style={{ height: 'calc(100vh - 72px)' }}>

            {/* === MAP BASE VIEW === */}
            {liveSubView === 'map' && (
              <LiveMap
                ref={liveMapRef}
                onSOS={() => setLiveSubView('sos_selection')}
                onChat={() => setShowChat(c => !c)}
                onNotImplemented={handleNotImplemented}
                isListening={isListening}
                onVoiceInput={handleVoiceInput}
              />
            )}

            {/* === SOS SELECTION VIEW === */}
            {liveSubView === 'sos_selection' && (
              <div className="relative flex-1 flex flex-col bg-[#0f0f1a] px-5 pt-16" style={{minHeight:'calc(100vh - 80px)'}}>
                <button onClick={() => setLiveSubView('map')} className="absolute top-12 right-4 z-20 w-9 h-9 rounded-full bg-white/10 flex items-center justify-center active:scale-95">
                  <X size={18} className="text-white" />
                </button>

                <h1 className="text-white font-black text-[28px] leading-tight mb-1">
                  Selecciona el tipo<br/><span className="text-[#e10600]">de emergencia</span>
                </h1>
                <p className="text-white/50 text-[13px] text-center mt-1 mb-8 leading-relaxed">
                  Presione para una respuesta inmediata de nuestros equipos
                </p>

                <div className="flex flex-col gap-4 flex-1">
                  {/* Medical */}
                  <button
                    onClick={() => { setSosType('sanitaria'); setLiveSubView('sos_calling'); }}
                    className="w-full bg-[#2a0a0a] rounded-2xl p-5 text-left relative overflow-hidden border border-red-900/30 active:scale-[0.98] transition-transform"
                  >
                    <div className="absolute top-0 right-0 w-28 h-28 opacity-10">
                      <ShieldAlert size={80} className="text-[#e10600] absolute top-2 right-2" />
                    </div>
                    <div className="w-14 h-14 bg-[#e10600]/20 rounded-full flex items-center justify-center mb-4">
                      <span className="text-[#e10600] text-[28px] font-bold">✛</span>
                    </div>
                    <h2 className="text-white font-black text-[18px] uppercase tracking-wide mb-1">EMERGENCIA SANITARIA</h2>
                    <p className="text-white/50 text-[13px] mb-4">Asistencia médica inmediata y ambulancias</p>
                    <div className="flex items-center gap-1 text-[#e10600] text-[12px] font-bold tracking-widest uppercase">
                      PEDIR AYUDA <ChevronRight size={14} />
                    </div>
                  </button>

                  {/* Altercation */}
                  <button
                    onClick={() => { setSosType('altercat'); setLiveSubView('sos_calling'); }}
                    className="w-full bg-[#2a0a0a] rounded-2xl p-5 text-left relative overflow-hidden border border-red-900/30 active:scale-[0.98] transition-transform"
                  >
                    <div className="absolute top-0 right-0 w-28 h-28 opacity-10">
                      <ShieldAlert size={80} className="text-[#e10600] absolute top-2 right-2" />
                    </div>
                    <div className="w-14 h-14 bg-[#e10600]/20 rounded-full flex items-center justify-center mb-4">
                      <TriangleAlert size={28} className="text-[#e10600]" />
                    </div>
                    <h2 className="text-white font-black text-[18px] uppercase tracking-wide mb-1">ALTERCADO / OTROS</h2>
                    <p className="text-white/50 text-[13px] mb-4">Seguridad, incendios u otros incidentes</p>
                    <div className="flex items-center gap-1 text-[#e10600] text-[12px] font-bold tracking-widest uppercase">
                      INFORMAR AHORA <ChevronRight size={14} />
                    </div>
                  </button>
                </div>

                <button
                  onClick={() => setLiveSubView('map')}
                  className="my-6 w-full h-14 bg-[#1e2030] rounded-2xl flex items-center justify-center text-white font-bold text-[15px] tracking-widest active:scale-[0.98] transition-transform"
                >
                  CANCELAR
                </button>
              </div>
            )}

            {/* === SOS CALLING VIEW === */}
            {liveSubView === 'sos_calling' && (
              <div className="relative flex-1 flex flex-col bg-[#0d1018] px-6 pt-14" style={{minHeight:'calc(100vh - 80px)'}}>
                {/* Header */}
                <div className="flex items-start justify-between mb-8">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-1 h-6 bg-[#e10600] rounded-full"></div>
                      <h2 className="text-white font-black text-[18px] uppercase leading-none">CENTRALITA<br/>SEGURIDAD</h2>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <div className="w-2 h-2 bg-[#e10600] rounded-full animate-pulse"></div>
                    <span className="text-white/60 text-[11px] font-mono">SEC-ID: 992-BCN</span>
                  </div>
                </div>

                {/* Call card */}
                <div className="w-full bg-[#161a26] rounded-2xl p-8 flex flex-col items-center mb-6 border border-white/5 shadow-xl">
                  <button
                    onClick={() => setLiveSubView('map')}
                    className="relative mb-6 w-20 h-20 bg-[#e10600] rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(225,6,0,0.5)] animate-pulse active:scale-90 transition-transform cursor-pointer"
                  >
                    <Phone size={32} className="text-white rotate-[135deg]" />
                  </button>
                  <p className="text-[#e10600] text-[11px] font-bold tracking-[0.25em] uppercase mb-2">LLAMANDO...</p>
                  <h3 className="text-white font-black text-[24px] uppercase text-center leading-tight">CAN PADRÓ -<br/>SECTOR 3</h3>
                </div>

                {/* Case info */}
                <div className="bg-[#161a26] rounded-xl p-4 mb-4 border border-white/5">
                  <div className="flex justify-between mb-3">
                    <span className="text-white/40 text-[11px] uppercase tracking-widest">DATOS:</span>
                    <span className="text-white/40 text-[11px] font-mono">REF: #7721-A</span>
                  </div>
                  <div className="flex">
                    <div className="flex-1 pr-4 border-r border-white/10">
                      <p className="text-white/40 text-[10px] uppercase tracking-wider mb-1">TIPO</p>
                      <p className="text-white font-bold text-[14px]">{sosType === 'sanitaria' ? 'Sanitaria' : 'Altercado'}</p>
                    </div>
                    <div className="flex-1 pl-4">
                      <p className="text-white/40 text-[10px] uppercase tracking-wider mb-1">PRIORIDAD</p>
                      <p className="text-[#e10600] font-black text-[14px] uppercase">{sosType === 'sanitaria' ? 'CRÍTICA' : 'ALTA'}</p>
                    </div>
                  </div>
                </div>

                {/* Protocol warning */}
                <div className="bg-[#1a1500] rounded-xl p-4 flex gap-3 border border-yellow-800/30">
                  <TriangleAlert size={20} className="text-yellow-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-yellow-400 font-black text-[12px] uppercase tracking-wide mb-1">PROTOCOLO DE EMERGENCIA ACTIVO</p>
                    <p className="text-white/50 text-[12px] leading-relaxed">Se ha notificado automáticamente al equipo de seguridad más cercano. Mantenga la línea abierta hasta que se atienda la petición.</p>
                  </div>
                </div>
              </div>
            )}

            {/* === IA CHAT FLOATING OVERLAY === */}
            {showChat && (
              <div className="absolute inset-0 z-50 flex flex-col bg-[#0d1018]/95 backdrop-blur-sm">
                {/* Chat header */}
                <div className="flex items-center gap-3 px-4 pt-6 pb-3 border-b border-white/10">
                  <div className="w-10 h-10 bg-[#e10600] rounded-full flex items-center justify-center shadow-lg shrink-0">
                    <NavCircuitIcon size={20} className="text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-black text-[16px]">CirculA</p>
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                      <p className="text-green-400 text-[11px] font-semibold tracking-widest uppercase">COMMAND CENTER ACTIVE</p>
                    </div>
                  </div>
                  <button onClick={() => setShowChat(false)} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center active:scale-95">
                    <X size={18} className="text-white" />
                  </button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                  {chatMessages.map(msg => (
                    <div key={msg.id} className={`flex items-end gap-2 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                      {msg.sender === 'bot' && (
                        <div className="w-8 h-8 bg-[#121524] rounded-full border border-white/10 flex items-center justify-center shrink-0">
                          <span className="text-white text-[8px] font-black">AI</span>
                        </div>
                      )}
                      {msg.sender === 'user' && (
                        <div className="w-8 h-8 bg-[#e10600] rounded-full flex items-center justify-center shrink-0">
                          <UserRound size={14} className="text-white" />
                        </div>
                      )}
                      <div className={`max-w-[75%] rounded-2xl px-4 py-3 ${msg.sender === 'user' ? 'bg-[#e10600] rounded-br-sm' : 'bg-[#121524] rounded-bl-sm border border-white/5'}`}>
                        <p className="text-white text-[14px] leading-relaxed">{msg.text}</p>
                        <p className="text-white/40 text-[10px] mt-1">{msg.time}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick suggestions */}
                <div className="flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-hide">
                  {['¿Dónde está mi asiento?', 'Pedir comida', 'Cambiar horario', 'WC más cercano'].map(s => (
                    <button key={s} onClick={() => handleChatSend(s)} className="whitespace-nowrap text-white/70 text-[12px] border border-white/15 rounded-full px-3 py-1.5 bg-[#121524] hover:bg-white/10 transition-colors active:scale-95">
                      {s}
                    </button>
                  ))}
                </div>

                {/* Input */}
                <div className="flex items-center gap-2 px-3 pb-4 pt-2 border-t border-white/10">
                  <div className="flex-1 flex items-center gap-2 bg-[#121524] rounded-xl px-3 py-2.5 border border-white/10">
                    <input
                      type="text"
                      placeholder="Escribe un mensaje..."
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') handleChatSend(); }}
                      className="flex-1 bg-transparent text-white text-[14px] placeholder-white/30 outline-none"
                    />
                    <button onClick={handleVoiceInput} className={`${isListening ? 'text-[#e10600] animate-pulse' : 'text-white/40 hover:text-white'} transition-colors`}>
                      <Mic size={18} strokeWidth={2} />
                    </button>
                  </div>
                  <button
                    onClick={() => handleChatSend()}
                    disabled={!chatInput.trim()}
                    className="w-11 h-11 bg-[#e10600] rounded-full flex items-center justify-center shadow-lg disabled:opacity-40 active:scale-95 transition-all"
                  >
                    <Send size={18} className="text-white" />
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* ========================================================= */}
          {/* VISTA SELECCIÓN DE ENTRADAS (ticket_selection) */}
          {/* ========================================================= */}
          <div className={activeTab === 'ticket_selection' ? 'flex flex-col min-h-full pb-[100px] bg-[#121524]' : 'hidden'}>
            <div className="relative w-full h-[280px] flex flex-col justify-end pb-10">
              <div className="absolute inset-0 z-0">
                <img src="https://www.circuitcat.com/wp-content/uploads/2025/06/2506012321_piastri_norris-scaled.jpg" alt="Tickets Hero" className="w-full h-full object-cover" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#121524] via-[#121524]/60 to-black/30 z-10"></div>
              
              <button onClick={() => setActiveTab('event_detail')} className="absolute top-12 left-6 z-20 w-10 h-10 bg-black/50 rotate-45 flex items-center justify-center active:scale-95 transition-transform backdrop-blur-sm">
                <ChevronLeft size={24} className="text-white -rotate-45 -ml-1" />
              </button>
              
              <div className="relative z-20 px-6 text-center text-white mt-auto">
                <h1 className="font-black italic text-[24px] uppercase leading-[1.05] mb-2 drop-shadow-md">
                  FORMULA 1 MSC CRUISES<br/>GRAN PREMIO DE BARCELONA<br/>- CATALUNYA 2026
                </h1>
                <p className="text-[13px] uppercase tracking-widest font-light italic text-gray-300">ENTRADA</p>
              </div>
            </div>

            <div className="relative z-20 px-4 mt-2 space-y-4 flex-1">
              
              {/* Card 1: Basic Tickets */}
              <div className="bg-[#202330] rounded-xl p-5 relative overflow-hidden shadow-lg border border-white/5">
                <div className="absolute top-0 left-0 w-32 h-32 bg-[#4a55ff] rounded-full mix-blend-screen filter blur-[40px] opacity-40 -translate-x-1/2 -translate-y-1/2"></div>
                
                <div className="relative z-10">
                  <h2 className="text-white font-black italic text-[20px] mb-2">Basic Tickets Formula 1</h2>
                  <p className="text-[#a0a4b8] text-[13.5px] leading-snug mb-5">
                    Una entrada con todo lo que necesitas para disfrutar del Gran Premio
                  </p>
                  
                  <div className="flex h-[48px]">
                    <div onClick={() => handleNotImplemented('Comprar Basic Tickets')} className="flex-1 bg-[#e10600] -skew-x-12 flex items-center justify-center mr-1 shadow-[4px_0_10px_rgba(225,6,0,0.2)] cursor-pointer active:scale-95 transition-transform">
                      <div className="skew-x-12 flex items-center gap-3">
                        <NavTicketsIcon size={22} className="text-white" />
                        <div className="flex flex-col text-white">
                          <span className="text-[10px] font-medium leading-none mb-0.5">Desde</span>
                          <span className="text-[16px] font-black italic leading-none">225€</span>
                        </div>
                      </div>
                    </div>
                    <div onClick={() => handleNotImplemented('Detalles Basic Tickets')} className="flex-1 bg-white -skew-x-12 flex items-center justify-center ml-1 cursor-pointer active:scale-95 transition-transform">
                      <div className="skew-x-12 flex items-center gap-2 text-black">
                        <span className="text-[14px] font-bold italic">Ver detalles</span>
                        <ChevronDown size={18} strokeWidth={3} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Tickets + Hotel */}
              <div className="bg-[#202330] rounded-xl p-5 relative overflow-hidden shadow-lg border border-white/5">
                <div className="absolute top-0 left-0 w-40 h-40 bg-[#ff6b00] rounded-full mix-blend-screen filter blur-[45px] opacity-30 -translate-x-1/3 -translate-y-1/3"></div>
                
                <div className="relative z-10">
                  <h2 className="text-white font-black italic text-[20px] mb-2">Tickets + Hotel F1</h2>
                  <p className="text-[#a0a4b8] text-[13.5px] leading-snug mb-5 pr-2">
                    Añade a tu entrada la mejor propuesta hotelera de Barcelona y Catalunya.
                  </p>
                  
                  <div className="flex h-[48px]">
                    <div onClick={() => handleNotImplemented('Comprar Tickets + Hotel')} className="flex-1 bg-[#e10600] -skew-x-12 flex items-center justify-center mr-1 shadow-[4px_0_10px_rgba(225,6,0,0.2)] cursor-pointer active:scale-95 transition-transform">
                      <div className="skew-x-12 flex items-center gap-3">
                        <NavTicketsIcon size={22} className="text-white" />
                        <div className="flex flex-col text-white">
                          <span className="text-[10px] font-medium leading-none mb-0.5">Desde</span>
                          <span className="text-[16px] font-black italic leading-none">299€</span>
                        </div>
                      </div>
                    </div>
                    <div onClick={() => handleNotImplemented('Detalles Tickets + Hotel')} className="flex-1 bg-white -skew-x-12 flex items-center justify-center ml-1 cursor-pointer active:scale-95 transition-transform">
                      <div className="skew-x-12 flex items-center gap-2 text-black">
                        <span className="text-[14px] font-bold italic">Ver detalles</span>
                        <ChevronDown size={18} strokeWidth={3} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 3: Hospitality */}
              <div className="bg-[#202330] rounded-xl p-5 relative overflow-hidden shadow-lg border border-white/5">
                <div className="absolute top-0 left-0 w-40 h-40 bg-[#ff8c00] rounded-full mix-blend-screen filter blur-[45px] opacity-30 -translate-x-1/3 -translate-y-1/3"></div>
                
                <div className="relative z-10">
                  <h2 className="text-white font-black italic text-[20px] mb-2 leading-tight">Hospitality Tickets Formula 1</h2>
                  <p className="text-[#a0a4b8] text-[13.5px] leading-snug mb-5 pr-2">
                    Mejora tu experiencia añadiendo extras y servicios exclusivos personalizados.
                  </p>
                  
                  <div className="flex h-[48px]">
                    <div onClick={() => handleNotImplemented('Comprar Hospitality')} className="flex-1 bg-[#e10600] -skew-x-12 flex items-center justify-center mr-1 shadow-[4px_0_10px_rgba(225,6,0,0.2)] cursor-pointer active:scale-95 transition-transform">
                      <div className="skew-x-12 flex items-center gap-2 ml-1">
                        <NavTicketsIcon size={22} className="text-white shrink-0" />
                        <div className="flex flex-col text-white">
                          <span className="text-[10px] font-medium leading-none mb-0.5">Desde</span>
                          <span className="text-[15px] font-black italic leading-none tracking-tight">2.084,80€</span>
                        </div>
                      </div>
                    </div>
                    <div onClick={() => handleNotImplemented('Detalles Hospitality')} className="flex-1 bg-white -skew-x-12 flex items-center justify-center ml-1 cursor-pointer active:scale-95 transition-transform">
                      <div className="skew-x-12 flex items-center gap-2 text-black">
                        <span className="text-[14px] font-bold italic">Ver detalles</span>
                        <ChevronDown size={18} strokeWidth={3} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* ========================================================= */}
          {/* VISTA MIS TICKETS */}
          {/* ========================================================= */}
          <div className={activeTab === 'tickets' ? 'flex flex-col min-h-full pb-[100px] bg-[#121524] px-6 pt-16' : 'hidden'}>
            
            {/* Main Header */}
            <h1 className="text-white font-black italic text-[28px] uppercase tracking-wide drop-shadow-md mb-8" style={{fontFamily: "'Saira', sans-serif"}}>
              TUS ENTRADAS
            </h1>

            {/* User Info Card */}
            <div className="w-full bg-[#202330] rounded-2xl p-6 flex flex-col items-center text-center shadow-lg border border-white/5 mb-10">
              <div className="mb-4">
                 <NavAccountIcon size={32} className="text-white" />
              </div>
              <h2 className="text-white text-[16px] font-semibold italic mb-3">
                Aquí podrás encontrar tus entradas
              </h2>
              <p className="text-white text-[13px] leading-relaxed max-w-[280px]">
                Como usuario registrado, puedes añadir aquí las entradas que hayas comprado para cualquier evento del Circuit.
              </p>
            </div>

            {/* Conditional Action Sections */}
            <div className="mt-4 flex flex-col space-y-10">
              
              {/* Buy Tickets CTA */}
              <div className="flex flex-col">
                <p className="text-white text-[15px] italic font-light mb-4">
                  Si todavía no tienes entradas, échale un ojo a los <span className="font-bold">eventos disponibles aquí.</span>
                </p>
                <div className="w-full relative shadow-[0_4px_20px_rgba(225,6,0,0.2)]">
                  <button 
                    onClick={() => handleNotImplemented('Comprar Entradas')}
                    className="w-full h-[54px] bg-[#e10600] relative overflow-hidden active:brightness-90 transition-all flex items-center justify-center -skew-x-12"
                  >
                     <svg className="absolute top-1/2 -translate-y-1/2 left-[-10px] h-[150%] w-auto text-white opacity-[0.25] pointer-events-none skew-x-12" viewBox="0 0 200 100" fill="none" preserveAspectRatio="xMinYMax meet">
                        <path d="M 0 50 Q 30 50 60 40 C 90 30 110 30 130 50 C 150 70 140 90 100 90 C 60 90 40 70 20 80" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
                     </svg>
                     <span className="skew-x-12 text-white font-black italic uppercase tracking-widest text-[16px] relative z-10 drop-shadow-sm">
                       COMPRAR ENTRADAS
                     </span>
                  </button>
                </div>
              </div>

              {/* Login CTA */}
              <div className="flex flex-col">
                <p className="text-white text-[15px] italic font-light mb-4 leading-relaxed">
                  Si ya tienes tickets, añádelos aquí <span className="font-bold">inicia sesión para poder importarlas.</span>
                </p>
                <div className="w-full relative shadow-[0_4px_20px_rgba(225,6,0,0.2)]">
                  <button 
                    onClick={() => handleNotImplemented('Iniciar Sesión')}
                    className="w-full h-[54px] bg-[#e10600] relative overflow-hidden active:brightness-90 transition-all flex items-center justify-center -skew-x-12"
                  >
                     <svg className="absolute top-1/2 -translate-y-1/2 left-[-10px] h-[150%] w-auto text-white opacity-[0.25] pointer-events-none skew-x-12" viewBox="0 0 200 100" fill="none" preserveAspectRatio="xMinYMax meet">
                        <path d="M 0 50 Q 30 50 60 40 C 90 30 110 30 130 50 C 150 70 140 90 100 90 C 60 90 40 70 20 80" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
                     </svg>
                     <span className="skew-x-12 text-white font-black italic uppercase tracking-widest text-[16px] relative z-10 drop-shadow-sm">
                       INICIA SESIÓN
                     </span>
                  </button>
                </div>
              </div>

            </div>
          </div>

          {/* ========================================================= */}
          {/* VISTA CUENTA (Account) */}
          {/* ========================================================= */}
          <div className={activeTab === 'account' ? 'flex flex-col min-h-full pb-[80px]' : 'hidden'}>
            
            {/* Top Section with Background */}
            <div className="relative w-full h-[400px] flex flex-col justify-center items-center px-6">
              
               {/* Background Image and Gradient overlay */}
               <div className="absolute inset-0 z-0">
                 {/* Reusing the circuit background image for consistency with the screenshot's vibe */}
                 <img src="https://www.circuitcat.com/wp-content/uploads/2025/06/2506012321_piastri_norris-scaled.jpg" alt="Account Background" className="w-full h-full object-cover opacity-60 grayscale-[30%]" />
               </div>
               {/* Top downward gradient and bottom solid dark transition */}
               <div className="absolute inset-0 bg-gradient-to-b from-[#131620]/80 via-[#131620]/60 to-[#131620] z-10"></div>
              
               <div className="relative z-20 flex flex-col items-center text-center w-full mt-8">
                 {/* User Icon within Hexagon-like shape */}
                 <div className="mb-4">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" />
                      <circle cx="12" cy="10" r="3" />
                      <path d="M7 20C7 17.2386 9.23858 15 12 15C14.7614 15 17 17.2386 17 20" />
                    </svg>
                 </div>

                 <h1 className="text-white font-black italic text-[36px] tracking-tight mb-2 drop-shadow-md">
                   ¡Hola!
                 </h1>
                 
                 <p className="text-white text-[15px] font-medium leading-snug max-w-[280px] drop-shadow-md">
                   Identifícate para poder importar tus entradas a la aplicación
                 </p>
                 
               </div>
            </div>

            {/* Bottom Section overlapping the background */}
            <div className="relative z-10 flex-1 bg-[#131620] w-full flex flex-col items-center">
                
                {/* Login Button with skewed style overlaying the separation */}
                <div className="w-full px-6 -mt-10 mb-8 z-40">
                  <button 
                    onClick={() => handleNotImplemented('Iniciar Sesión')}
                    className="w-full h-[64px] bg-[#e10600] relative overflow-hidden active:brightness-90 transition-all flex items-center justify-center -skew-x-12 shadow-[4px_4px_0px_rgba(0,0,0,0.3)] shadow-red-900/20"
                  >
                     <svg className="absolute top-1/2 -translate-y-1/2 left-[-10px] h-[150%] w-auto text-white opacity-[0.25] pointer-events-none skew-x-12" viewBox="0 0 200 100" fill="none" preserveAspectRatio="xMinYMax meet">
                        <path d="M 0 50 Q 30 50 60 40 C 90 30 110 30 130 50 C 150 70 140 90 100 90 C 60 90 40 70 20 80" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
                     </svg>
                     <span className="skew-x-12 text-white font-black italic uppercase tracking-widest text-[18px] relative z-10 drop-shadow-sm">
                       INICIA SESIÓN
                     </span>
                  </button>
                </div>

                {/* Settings Menu List */}
                <div className="w-full bg-[#1c1e2b] rounded-[1.5rem] mt-2 pb-8 flex-1 min-h-[300px]">
                  
                  {/* Menu Item 1: Preferencias */}
                  <button onClick={() => handleNotImplemented('Preferencias')} className="w-full flex items-center justify-between px-6 py-6 border-b border-[#2a2d3d] hover:bg-white/5 transition-colors group">
                    <div className="flex items-center gap-4 text-white">
                      <Settings size={22} strokeWidth={1.5} className="text-white" />
                      <span className="font-semibold text-[15px]">Preferencias</span>
                    </div>
                    <ChevronRight className="text-white group-hover:translate-x-1 transition-transform" size={24} />
                  </button>

                  {/* Menu Item 2: Fidelización */}
                  <button onClick={() => handleNotImplemented('Fidelización')} className="w-full flex items-center justify-between px-6 py-6 border-b border-[#2a2d3d] hover:bg-white/5 transition-colors group">
                    <div className="flex items-center gap-4 text-white">
                      <Award size={22} strokeWidth={1.5} className="text-white" />
                      <span className="font-semibold text-[15px]">Fidelización</span>
                      <div className="ml-2 bg-[#e10600] px-2.5 py-1 -skew-x-12">
                         <span className="skew-x-12 block text-white text-[10px] font-normal tracking-wide lowercase">Próximamente</span>
                      </div>
                    </div>
                    <ChevronRight className="text-white group-hover:translate-x-1 transition-transform" size={24} />
                  </button>

                </div>
            </div>
          </div>
        </div>

        {/* NAVEGACIÓN INFERIOR (Footer) */}
        <div className={`fixed sm:absolute bottom-0 left-0 w-full h-[72px] bg-[#1d202f] border-t border-gray-800 flex justify-around items-center px-1 z-20 ${activeTab === 'event_detail' ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'} transition-all duration-300`}>
          {navigationItems.map((item) => (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${activeTab === item.id ? 'text-white' : 'text-[#858896] hover:text-white'}`}>
              <item.icon size={22} strokeWidth={1.5} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          ))}
        </div>

        {/* BOTÓN FLOTANTE COMPRAR ENTRADAS */}
        <div className={`fixed sm:absolute bottom-0 left-0 right-0 z-40 transition-transform duration-300 ${activeTab === 'event_detail' ? 'translate-y-0' : 'translate-y-full'}`}>
          <button
            onClick={() => setActiveTab('ticket_selection')}
            className="w-full h-[88px] bg-[#e10600] flex items-center justify-between px-8 rounded-t-[2.5rem] relative overflow-hidden active:brightness-90 transition-all"
          >
             <svg className="absolute bottom-[-10px] left-[-20px] h-[130%] w-auto text-white opacity-[0.2] pointer-events-none" viewBox="0 0 160 80" fill="none" preserveAspectRatio="xMinYMax meet">
                <path d="M0 80 C 20 80, 15 45, 70 25 C 110 10, 160 10, 180 15" stroke="currentColor" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
             </svg>
             <div className="flex-1 flex justify-center ml-6">
               <span className="skew-x-12 text-white font-black italic uppercase tracking-wider text-[22px] relative z-10 drop-shadow-md">COMPRAR ENTRADAS</span>
             </div>
             <div className="text-white relative z-10 -mr-2 drop-shadow-md">
               <ChevronRight size={32} strokeWidth={3} />
             </div>
          </button>
        </div>

        {/* NOTIFICACIONES / TOAST */}
        <div className={`fixed sm:absolute bottom-[95px] left-0 right-0 px-4 transition-all duration-300 z-50 ${toast.show ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none'}`}>
          <div className="bg-[#1e1e1e] text-white px-5 py-4 rounded-lg shadow-2xl flex items-center justify-between mx-auto w-full border-l-4 border-[#e10600]">
            <span className="text-[14px] leading-snug font-medium">{toast.message}</span>
          </div>
        </div>
        
      </div>
    </div>
  );
}
