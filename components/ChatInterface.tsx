import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Sparkles, Mic, Square, Volume2, VolumeX, BookOpen, X, Check, Moon } from 'lucide-react';
import { Message } from '../types';
import { sendMessageToGemini, analyzeUserEmotion, generateSpeechFromText, generateJournalEntry } from '../services/geminiService';

interface ChatInterfaceProps {
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  onMoodDetected: (mood: string) => void;
  isDiscreteMode: boolean;
  onSaveEntry: (content: string) => void;
  isEveningMode?: boolean; // NEW PROP
}

const TypingIndicator = () => (
    <div className="flex space-x-1.5 items-center h-4">
        <div className="w-2 h-2 bg-sage-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
        <div className="w-2 h-2 bg-sage-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
        <div className="w-2 h-2 bg-sage-400 rounded-full animate-bounce"></div>
    </div>
);

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, setMessages, onMoodDetected, isDiscreteMode, onSaveEntry, isEveningMode }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAudioResponseEnabled, setIsAudioResponseEnabled] = useState(false);
  
  // Magic Journaling State
  const [showJournalModal, setShowJournalModal] = useState(false);
  const [journalEntry, setJournalEntry] = useState('');
  const [isGeneratingJournal, setIsGeneratingJournal] = useState(false);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert("Désolé, ton navigateur ne supporte pas l'enregistrement audio.");
        return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        const base64Audio = await blobToBase64(audioBlob);
        handleSend(undefined, base64Audio, 'audio/webm', audioUrl);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error("Error accessing microphone:", err);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };
  
  const createWavUrl = (base64Data: string): string => {
     const byteCharacters = atob(base64Data);
     const len = byteCharacters.length;
     const bytes = new Uint8Array(len);
     for (let i = 0; i < len; i++) bytes[i] = byteCharacters.charCodeAt(i);
     const wavHeader = new ArrayBuffer(44);
     const view = new DataView(wavHeader);
     const sampleRate = 24000;
     const numChannels = 1;
     const bitsPerSample = 16;
     const writeString = (view: DataView, offset: number, string: string) => {
       for (let i = 0; i < string.length; i++) view.setUint8(offset + i, string.charCodeAt(i));
     };
     writeString(view, 0, 'RIFF');
     view.setUint32(4, 36 + len, true);
     writeString(view, 8, 'WAVE');
     writeString(view, 12, 'fmt ');
     view.setUint32(16, 16, true);
     view.setUint16(20, 1, true);
     view.setUint16(22, numChannels, true);
     view.setUint32(24, sampleRate, true);
     view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
     view.setUint16(32, numChannels * (bitsPerSample / 8), true);
     view.setUint16(34, bitsPerSample, true);
     writeString(view, 36, 'data');
     view.setUint32(40, len, true);
     const blob = new Blob([wavHeader, bytes], { type: 'audio/wav' });
     return URL.createObjectURL(blob);
  }

  const handleSend = async (text?: string, audioBase64?: string, mimeType?: string, audioUrl?: string) => {
    if (!text && !audioBase64) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: text || (audioBase64 ? "Message audio" : ""),
      audioUrl: audioUrl,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    if (!isDiscreteMode) {
        analyzeUserEmotion(text || "Audio").then(mood => onMoodDetected(mood));
    }

    try {
      const responseText = await sendMessageToGemini(text || "", audioBase64, mimeType);
      
      let botAudioUrl: string | undefined = undefined;
      if (isAudioResponseEnabled && !isDiscreteMode) {
         const ttsBase64 = await generateSpeechFromText(responseText);
         if (ttsBase64) {
             botAudioUrl = createWavUrl(ttsBase64);
             const audio = new Audio(botAudioUrl);
             audio.play().catch(e => console.warn("Autoplay blocked", e));
         }
      }
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        audioUrl: botAudioUrl,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error("Failed to get response", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMagicJournaling = async () => {
      setIsGeneratingJournal(true);
      setShowJournalModal(true);
      const entry = await generateJournalEntry(messages, isEveningMode ? 'EVENING' : undefined);
      setJournalEntry(entry);
      setIsGeneratingJournal(false);
  };

  const handleSaveClick = () => {
      onSaveEntry(journalEntry);
      setShowJournalModal(false);
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(input);
    }
  };

  // Styling helpers
  const getBubbleStyle = (role: 'user' | 'model') => {
      if (isDiscreteMode) {
          if (role === 'user') return 'bg-gray-100 text-gray-800 rounded-none border-b border-gray-300';
          return 'bg-white text-gray-600 rounded-none italic pl-0';
      }
      
      // EVENING MODE STYLING
      if (isEveningMode) {
          if (role === 'user') return 'bg-indigo-600 text-white rounded-[1.5rem] rounded-br-sm shadow-sm font-medium';
          return 'bg-charcoal-900 text-indigo-100 rounded-[1.5rem] rounded-bl-sm shadow-sm';
      }

      // MINDIFY STYLE
      if (role === 'user') return 'bg-leaf-500 text-white rounded-[1.5rem] rounded-br-sm shadow-md font-medium';
      return 'bg-white text-charcoal-800 rounded-[1.5rem] rounded-bl-sm shadow-card border border-sage-50';
  };

  return (
    <div className="flex flex-col h-full relative">
        {/* Toolbar */}
        {!isDiscreteMode && (
            <div className="absolute top-4 right-6 z-10 flex gap-2">
                <button 
                    onClick={() => setIsAudioResponseEnabled(!isAudioResponseEnabled)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all shadow-sm ${
                        isAudioResponseEnabled 
                        ? 'bg-sage-400 text-white' 
                        : (isEveningMode ? 'bg-indigo-900/50 text-indigo-200 border border-indigo-500/30' : 'bg-white text-sage-500 border border-white hover:bg-white')
                    }`}
                >
                    {isAudioResponseEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                    {isAudioResponseEnabled ? "Voix activée" : "Mode silencieux"}
                </button>
            </div>
        )}

      {/* Messages Area */}
      <div className={`flex-1 overflow-y-auto p-6 space-y-8 ${isDiscreteMode ? 'pt-6' : 'pt-16 md:pt-12'}`}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-end gap-4 ${
              msg.role === 'user' ? 'flex-row-reverse' : ''
            }`}
          >
            {!isDiscreteMode && (
                <div
                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm ${
                    msg.role === 'user'
                    ? (isEveningMode ? 'bg-indigo-500 text-white' : 'bg-sage-200 text-sage-600')
                    : (isEveningMode ? 'bg-charcoal-900 text-indigo-300 border border-indigo-900' : 'bg-white text-accent-yellow border border-sage-100')
                }`}
                >
                {msg.role === 'user' ? <User size={14} /> : <Sparkles size={14} />}
                </div>
            )}
            
            <div
              className={`max-w-[85%] p-5 text-[1rem] leading-relaxed transition-all duration-300 ${getBubbleStyle(msg.role)}`}
            >
              {msg.audioUrl && (
                <div className="mb-3">
                    <audio controls src={msg.audioUrl} className="w-full h-8 opacity-90 rounded" />
                </div>
              )}
              {msg.text && msg.text !== "Message audio" && (
                  <p className="whitespace-pre-wrap">{msg.text}</p>
              )}
               {msg.text === "Message audio" && !msg.audioUrl && (
                  <p className="italic opacity-80 flex items-center gap-2"><Mic size={14}/> {msg.text}</p>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className={`flex items-center gap-4 ${isDiscreteMode ? 'pl-0' : 'pl-12'}`}>
            {!isDiscreteMode && (
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-soft ${isEveningMode ? 'bg-charcoal-900 text-indigo-300' : 'bg-white text-accent-yellow'}`}>
                    <Sparkles size={14} />
                </div>
            )}
            <div className={`px-6 py-4 rounded-full ${isDiscreteMode ? 'text-gray-400' : (isEveningMode ? 'bg-charcoal-900/50 text-indigo-200' : 'bg-white shadow-soft')}`}>
                <TypingIndicator />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className={`p-6 pt-2 md:p-8 md:pt-4 ${isDiscreteMode ? 'bg-gray-50' : ''}`}>
        <div className={`
            p-2 flex gap-3 items-center pl-6 relative transition-all duration-300
            ${isDiscreteMode 
                ? 'bg-white border-t border-gray-200 rounded-none' 
                : (isEveningMode ? 'bg-indigo-900/40 backdrop-blur-md border border-indigo-500/20 rounded-[2rem] shadow-glow' : 'bg-white rounded-[2rem] shadow-floating border border-sage-100')
            }
        `}>
          
          {/* Magic Journal Button */}
          {!isDiscreteMode && !isRecording && messages.length > 2 && (
               <button 
                  onClick={handleMagicJournaling}
                  className={`${isEveningMode ? 'text-indigo-300 hover:text-white' : 'text-sage-400 hover:text-sage-600'} transition-colors mr-2 flex items-center gap-2`}
                  title={isEveningMode ? "✨ Clôturer ma journée" : "✨ Résumer dans le journal"}
               >
                  {isEveningMode ? <Moon size={22} fill="currentColor"/> : <BookOpen size={22} />}
                  {isEveningMode && <span className="text-xs font-bold uppercase tracking-wider hidden md:inline">Clôturer</span>}
               </button>
          )}

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={isRecording ? "Enregistrement..." : (isDiscreteMode ? "Notes..." : (isEveningMode ? "Raconte-moi ta soirée..." : "Écris ou parle à AMY..."))}
            className={`flex-1 bg-transparent border-0 focus:ring-0 resize-none h-12 py-3 disabled:opacity-50 ${isDiscreteMode ? 'text-gray-800 placeholder-gray-400' : (isEveningMode ? 'text-white placeholder-indigo-300/50' : 'text-charcoal-900 placeholder-sage-300 font-medium')}`}
            disabled={isRecording}
            style={{ maxHeight: '120px' }}
          />
          
          {/* Audio Recorder Button */}
          {!isDiscreteMode && (
            <button
                onClick={isRecording ? stopRecording : startRecording}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isRecording 
                    ? 'bg-accent-orange hover:bg-red-500 text-white animate-pulse shadow-md' 
                    : (isEveningMode ? 'bg-indigo-800/50 hover:bg-indigo-700 text-indigo-200' : 'bg-sage-100 hover:bg-sage-200 text-sage-600')
                }`}
            >
                {isRecording ? <Square size={18} fill="currentColor" /> : <Mic size={22} />}
            </button>
          )}

          {/* Send Button */}
          {!isRecording && (
              <button
                onClick={() => handleSend(input)}
                disabled={isLoading || !input.trim()}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                    isDiscreteMode 
                    ? 'text-gray-500 hover:bg-gray-100' 
                    : (isEveningMode ? 'bg-indigo-500 hover:bg-indigo-600 text-white shadow-glow' : 'bg-sage-500 hover:bg-sage-600 text-white shadow-md transform hover:scale-105')
                }`}
              >
                <Send size={20} />
              </button>
          )}
        </div>
        {isRecording && (
            <p className="text-center text-xs text-accent-orange mt-3 font-bold animate-pulse uppercase tracking-widest">
                Je t'écoute...
            </p>
        )}
      </div>

      {/* Magic Journaling Modal */}
      {showJournalModal && (
           <div className="fixed inset-0 z-50 bg-charcoal-900/40 backdrop-blur-md flex items-center justify-center p-4">
              <div className="bg-white p-8 rounded-[2.5rem] max-w-lg w-full shadow-2xl relative max-h-[85vh] flex flex-col border border-sage-100">
                  <div className="flex justify-between items-center mb-6">
                       <h3 className="text-2xl font-bold text-charcoal-900 flex items-center gap-3">
                           <BookOpen size={24} className="text-sage-500"/> {isEveningMode ? "Bilan de la Journée" : "Entrée du Journal"}
                       </h3>
                       <button onClick={() => setShowJournalModal(false)} className="text-gray-300 hover:text-gray-500">
                           <X size={24} />
                       </button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto bg-sage-50 p-6 rounded-3xl border border-sage-100 mb-8 font-serif italic text-charcoal-800 leading-loose min-h-[200px] text-lg">
                      {isGeneratingJournal ? (
                          <div className="flex flex-col items-center justify-center h-full gap-4 text-sage-400">
                              <Sparkles className="animate-spin w-8 h-8" />
                              <span className="text-sm font-sans not-italic font-bold">Mindify rédige tes pensées...</span>
                          </div>
                      ) : (
                          journalEntry
                      )}
                  </div>
                  
                  {!isGeneratingJournal && (
                      <div className="flex gap-4">
                          <button onClick={() => setShowJournalModal(false)} className="flex-1 py-4 text-gray-500 font-bold hover:bg-sage-50 rounded-2xl transition-colors">
                              Modifier
                          </button>
                          <button onClick={handleSaveClick} className="flex-1 py-4 bg-sage-500 text-white font-bold rounded-2xl hover:bg-sage-600 transition-colors shadow-lg flex items-center justify-center gap-2">
                              <Check size={20}/> Enregistrer
                          </button>
                      </div>
                  )}
              </div>
          </div>
      )}
    </div>
  );
};

export default ChatInterface;