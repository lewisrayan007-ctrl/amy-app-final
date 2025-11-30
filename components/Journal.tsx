import React from 'react';
import { BookOpen, Calendar, ArrowRight } from 'lucide-react';
import { JournalEntry } from '../types';

interface JournalProps {
  entries: JournalEntry[];
  isDiscreteMode: boolean;
}

const Journal: React.FC<JournalProps> = ({ entries, isDiscreteMode }) => {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8 space-y-6 opacity-60">
        <div className={`w-24 h-24 rounded-full flex items-center justify-center ${isDiscreteMode ? 'bg-gray-100 text-gray-400' : 'bg-sage-100 text-sage-400'}`}>
          <BookOpen size={40} />
        </div>
        <h3 className="text-2xl font-bold text-charcoal-900">Ton journal est vide</h3>
        <p className="text-base text-gray-500 max-w-xs">Discute avec AMY, puis clique sur le livre pour générer ta première page de journal magique.</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto h-full overflow-y-auto">
      <h2 className={`text-3xl font-extrabold mb-8 ${isDiscreteMode ? 'text-gray-800' : 'text-charcoal-900'}`}>
        Mon Journal
      </h2>
      
      <div className="grid gap-6 pb-20">
        {entries.slice().reverse().map((entry) => (
          <div 
            key={entry.id} 
            className={`p-6 md:p-8 rounded-[2rem] transition-all duration-300 group ${
                isDiscreteMode 
                ? 'bg-white border border-gray-200' 
                : 'bg-white border border-sage-100 shadow-card hover:shadow-floating hover:border-sage-200'
            }`}
          >
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl ${isDiscreteMode ? 'bg-gray-100 text-gray-500' : 'bg-sage-50 text-sage-600'}`}>
                    <Calendar size={20} />
                </div>
                <div>
                    <p className={`text-sm font-bold ${isDiscreteMode ? 'text-gray-700' : 'text-charcoal-900'}`}>
                        {new Date(entry.date).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                    <p className="text-xs text-gray-400 font-medium">
                        {new Date(entry.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                </div>
              </div>
              
              {entry.mood && !isDiscreteMode && (
                  <div className="px-4 py-1.5 bg-sage-50 rounded-full text-xs font-bold uppercase tracking-wider text-sage-600">
                      {entry.mood}
                  </div>
              )}
            </div>
            
            <div className={`leading-relaxed text-lg ${isDiscreteMode ? 'text-gray-600 font-sans' : 'text-charcoal-800'}`}>
              {entry.content}
            </div>
            
            {!isDiscreteMode && (
                <div className="mt-6 flex justify-end">
                    <button className="w-10 h-10 rounded-full bg-sage-50 flex items-center justify-center text-sage-500 group-hover:bg-sage-500 group-hover:text-white transition-colors">
                        <ArrowRight size={18}/>
                    </button>
                </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Journal;