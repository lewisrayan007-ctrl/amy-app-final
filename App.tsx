
import React, { useState, useEffect, useRef } from 'react';
import { Flower2, Wind, Trash2, Menu, X, Eye, EyeOff, Sparkles, MessageCircle, BookOpen, Share2, HeartHandshake, Copy, Flame, Moon, Frown, Meh, Smile, Zap, LayoutGrid } from 'lucide-react';
import html2canvas from 'html2canvas';
import ChatInterface from './components/ChatInterface';
import Journal from './components/Journal';
import RitualModal from './components/RitualModal';
import { resetChatSession, generateMantra, generateSOSMessages, generateMantraVisual, startEveningRitualSession } from './services/geminiService';
import { JournalEntry, AuraColors, Message } from './types';

const App: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'chat' | 'journal'>('home');
  
  // STATE LIFTED FROM CHATINTERFACE
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Bonjour. Je suis AMY. Comment te sens-tu en ce moment ? Je t'écoute, par écrit ou de vive voix.",
      timestamp: new Date()
    }
  ]);

  // Initialisation STRICTE : "Calme" par défaut
  const [currentMood, setCurrentMood] = useState<string>("Neutre");
  const [auraColors, setAuraColors] = useState<AuraColors>({ 
      start: "#F5F7F4", 
      end: "#E6EBE3",   
      moodName: "Calme" 
  });
  
  const [chatKey, setChatKey] = useState(0); 
  const [showBreathing, setShowBreathing] = useState(false);
  const [isDiscreteMode, setIsDiscreteMode] = useState(false);
  
  // EVENING RITUAL STATE
  const [isEveningMode, setIsEveningMode] = useState(false);
  
  // Feature States
  const [showInsightCard, setShowInsightCard] = useState(false);
  const [currentMantra, setCurrentMantra] = useState("");
  const [mantraImage, setMantraImage] = useState<string | null>(null);
  const [isGeneratingMantra, setIsGeneratingMantra] = useState(false);
  const mantraRef = useRef<HTMLDivElement>(null); // Référence pour la capture d'image
  
  const [showSOSModal, setShowSOSModal] = useState(false);
  const [sosMessages, setSosMessages] = useState<string[]>([]);
  const [isGeneratingSOS, setIsGeneratingSOS] = useState(false);
  
  // Ritual Modal State
  const [showRitualModal, setShowRitualModal] = useState(false);

  // Journal State
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  
  // Toast Notification State
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const handleReset = () => {
    if (confirm("Veux-tu vraiment effacer notre conversation et recommencer ?")) {
        resetChatSession();
        setChatKey(prev => prev + 1);
        setCurrentMood("Neutre");
        setMessages([{
            id: 'welcome',
            role: 'model',
            text: "Bonjour. Je suis AMY. Comment te sens-tu en ce moment ? Je t'écoute, par écrit ou de vive voix.",
            timestamp: new Date()
        }]);
        setAuraColors({ start: "#F5F7F4", end: "#E6EBE3", moodName: "Neutre" });
        setIsEveningMode(false); // Reset evening mode
        setIsMobileMenuOpen(false);
    }
  };

  const handleStartEveningRitual = () => {
      setIsEveningMode(true);
      setActiveTab('chat');
      setIsMobileMenuOpen(false);
      
      const openingMessage = startEveningRitualSession();
      setMessages([{
          id: Date.now().toString(),
          role: 'model',
          text: openingMessage,
          timestamp: new Date()
      }]);
      setChatKey(prev => prev + 1); // Force re-render of chat component
  };

  const triggerToast = (msg: string) => {
      setToastMessage(msg);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
  }

  const handleSaveJournalEntry = (content: string) => {
      const newEntry: JournalEntry = {
          id: Date.now().toString(),
          date: new Date().toISOString(),
          content,
          mood: isEveningMode ? 'Rituel Soir' : currentMood
      };
      setJournalEntries(prev => [...prev, newEntry]);
      setActiveTab('journal');
      triggerToast("Entrée sauvegardée avec succès ✨");
  };

  const handleMoodUpdate = (moodData: any) => {
      if (moodData && typeof moodData === 'object' && 'start' in moodData) {
          console.log("🎨 [APP] Application de l'Aura Stricte :", moodData.moodName, moodData.start, moodData.end);
          setAuraColors({
              start: moodData.start,
              end: moodData.end,
              moodName: moodData.moodName
          });
          setCurrentMood(moodData.moodName);
      }
  };

  // Helper to manually set mood from dashboard
  const handleManualMoodSelect = (moodName: string, startColor: string, endColor: string) => {
      setCurrentMood(moodName);
      setAuraColors({
          start: startColor,
          end: endColor,
          moodName: moodName
      });
      triggerToast(`Humeur enregistrée : ${moodName}`);
  };

  const handleOpenMantra = async () => {
      setShowInsightCard(true);
      setIsGeneratingMantra(true);
      setMantraImage(null); // Reset image précédente

      const [mantraResult, image] = await Promise.all([
          generateMantra(messages), 
          generateMantraVisual(currentMood)
      ]);
      
      setCurrentMantra(mantraResult.mantra);
      setMantraImage(image);
      setIsGeneratingMantra(false);
  };

  const handleShareMantraImage = async () => {
      if (!mantraRef.current) return;
      triggerToast("Création de l'image... 🎨");
      try {
          const canvas = await html2canvas(mantraRef.current, {
              scale: 2, backgroundColor: null, useCORS: true, logging: false
          });
          canvas.toBlob(async (blob) => {
              if (!blob) { triggerToast("Erreur de génération ❌"); return; }
              const file = new File([blob], 'mantra-amy.png', { type: 'image/png' });
              if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                  try {
                      await navigator.share({ files: [file], title: 'Mon Mantra AMY', text: `"${currentMantra}" — AMY Espace de Sérénité 🌿` });
                      triggerToast("Partagé avec succès ! ✨");
                  } catch (err) { console.log("Partage annulé"); }
              } else {
                  const link = document.createElement('a');
                  link.download = 'mantra-amy.png';
                  link.href = canvas.toDataURL('image/png');
                  link.click();
                  triggerToast("Image téléchargée ! 📸");
              }
          }, 'image/png');
      } catch (error) { console.error("Erreur html2canvas:", error); triggerToast("Oups, impossible de créer l'image."); }
  };

  const handleOpenSOS = async () => {
      setShowSOSModal(true);
      setIsGeneratingSOS(true);
      const messages = await generateSOSMessages(currentMood);
      setSosMessages(messages);
      setIsGeneratingSOS(false);
  };

  const copyToClipboard = (text: string) => {
      navigator.clipboard.writeText(text);
      triggerToast("Copié ! Prêt à coller.");
  };

  const sendToWhatsApp = (text: string) => {
      const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank');
      triggerToast("Ouverture de WhatsApp... 💬");
  };

  const discreteBgClass = "bg-white";
  const textClass = isDiscreteMode ? "text-gray-600" : (isEveningMode ? "text-white" : "text-charcoal-900");
  const sidebarClass = isDiscreteMode 
    ? "bg-white border-r border-gray-200" 
    : (isEveningMode ? "bg-charcoal-900/50 backdrop-blur-md border-r border-charcoal-800" : "bg-sage-50 border-r border-sage-200");

  let ambientStyle = {};
  if (!isDiscreteMode) {
      if (isEveningMode) {
          ambientStyle = { backgroundImage: 'linear-gradient(to bottom, #111827, #1f2937)', backgroundSize: '100% 100%' };
      } else {
          ambientStyle = { backgroundColor: '#F5F7F4' }; // Simple clean background for Mindify style
      }
  }

  return (
    <div className={`flex h-screen w-full overflow-hidden font-sans transition-colors duration-1000 ${isDiscreteMode ? discreteBgClass : 'bg-sage-50'} ${textClass}`}>
      
      {/* Mobile Header */}
      <div className={`md:hidden fixed top-0 w-full h-16 border-b z-20 flex items-center justify-between px-6 transition-colors ${isDiscreteMode ? 'bg-white border-gray-200' : 'bg-sage-50/90 backdrop-blur-md border-sage-200'}`}>
        <span className="font-bold text-xl tracking-tight text-sage-600 flex items-center gap-2"><Flower2 size={24} className="text-sage-400"/> AMY</span>
        <div className="flex gap-4">
             <button onClick={() => setIsDiscreteMode(!isDiscreteMode)} className="opacity-70">
                {isDiscreteMode ? <EyeOff size={20} /> : <Eye size={20} />}
             </button>
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? <X /> : <Menu />}
            </button>
        </div>
      </div>

      {/* Sidebar / Dashboard */}
      <aside
        className={`
          fixed md:static top-16 md:top-0 bottom-0 left-0 z-10
          w-72 flex flex-col
          transition-all duration-300 ease-in-out px-4 py-8
          ${sidebarClass}
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div className="hidden md:flex items-center justify-between mb-10 px-2">
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white transition-colors ${isDiscreteMode ? 'bg-gray-400' : 'bg-sage-400'}`}>
                    <Flower2 size={22} />
                </div>
                <h1 className={`font-bold text-2xl tracking-tight ${isEveningMode && !isDiscreteMode ? 'text-white' : 'text-sage-600'}`}>AMY</h1>
            </div>
            
            <button 
                onClick={() => setIsDiscreteMode(!isDiscreteMode)}
                className={`p-2 rounded-xl transition-colors ${isDiscreteMode ? 'bg-gray-200 text-gray-600' : 'bg-sage-200 text-sage-600 hover:bg-sage-300'}`}
                title="Mode Discret"
            >
                {isDiscreteMode ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
        
        {/* Navigation Tabs */}
        <nav className="space-y-2 mb-8 flex-1">
            <button 
                onClick={() => { setActiveTab('home'); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-[2rem] font-bold text-sm transition-all duration-300 ${
                    activeTab === 'home' 
                    ? (isDiscreteMode ? 'bg-gray-200 text-gray-900' : 'bg-sage-400 text-white shadow-soft') 
                    : (isEveningMode ? 'text-white/70 hover:bg-white/10' : 'hover:bg-white text-charcoal-800')
                }`}
            >
                <LayoutGrid size={20} /> Accueil
            </button>
            <button 
                onClick={() => { setActiveTab('chat'); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-[2rem] font-bold text-sm transition-all duration-300 ${
                    activeTab === 'chat' 
                    ? (isDiscreteMode ? 'bg-gray-200 text-gray-900' : 'bg-sage-400 text-white shadow-soft') 
                    : (isEveningMode ? 'text-white/70 hover:bg-white/10' : 'hover:bg-white text-charcoal-800')
                }`}
            >
                <MessageCircle size={20} /> Discussion
            </button>
            <button 
                onClick={() => { setActiveTab('journal'); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-[2rem] font-bold text-sm transition-all duration-300 ${
                    activeTab === 'journal' 
                    ? (isDiscreteMode ? 'bg-gray-200 text-gray-900' : 'bg-sage-400 text-white shadow-soft') 
                    : (isEveningMode ? 'text-white/70 hover:bg-white/10' : 'hover:bg-white text-charcoal-800')
                }`}
            >
                <BookOpen size={20} /> Journal
            </button>
        </nav>

        {/* Bottom Actions */}
        <div className={`pt-6 space-y-3 border-t ${isDiscreteMode ? 'border-gray-200' : (isEveningMode ? 'border-white/10' : 'border-sage-200')}`}>
             <button 
                onClick={handleReset}
                className={`w-full flex items-center justify-center gap-2 text-xs font-bold transition-colors py-3 rounded-2xl ${
                    isDiscreteMode ? 'text-gray-400 hover:text-gray-600' : (isEveningMode ? 'text-white/50 hover:text-white' : 'text-sage-400 hover:text-sage-600 hover:bg-sage-100')
                }`}
            >
                <Trash2 size={16} /> {isDiscreteMode ? 'Effacer' : 'Nouvelle Session'}
            </button>
        </div>
      </aside>

      {/* Main Content */}
      <main 
        className={`flex-1 h-full pt-16 md:pt-0 relative w-full transition-all duration-[2000ms] ease-in-out`}
        style={ambientStyle}
      >
         {activeTab === 'home' && (
             <div className="p-6 md:p-10 h-full overflow-y-auto">
                 <header className="mb-8">
                     <h2 className="text-3xl font-extrabold text-charcoal-900 mb-1">Bonjour,</h2>
                     <p className="text-sage-500 font-medium">Comment te sens-tu aujourd'hui ?</p>
                 </header>

                 {/* Mood Tracker Faces */}
                 <div className="bg-white p-6 rounded-[2.5rem] shadow-soft mb-10 border border-sage-100">
                     <div className="flex justify-between items-center px-2">
                        {[
                            { color: '#FEE2E2', icon: <Frown size={32} className="text-accent-orange"/>, label: 'Mal', mood: 'Triste' },
                            { color: '#FEF3C7', icon: <Meh size={32} className="text-accent-yellow"/>, label: 'Moyen', mood: 'Neutre' },
                            { color: '#E0E7FF', icon: <Wind size={32} className="text-blue-400"/>, label: 'Calme', mood: 'Sereine' },
                            { color: '#DCFCE7', icon: <Smile size={32} className="text-leaf-500"/>, label: 'Bien', mood: 'Positive' },
                            { color: '#F3E8FF', icon: <Zap size={32} className="text-purple-400"/>, label: 'Super', mood: 'Rayonnante' }
                        ].map((item, idx) => (
                            <button 
                                key={idx}
                                onClick={() => handleManualMoodSelect(item.mood, '#F5F7F4', item.color)}
                                className="flex flex-col items-center gap-2 transition-transform hover:scale-110 focus:scale-110"
                            >
                                <div className="w-14 h-14 rounded-full flex items-center justify-center transition-colors" style={{ backgroundColor: currentMood === item.mood ? item.color : '#F5F7F4' }}>
                                    {item.icon}
                                </div>
                            </button>
                        ))}
                     </div>
                 </div>

                 <h3 className="text-lg font-bold text-charcoal-900 mb-4 px-2">Explorer</h3>
                 <div className="grid grid-cols-2 gap-4 pb-20">
                     <button 
                        onClick={() => setActiveTab('chat')}
                        className="bg-cream-100 p-6 rounded-[2rem] text-left hover:shadow-lg transition-all flex flex-col justify-between h-40 border border-cream-200 group"
                     >
                         <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-sage-500 shadow-sm group-hover:scale-110 transition-transform">
                             <MessageCircle size={20}/>
                         </div>
                         <div>
                             <h4 className="font-bold text-charcoal-900">Parler à AMY</h4>
                             <p className="text-xs text-sage-500 mt-1">Soutien émotionnel IA</p>
                         </div>
                     </button>

                     <button 
                        onClick={() => setShowBreathing(true)}
                        className="bg-sage-100 p-6 rounded-[2rem] text-left hover:shadow-lg transition-all flex flex-col justify-between h-40 border border-sage-200 group"
                     >
                         <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-sage-500 shadow-sm group-hover:scale-110 transition-transform">
                             <Wind size={20}/>
                         </div>
                         <div>
                             <h4 className="font-bold text-charcoal-900">Respiration</h4>
                             <p className="text-xs text-sage-500 mt-1">Cohérence cardiaque</p>
                         </div>
                     </button>

                     <button 
                        onClick={handleOpenMantra}
                        className="bg-orange-50 p-6 rounded-[2rem] text-left hover:shadow-lg transition-all flex flex-col justify-between h-40 border border-orange-100 group"
                     >
                         <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-accent-orange shadow-sm group-hover:scale-110 transition-transform">
                             <Sparkles size={20}/>
                         </div>
                         <div>
                             <h4 className="font-bold text-charcoal-900">Mantra</h4>
                             <p className="text-xs text-sage-500 mt-1">Sagesse du jour</p>
                         </div>
                     </button>

                     <button 
                        onClick={handleStartEveningRitual}
                        className="bg-indigo-50 p-6 rounded-[2rem] text-left hover:shadow-lg transition-all flex flex-col justify-between h-40 border border-indigo-100 group"
                     >
                         <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-indigo-500 shadow-sm group-hover:scale-110 transition-transform">
                             <Moon size={20}/>
                         </div>
                         <div>
                             <h4 className="font-bold text-charcoal-900">Rituel Soir</h4>
                             <p className="text-xs text-sage-500 mt-1">10 min guidées</p>
                         </div>
                     </button>

                     <button 
                        onClick={() => setShowRitualModal(true)}
                        className="col-span-2 bg-charcoal-800 p-6 rounded-[2rem] text-left hover:shadow-lg transition-all flex items-center justify-between h-24 border border-charcoal-900 group relative overflow-hidden"
                     >
                         <div className="relative z-10 flex items-center gap-4">
                            <div className="w-10 h-10 bg-charcoal-700 rounded-full flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform">
                                <Flame size={20}/>
                            </div>
                            <div>
                                <h4 className="font-bold text-white">Lâcher-Prise</h4>
                                <p className="text-xs text-gray-400 mt-1">Rituel de destruction symbolique</p>
                            </div>
                         </div>
                         <Flame size={120} className="absolute -right-6 -bottom-6 text-charcoal-700/50 rotate-12"/>
                     </button>
                 </div>
                 
                 {/* SOS Button Inline */}
                 <button 
                    onClick={handleOpenSOS}
                    className="w-full p-4 rounded-3xl border-2 border-dashed border-sage-200 text-sage-400 font-bold hover:bg-white hover:border-sage-300 hover:text-sage-500 transition-colors flex items-center justify-center gap-2 mb-20"
                 >
                     <HeartHandshake size={18}/> Besoin d'une amie ?
                 </button>
             </div>
         )}
         
         {activeTab === 'chat' && (
             <ChatInterface 
                key={chatKey} 
                messages={messages}
                setMessages={setMessages}
                onMoodDetected={(mood) => handleMoodUpdate(mood)} 
                isDiscreteMode={isDiscreteMode}
                onSaveEntry={handleSaveJournalEntry}
                isEveningMode={isEveningMode}
             />
         )}

         {activeTab === 'journal' && (
             <Journal entries={journalEntries} isDiscreteMode={isDiscreteMode} />
         )}
         
         {/* Toast Notification */}
         {showToast && (
             <div className="absolute top-6 left-1/2 transform -translate-x-1/2 bg-charcoal-900 text-white px-8 py-4 rounded-full shadow-floating z-50 flex items-center gap-3 animate-in slide-in-from-top-5">
                 <Sparkles size={18} className="text-accent-yellow" />
                 <span className="font-bold text-sm tracking-wide">{toastMessage}</span>
             </div>
         )}
      </main>

      {/* --- MODALS --- */}

      {/* RITUAL MODAL */}
      {showRitualModal && (
          <RitualModal onClose={() => setShowRitualModal(false)} />
      )}

      {/* INSIGHT CARD MODAL */}
      {showInsightCard && (
          <div className="fixed inset-0 z-50 bg-charcoal-900/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowInsightCard(false)}>
              <div className="relative" onClick={e => e.stopPropagation()}>
                  <div 
                    ref={mantraRef} 
                    className="overflow-hidden relative shadow-2xl flex flex-col items-center justify-center text-center"
                    style={{ 
                        width: '320px', 
                        height: '500px', 
                        backgroundImage: mantraImage ? `url(${mantraImage})` : 'none',
                        backgroundColor: '#F5F7F4',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                    }}
                  >
                      <div className="absolute inset-0 bg-black/20 backdrop-blur-[0px]" />
                      <div className="absolute inset-4 border border-white/30 pointer-events-none" />
                      <div className="relative z-10 px-8 w-full flex flex-col items-center justify-between h-full py-12">
                          <div className="opacity-80">
                              <span className="text-[10px] font-bold tracking-[0.4em] uppercase text-white drop-shadow-md">Mon Mantra</span>
                          </div>
                          {isGeneratingMantra ? (
                              <div className="flex flex-col items-center animate-pulse">
                                  <Sparkles size={32} className="text-white mb-4" />
                                  <p className="font-bold text-white/80">AMY réfléchit...</p>
                              </div>
                          ) : (
                              <div className="flex-1 flex flex-col justify-center">
                                <h2 className="font-bold text-3xl leading-snug text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
                                    "{currentMantra}"
                                </h2>
                                <div className="w-8 h-1 bg-white/60 mx-auto mt-6 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"></div>
                              </div>
                          )}
                          <div className="flex flex-col items-center gap-1 opacity-90">
                              <span className="font-bold tracking-widest text-xs text-white drop-shadow-md">AMY</span>
                          </div>
                      </div>
                  </div>

                  {!isGeneratingMantra && (
                      <div className="absolute -bottom-20 left-0 right-0 flex justify-center gap-4">
                           <button onClick={handleShareMantraImage} className="flex items-center gap-2 px-8 py-3 bg-white hover:bg-sage-100 rounded-full text-charcoal-900 text-sm transition-colors font-bold tracking-wide shadow-lg">
                                <Share2 size={16} /> Partager
                           </button>
                           <button onClick={() => setShowInsightCard(false)} className="w-11 h-11 bg-white/20 hover:bg-white/40 text-white rounded-full flex items-center justify-center transition-colors">
                                <X size={24} />
                           </button>
                      </div>
                  )}
              </div>
          </div>
      )}

      {/* SOS WHISPER MODAL */}
      {showSOSModal && (
          <div className="fixed inset-0 z-50 bg-sage-900/30 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowSOSModal(false)}>
              <div className="bg-white p-8 rounded-[2rem] max-w-md w-full shadow-floating relative" onClick={e => e.stopPropagation()}>
                   <div className="flex justify-between items-center mb-8">
                       <h3 className="text-xl font-extrabold text-charcoal-900 flex items-center gap-3">
                           <div className="w-10 h-10 bg-accent-orange/10 rounded-full flex items-center justify-center text-accent-orange"><HeartHandshake size={20}/></div>
                           Message à une amie
                       </h3>
                       <button onClick={() => setShowSOSModal(false)} className="text-gray-300 hover:text-gray-500">
                           <X size={24} />
                       </button>
                  </div>
                  
                  {isGeneratingSOS ? (
                      <div className="py-8 text-center text-gray-400">
                          <p className="animate-pulse font-medium">Recherche des mots justes...</p>
                      </div>
                  ) : (
                      <div className="space-y-4">
                          {sosMessages.map((msg, idx) => (
                              <div key={idx} className="group bg-sage-50 hover:bg-white p-5 rounded-3xl border border-sage-100 hover:border-sage-300 hover:shadow-md transition-all flex flex-col gap-4">
                                  <p className="flex-1 text-base text-charcoal-600 font-medium leading-relaxed">"{msg}"</p>
                                  <div className="flex justify-end gap-3 pt-2 w-full">
                                      <button onClick={() => copyToClipboard(msg)} className="px-4 py-2 bg-white border border-gray-100 rounded-xl shadow-sm text-gray-400 hover:text-charcoal-600 transition-all text-xs font-bold flex items-center gap-2">
                                          <Copy size={14} /> Copier
                                      </button>
                                      <button onClick={() => sendToWhatsApp(msg)} className="px-4 py-2 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl shadow-md transition-all text-xs font-bold flex items-center gap-2">
                                          <MessageCircle size={14} /> WhatsApp
                                      </button>
                                  </div>
                              </div>
                          ))}
                      </div>
                  )}
                  <p className="text-xs text-center text-gray-400 mt-8 font-medium">
                      Tu n'es pas seule. ❤️
                  </p>
              </div>
          </div>
      )}

      {/* BREATHING OVERLAY */}
      {showBreathing && (
          <div className="fixed inset-0 z-50 bg-charcoal-900/60 backdrop-blur-md flex items-center justify-center p-4">
              <div className="bg-white p-10 rounded-[3rem] max-w-sm w-full text-center shadow-floating relative border border-sage-100">
                  <button onClick={() => setShowBreathing(false)} className="absolute top-6 right-6 text-gray-300 hover:text-gray-500">
                      <X size={24} />
                  </button>
                  <h3 className="text-2xl font-extrabold text-charcoal-900 mb-10">Cohérence Cardiaque</h3>
                  <div className="flex justify-center mb-10">
                      <div className="w-48 h-48 bg-sage-100 rounded-full animate-breathe flex items-center justify-center shadow-inner">
                          <div className="w-24 h-24 bg-white rounded-full shadow-card flex items-center justify-center text-sage-500">
                            <Wind size={32} />
                          </div>
                      </div>
                  </div>
                  <p className="text-sage-500 font-medium mb-2">Inspire quand le cercle grandit...</p>
                  <p className="text-sage-500 font-medium">Expire quand il rétrécit.</p>
              </div>
          </div>
      )}
      
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-charcoal-900/20 backdrop-blur-sm z-0 md:hidden" onClick={() => setIsMobileMenuOpen(false)}/>
      )}
    </div>
  );
};

export default App;
