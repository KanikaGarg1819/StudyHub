import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layers, Star, Trash2, Search, Filter, RefreshCw, Volume2, HelpCircle } from 'lucide-react';

const FlashcardsCollection = () => {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterFavorite, setFilterFavorite] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  
  // Track flip state per card ID
  const [flippedCards, setFlippedCards] = useState({});

  const fetchCards = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const url = `/api/flashcards?favorite=${filterFavorite}&subject=${selectedSubject}`;
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCards(data);
      }
    } catch (error) {
      console.error('Error fetching flashcards:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCards();
  }, [filterFavorite, selectedSubject]);

  const toggleFavorite = async (id, e) => {
    e.stopPropagation(); // Prevent flipping when clicking favorite star
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/flashcards/${id}/favorite`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const updatedCard = await response.json();
        setCards(cards.map(c => c._id === id ? updatedCard : c));
        // If filtering by favorites and card was unfavorited, remove from view
        if (filterFavorite && !updatedCard.isFavorite) {
          setCards(cards.filter(c => c._id !== id));
        }
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation(); // Prevent flipping
    if (!window.confirm('Delete this flashcard?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/flashcards/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setCards(cards.filter(c => c._id !== id));
      }
    } catch (error) {
      console.error('Error deleting flashcard:', error);
    }
  };

  const toggleFlip = (id) => {
    setFlippedCards(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Text to speech helper for accessibility/ premium touch!
  const speakText = (text, e) => {
    e.stopPropagation(); // Prevent flip
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Extract unique subjects for filter dropdown
  const uniqueSubjects = ['All', ...new Set(cards.map(c => c.subject))];

  // Filter cards based on local search query
  const filteredCards = cards.filter(c => 
    c.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-3">
            <Layers className="h-7 w-7 text-indigo-400" />
            Study Flashcards
          </h2>
          <p className="text-slate-400 mt-1 text-sm">
            Review your generated study sets. Click a card to flip and test your recall.
          </p>
        </div>

        {/* Favorite Filter Toggle */}
        <button
          onClick={() => setFilterFavorite(!filterFavorite)}
          className={`flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
            filterFavorite
              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <Star className={`h-4 w-4 ${filterFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
          {filterFavorite ? 'Showing Favorites Only' : 'Filter by Favorites'}
        </button>
      </div>

      {/* Search & Subject Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Search */}
        <div className="relative sm:col-span-2">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            placeholder="Search questions or answers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Subject dropdown */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <Filter className="h-4 w-4" />
          </div>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="block w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 appearance-none cursor-pointer"
          >
            <option value="All">All Subjects</option>
            {uniqueSubjects.filter(s => s !== 'All').map(sub => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid of Flashcards */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-24 glass-panel rounded-3xl">
          <RefreshCw className="h-8 w-8 text-indigo-500 animate-spin" />
          <span className="text-sm text-slate-400 mt-2">Loading flashcard decks...</span>
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="text-center p-16 glass-panel rounded-3xl border border-slate-800/80 max-w-lg mx-auto">
          <HelpCircle className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <h4 className="text-base font-semibold text-slate-300">No flashcards found</h4>
          <p className="text-slate-500 text-sm mt-1">
            {filterFavorite
              ? "You haven't marked any flashcards as favorite yet."
              : 'Open a study workspace from the dashboard to auto-generate study flashcard sets.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCards.map((card) => {
            const isFlipped = !!flippedCards[card._id];
            return (
              <div
                key={card._id}
                onClick={() => toggleFlip(card._id)}
                className="h-64 cursor-pointer perspective-1000 group"
              >
                {/* Inner Flip Box */}
                <div
                  className={`w-full h-full relative transform-style-3d duration-500 rounded-3xl transition-transform ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  
                  {/* FRONT SIDE */}
                  <div className="absolute inset-0 w-full h-full glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col justify-between backface-hidden shadow-lg select-none">
                    <div className="flex justify-between items-start gap-4">
                      {/* Document details */}
                      <span className="px-2 py-0.5 rounded text-4xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 max-w-[120px] truncate">
                        {card.document?.originalname || card.subject}
                      </span>

                      {/* Utility Tools */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => speakText(card.question, e)}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors"
                          title="Listen Question"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={(e) => toggleFavorite(card._id, e)}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-amber-400 transition-colors"
                        >
                          <Star className={`h-4 w-4 ${card.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Question Content */}
                    <div className="my-auto py-2">
                      <p className="text-center font-bold text-slate-200 text-base sm:text-lg line-clamp-4 leading-relaxed px-2">
                        {card.question}
                      </p>
                    </div>

                    <div className="flex justify-between items-center text-3xs text-slate-500 font-semibold border-t border-slate-800/60 pt-3">
                      <span>Click to flip</span>
                      <span className="uppercase tracking-wider text-indigo-400">Question</span>
                    </div>
                  </div>

                  {/* BACK SIDE */}
                  <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-indigo-950/90 to-slate-900 border border-indigo-500/15 p-6 rounded-3xl flex flex-col justify-between backface-hidden rotate-y-180 shadow-2xl select-none">
                    <div className="flex justify-between items-start">
                      <span className="px-2 py-0.5 rounded text-4xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/10">
                        Answer
                      </span>
                      
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => speakText(card.answer, e)}
                          className="p-1.5 rounded-lg hover:bg-indigo-900/40 text-slate-400 hover:text-slate-200 transition-colors"
                          title="Listen Answer"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(card._id, e)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 transition-colors"
                          title="Delete Card"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Answer Content */}
                    <div className="my-auto py-2 overflow-y-auto max-h-[120px] scrollbar-thin">
                      <p className="text-center font-medium text-slate-300 text-sm sm:text-base leading-relaxed px-2">
                        {card.answer}
                      </p>
                    </div>

                    <div className="flex justify-between items-center text-3xs text-indigo-400/60 font-semibold border-t border-indigo-500/10 pt-3">
                      <span>Click to flip back</span>
                      <span className="uppercase tracking-wider text-indigo-300">Answer</span>
                    </div>
                  </div>
                  
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FlashcardsCollection;
