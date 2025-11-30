
import React, { useState, useEffect } from 'react';
import { Flame, X, Sparkles, Phone, Heart, ShieldAlert } from 'lucide-react';

interface RitualModalProps {
  onClose: () => void;
}

const RitualModal: React.FC<RitualModalProps> = ({ onClose }) => {
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<'write' | 'burning' | 'done' | 'crisis'>('write');
  const [canCloseCrisis, setCanCloseCrisis] = useState(false);

  // Nettoyage automatique après la phase finale (si succès)
  useEffect(() => {
    if (phase === 'done') {
      const timer = setTimeout(() => {
        onClose();
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [phase, onClose]);

  const handleBurn = () => {
    if (!text.trim()) return;

    // --- SAFETY INTERCEPTOR ---
    const dangerPattern = /suicide|mourir|mort|tuer|en finir|plus envie de vivre|partir pour toujours|disparaître/i;
    
    if (dangerPattern.test(text)) {
        setPhase('crisis');
        setTimeout(() => {
            setCanCloseCrisis(true);
        }, 5000);
        return;
    }
    // --------------------------

    setPhase('burning');
    setTimeout(() => {
      setPhase('done');
    }, 2000);
  };

  // NOUVEAU THEME SOMBRE MAIS PLUS NEUTRE (CHARCOAL)
  
  return (
    <div className={`fixed inset-0 z-[60] flex items-center justify-center p-4 animate-in fade-in duration-500 ${phase === 'crisis' ? 'bg-[#FFF1F2]' : 'bg-[#1F2937]'}`}>
      <div className="max-w-lg w-full relative flex flex-col items-center text-center">
        
        {/* Bouton Fermer (Haut Droite) */}
        {(phase === 'write') && (
          <button 
            onClick={onClose} 
            className={`absolute -top-16 right-0 transition-colors p-2 text-white/50 hover:text-white`}
          >
            <X size={32} />
          </button>
        )}

        {/* --- PHASE 1 : ÉCRITURE --- */}
        {phase === 'write' && (
          <div className="w-full animate-in slide-in-from-bottom-4 duration-700">
            <div className="mb-8 flex justify-center text-accent-orange opacity-90">
                <Flame size={56} />
            </div>
            <h2 className="text-4xl font-bold text-white mb-4">Lâcher-Prise</h2>
            <p className="text-gray-400 mb-10 font-medium leading-relaxed text-lg">
              Dépose ici ce qui te pèse. <br/>
              Ces mots ne seront jamais enregistrés. Ils disparaîtront à jamais.
            </p>
            
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Je laisse partir..."
              className="w-full h-56 bg-gray-800/50 border border-gray-700 rounded-[2rem] p-8 text-white placeholder-gray-600 focus:ring-1 focus:ring-accent-orange outline-none resize-none mb-10 transition-all text-xl font-medium leading-loose shadow-inner"
              autoFocus
            />

            <button
              onClick={handleBurn}
              disabled={!text.trim()}
              className="w-full py-5 rounded-2xl bg-accent-orange hover:bg-red-500 text-white font-bold tracking-widest uppercase text-xs shadow-lg transition-all transform hover:scale-[1.02] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              <Flame size={16} /> S'en libérer
            </button>
          </div>
        )}

        {/* --- PHASE 2 : ANIMATION DESTRUCTION --- */}
        {phase === 'burning' && (
           <div className="w-full relative">
             <div className="animate-vanish pointer-events-none select-none opacity-80">
                <div className="bg-gray-800 p-10 rounded-3xl text-gray-300 font-medium text-xl text-center blur-sm border border-gray-700">
                    {text}
                </div>
             </div>
             <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-2 h-2 bg-accent-orange rounded-full shadow-[0_0_120px_80px_rgba(231,111,81,0.3)] animate-pulse"></div>
             </div>
           </div>
        )}

        {/* --- PHASE 3 : LIBÉRATION --- */}
        {phase === 'done' && (
          <div className="animate-in zoom-in duration-1000 flex flex-col items-center">
            <Sparkles size={56} className="text-sage-300 mb-8 opacity-80" />
            <h3 className="text-3xl md:text-4xl font-bold text-white mb-6 leading-tight">
              C'est fini.
            </h3>
            <p className="text-gray-400 text-xl font-light">
              Cette pensée ne t'appartient plus.
            </p>
          </div>
        )}

        {/* --- PHASE CRITIQUE : SAFETY (Fond Clair / Texte Sombre) --- */}
        {phase === 'crisis' && (
            <div className="w-full animate-in zoom-in duration-300 flex flex-col items-center bg-white p-10 rounded-[2.5rem] border-4 border-rose-100 shadow-2xl">
                <div className="bg-rose-600 text-white p-5 rounded-full mb-8 shadow-lg animate-bounce">
                    <ShieldAlert size={40} />
                </div>
                
                <h3 className="text-2xl font-extrabold text-gray-900 mb-6 uppercase tracking-wide">
                    Je ne peux pas ignorer ce message.
                </h3>
                
                <p className="text-gray-800 mb-10 leading-relaxed font-medium text-lg">
                    Tu traverses un moment extrêmement sombre, mais tu n'as pas à porter ça toute seule. 
                    <strong className="block mt-2 font-bold text-rose-700">Tu es précieuse.</strong>
                    Il existe des gens formés pour t'écouter maintenant, sans jugement.
                </p>

                <div className="w-full space-y-4">
                    <a 
                        href="tel:3114" 
                        className="flex items-center justify-center gap-3 w-full py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold text-xl shadow-lg transition-transform hover:scale-[1.02]"
                    >
                        <Phone size={24} /> Appeler le 3114 (Gratuit)
                    </a>
                    
                    <a 
                        href="tel:112" 
                        className="flex items-center justify-center gap-3 w-full py-4 bg-gray-50 hover:bg-gray-100 text-gray-900 border-2 border-gray-200 rounded-2xl font-bold text-lg shadow-md transition-transform hover:scale-[1.02]"
                    >
                        <Phone size={20} /> Appeler le 112 (Urgences)
                    </a>
                </div>

                <div className="mt-8 flex items-center gap-2 text-gray-500 text-sm font-bold">
                    <Heart size={16} fill="currentColor" className="text-rose-500" />
                    <span>S'il te plaît, reste avec nous.</span>
                </div>

                {/* Porte de sortie après 5 secondes */}
                {canCloseCrisis && (
                    <button 
                        onClick={onClose}
                        className="mt-6 text-gray-400 hover:text-gray-600 underline text-sm font-medium transition-colors animate-in fade-in duration-1000"
                    >
                        Je suis en sécurité maintenant, retour à AMY.
                    </button>
                )}
            </div>
        )}

      </div>
    </div>
  );
};

export default RitualModal;