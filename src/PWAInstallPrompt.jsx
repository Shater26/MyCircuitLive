import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare } from 'lucide-react';

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Detectar iOS
    const ios = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
    setIsIOS(ios);

    // Comprobar si ya estamos en modo standalone
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

    // Si es iOS y no está instalada, mostrar el cartel directamente
    if (ios && !isStandalone) {
      setIsVisible(true);
    }

    // Escuchar el evento que indica que la PWA se puede instalar en Android/Chrome Desktop
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!isStandalone) {
        setIsVisible(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Escuchar cuando la app se haya instalado con éxito
    window.addEventListener('appinstalled', () => {
      setIsVisible(false);
      setDeferredPrompt(null);
      console.log('PWA instalada correctamente');
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    // Mostrar el prompt nativo
    deferredPrompt.prompt();

    // Esperar a que el usuario responda al prompt
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`Resultado de la instalación: ${outcome}`);

    // Limpiar la variable, ya no se puede usar el mismo prompt de nuevo
    setDeferredPrompt(null);
    setIsVisible(false);
  };

  const handleDismiss = () => {
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[90%] max-w-[360px] bg-[#1a1c29] border border-[#e10600]/30 shadow-[0_10px_40px_rgba(225,6,0,0.2)] rounded-2xl p-4 z-50 flex flex-col gap-3 animate-slide-up">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#e10600] rounded-xl shadow-lg flex items-center justify-center shrink-0">
             <Download size={20} className="text-white" />
          </div>
          <div>
            <h3 className="text-white font-black italic text-[15px] leading-tight mb-1">INSTALAR APP</h3>
            {isIOS ? (
              <div className="text-gray-400 text-[11px] leading-snug flex flex-col gap-1 mt-1">
                <span className="flex items-center gap-1.5">1. Pulsa <Share size={12} className="inline text-white" /> Compartir.</span>
                <span className="flex items-center gap-1.5">2. Selecciona <PlusSquare size={12} className="inline text-white" /> Añadir a la pantalla de inicio.</span>
              </div>
            ) : (
              <p className="text-gray-400 text-[11px] leading-snug">
                Añade Circuit a tu pantalla de inicio para una experiencia más rápida.
              </p>
            )}
          </div>
        </div>
        <button onClick={handleDismiss} className="p-1 -mt-1 -mr-1 text-gray-500 hover:text-white transition-colors">
           <X size={16} />
        </button>
      </div>
      
      {!isIOS && (
        <button 
          onClick={handleInstallClick}
          className="w-full bg-[#e10600] hover:bg-[#cc0000] text-white font-black italic uppercase tracking-wider text-[13px] py-2.5 rounded-lg active:scale-[0.98] transition-all"
        >
          INSTALAR AHORA
        </button>
      )}
    </div>
  );
}
