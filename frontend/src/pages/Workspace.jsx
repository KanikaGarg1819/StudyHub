import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  FileText, MessageSquare, ListCollapse, Brain, Layers, Trophy, 
  ArrowLeft, Send, Sparkles, AlertCircle, HelpCircle, Star, 
  ChevronLeft, ChevronRight, CheckCircle2, XCircle, RotateCcw, Loader2 
} from 'lucide-react';

const Workspace = () => {
  const { id: documentId } = useParams();
  
  // Base states
  const [doc, setDoc] = useState(null);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [activeTab, setActiveTab] = useState('chat');

  // 1. AI Chat states
  const [chatMessages, setChatMessages] = useState([
    { sender: 'ai', text: "Hello! I have loaded this document. You can ask me any questions about its content, formulas, or concepts, and I'll explain them using context." }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef(null);

  // 2. Summary states
  const [summary, setSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  // 3. Concept Explainer states
  const [explainInput, setExplainInput] = useState('');
  const [explainResult, setExplainResult] = useState('');
  const [explainLoading, setExplainLoading] = useState(false);

  // 4. Flashcard states
  const [flashcards, setFlashcards] = useState([]);
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);
  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // 5. Quiz states
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizCount, setQuizCount] = useState(5);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizCurrentQIdx, setQuizCurrentQIdx] = useState(0);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(null);
  const [savedQuizResult, setSavedQuizResult] = useState(null);

  // Fetch document metadata on mount
  useEffect(() => {
    const fetchDoc = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/documents/${documentId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setDoc(data);
          if (data.summary) {
            setSummary(data.summary);
          }
        }
      } catch (err) {
        console.error('Error fetching doc:', err);
      } finally {
        setLoadingDoc(false);
      }
    };
    fetchDoc();
  }, [documentId]);

  // Scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  // Request headers helper
  const getHeaders = () => {
    const token = localStorage.getItem('token');
    return { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}` 
    };
  };

  // --- ACTIONS ---

  // 1. AI Chat Send
  const handleChatSend = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg = { sender: 'user', text: chatInput.trim() };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setChatLoading(true);

    try {
      const chatHistFormatted = chatMessages.map(m => ({
        sender: m.sender === 'user' ? 'user' : 'model',
        text: m.text
      }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          documentId,
          question: userMsg.text,
          chatHistory: chatHistFormatted
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'QA request failed');

      setChatMessages(prev => [...prev, { sender: 'ai', text: data.answer }]);
    } catch (err) {
      setChatMessages(prev => [...prev, { sender: 'ai', text: `⚠️ Error: ${err.message}` }]);
    } finally {
      setChatLoading(false);
    }
  };

  // 2. Generate Summary
  const handleGenerateSummary = async () => {
    if (summaryLoading) return;
    setSummaryLoading(true);

    try {
      const res = await fetch('/api/ai/summary', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ documentId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Summary request failed');
      setSummary(data.summary);
      if (doc) {
        setDoc({ ...doc, summary: data.summary });
      }
    } catch (err) {
      setSummary(`⚠️ Error generating summary: ${err.message}`);
    } finally {
      setSummaryLoading(false);
    }
  };

  // 3. Concept Explainer Topic request
  const handleExplainConcept = async (e) => {
    e.preventDefault();
    if (!explainInput.trim() || explainLoading) return;

    setExplainLoading(true);
    setExplainResult('');

    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          documentId,
          topic: explainInput.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Explanation failed');
      setExplainResult(data.explanation);
    } catch (err) {
      setExplainResult(`⚠️ Error explaining concept: ${err.message}`);
    } finally {
      setExplainLoading(false);
    }
  };

  // 4. Flashcards load / generate
  const handleLoadFlashcards = async () => {
    setFlashcardsLoading(true);
    try {
      // Get existing cards first
      const getRes = await fetch(`/api/flashcards?documentId=${documentId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (getRes.ok) {
        const data = await getRes.json();
        if (data.length > 0) {
          setFlashcards(data);
          setFlashcardsLoading(false);
          return;
        }
      }

      // Generate new if none exist
      const genRes = await fetch('/api/flashcards/generate', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ documentId })
      });
      const genData = await genRes.json();
      if (!genRes.ok) throw new Error(genData.message || 'Flashcards generation failed');
      setFlashcards(genData.flashcards);
    } catch (err) {
      console.error('Flashcard load error:', err);
    } finally {
      setFlashcardsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'flashcards' && flashcards.length === 0) {
      handleLoadFlashcards();
    }
  }, [activeTab]);

  const toggleFavoriteCard = async (cardId) => {
    try {
      const res = await fetch(`/api/flashcards/${cardId}/favorite`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const updated = await res.json();
        setFlashcards(flashcards.map(c => c._id === cardId ? updated : c));
      }
    } catch (err) {
      console.error('Fav toggle error:', err);
    }
  };

  // 5. Quiz Actions
  const handleGenerateQuiz = async () => {
    setQuizLoading(true);
    setQuizSubmitted(false);
    setQuizScore(null);
    setQuizAnswers({});
    setQuizCurrentQIdx(0);
    setSavedQuizResult(null);

    try {
      const res = await fetch('/api/quizzes/generate', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ documentId, count: quizCount })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Quiz generation failed');
      setQuizQuestions(data.questions);
    } catch (err) {
      alert(`Error generating quiz: ${err.message}`);
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSelectQuizAnswer = (qIdx, option) => {
    if (quizSubmitted) return;
    setQuizAnswers(prev => ({
      ...prev,
      [qIdx]: option
    }));
  };

  const handleSubmitQuiz = async () => {
    // Validate all answered
    if (Object.keys(quizAnswers).length < quizQuestions.length) {
      if (!window.confirm('You have unanswered questions. Do you want to submit anyway?')) return;
    }

    let calculatedScore = 0;
    const quizDetails = quizQuestions.map((q, idx) => {
      const ans = quizAnswers[idx] || 'Unanswered';
      const isCorrect = ans === q.correctAnswer;
      if (isCorrect) calculatedScore++;

      return {
        question: q.question,
        options: q.options,
        userAnswer: ans,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || ''
      };
    });

    setQuizSubmitted(true);
    setQuizScore(calculatedScore);

    // Save to server database
    try {
      const res = await fetch('/api/quizzes/save', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          documentId,
          score: calculatedScore,
          totalQuestions: quizQuestions.length,
          details: quizDetails
        })
      });
      if (res.ok) {
        const scoreData = await res.json();
        setSavedQuizResult(scoreData);
      }
    } catch (err) {
      console.error('Error saving quiz score:', err);
    }
  };

  // Render markdown parser basic implementation helper
  const renderMarkdown = (text) => {
    if (!text) return null;
    
    // Split lines
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      // Headings
      if (line.startsWith('### ')) {
        return <h4 key={idx} className="text-base font-bold text-indigo-300 mt-4 mb-2">{line.replace('### ', '')}</h4>;
      }
      if (line.startsWith('## ')) {
        return <h3 key={idx} className="text-lg font-extrabold text-indigo-400 mt-5 mb-2">{line.replace('## ', '')}</h3>;
      }
      if (line.startsWith('# ')) {
        return <h2 key={idx} className="text-xl font-extrabold text-white mt-6 mb-3">{line.replace('# ', '')}</h2>;
      }
      // Bullet list items
      if (line.startsWith('- ') || line.startsWith('* ')) {
        const content = line.substring(2);
        return <li key={idx} className="ml-4 list-disc text-sm text-slate-300 my-1 leading-relaxed">{parseBoldText(content)}</li>;
      }
      // Standard Paragraph
      if (line.trim() === '') return <div key={idx} className="h-2.5"></div>;
      
      return <p key={idx} className="text-sm text-slate-300 leading-relaxed my-2">{parseBoldText(line)}</p>;
    });
  };

  const parseBoldText = (str) => {
    const parts = str.split('**');
    return parts.map((part, index) => {
      // Every odd token is bolded
      if (index % 2 === 1) {
        return <strong key={index} className="text-indigo-200 font-semibold">{part}</strong>;
      }
      return part;
    });
  };

  // Loading Document state
  if (loadingDoc) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
        <span className="text-sm text-slate-400 mt-2 font-medium">Booting workspace environment...</span>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="max-w-md mx-auto mt-16 text-center space-y-4">
        <AlertCircle className="h-12 w-12 text-rose-500 mx-auto" />
        <h3 className="text-xl font-bold">Document not found</h3>
        <p className="text-slate-400">The study material does not exist or has been deleted.</p>
        <Link to="/dashboard" className="inline-block px-4 py-2 bg-slate-800 text-white rounded-xl text-sm font-semibold border border-slate-700">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-65px)] flex flex-col lg:flex-row overflow-hidden">
      
      {/* LEFT SIDEBAR / PDF VIEW (1/2 width on desktop) */}
      <div className="w-full lg:w-1/2 h-1/2 lg:h-full border-b lg:border-b-0 lg:border-r border-slate-800 p-4 flex flex-col bg-slate-950/40">
        
        {/* Workspace Doc Header */}
        <div className="flex items-center justify-between gap-4 mb-3">
          <Link
            to="/dashboard"
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white font-semibold transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Library
          </Link>

          <span className="px-2 py-0.5 rounded text-4xs font-bold uppercase bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 max-w-[120px] truncate">
            {doc.subject}
          </span>
        </div>

        <h3 className="font-bold text-slate-200 text-sm sm:text-base line-clamp-1 mb-3" title={doc.originalname}>
          {doc.originalname}
        </h3>

        {/* PDF Iframe Viewer */}
        <div className="flex-1 rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 relative shadow-inner">
          <iframe
            src={`${doc.filepath}#toolbar=1`}
            className="w-full h-full border-0"
            title="Embedded PDF Study Viewer"
          />
        </div>
      </div>

      {/* RIGHT SIDEBAR / INTERACTIVE STUDY PANELS */}
      <div className="w-full lg:w-1/2 h-1/2 lg:h-full flex flex-col bg-slate-950">
        
        {/* Workspace Tab Header */}
        <div className="flex overflow-x-auto border-b border-slate-800/80 px-2 pt-2 bg-slate-900/40 scrollbar-none">
          {[
            { id: 'chat', label: 'AI Chat', icon: MessageSquare },
            { id: 'summary', label: 'Summary', icon: ListCollapse },
            { id: 'explain', label: 'Explainer', icon: Brain },
            { id: 'flashcards', label: 'Flashcards', icon: Layers },
            { id: 'quiz', label: 'Practice Quiz', icon: Trophy }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-3 border-b-2 font-semibold text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5'
                    : 'border-transparent text-slate-450 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 min-h-0 bg-slate-950/20">
          
          {/* TAB 1: AI CHAT */}
          {activeTab === 'chat' && (
            <div className="h-full flex flex-col justify-between">
              {/* Chat list */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-4 scrollbar-thin">
                {chatMessages.map((msg, index) => (
                  <div
                    key={index}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-indigo-600 text-white rounded-br-none'
                          : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none'
                      }`}
                    >
                      {/* Simple paragraph splitting to render AI paragraphs beautifully */}
                      {msg.sender === 'ai' ? renderMarkdown(msg.text) : msg.text}
                    </div>
                  </div>
                ))}
                
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-slate-900 border border-slate-800 text-slate-400 rounded-2xl rounded-bl-none px-4 py-3 text-sm flex items-center gap-2">
                      <Loader2 className="h-4 w-4 text-indigo-500 animate-spin" />
                      <span>Gemini is reading...</span>
                    </div>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Chat Form */}
              <form onSubmit={handleChatSend} className="flex gap-2 pt-3 border-t border-slate-850">
                <input
                  type="text"
                  required
                  placeholder="Ask a question about formulas, definitions, or code..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="block flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/10 transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: SUMMARY */}
          {activeTab === 'summary' && (
            <div className="space-y-4">
              {!summary ? (
                <div className="text-center py-12 space-y-4">
                  <div className="bg-indigo-500/10 p-4 rounded-full w-fit mx-auto text-indigo-400">
                    <ListCollapse className="h-8 w-8" />
                  </div>
                  <h4 className="font-bold text-slate-200">No summary generated</h4>
                  <p className="text-slate-550 text-xs max-w-xs mx-auto">
                    Generate a high-yield structured summary of the PDF in one click using Gemini AI.
                  </p>
                  <button
                    onClick={handleGenerateSummary}
                    disabled={summaryLoading}
                    className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all mx-auto cursor-pointer"
                  >
                    {summaryLoading ? (
                      <>
                        <Loader2 className="h-4.5 w-4.5 animate-spin" />
                        Generating Summary...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Generate AI Summary
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <h4 className="font-bold text-slate-200 text-sm flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-indigo-400" />
                      AI Document Summary
                    </h4>
                    
                    <button
                      onClick={handleGenerateSummary}
                      disabled={summaryLoading}
                      className="text-4xs font-bold uppercase text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
                    >
                      {summaryLoading ? 'Regenerating...' : 'Regenerate'}
                    </button>
                  </div>
                  
                  <div className="space-y-3 prose prose-invert overflow-y-auto max-h-[60vh] pr-1">
                    {renderMarkdown(summary)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CONCEPT EXPLAINER */}
          {activeTab === 'explain' && (
            <div className="space-y-6">
              <form onSubmit={handleExplainConcept} className="space-y-3">
                <label className="block text-slate-400 text-xs font-semibold uppercase tracking-wide">
                  Topic/Concept Explainer
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Enter a concept e.g. JWT Token, Photosynthesis"
                    value={explainInput}
                    onChange={(e) => setExplainInput(e.target.value)}
                    className="block flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={explainLoading || !explainInput.trim()}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs transition-colors shrink-0 cursor-pointer"
                  >
                    {explainLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Explain'
                    )}
                  </button>
                </div>
              </form>

              {explainLoading && (
                <div className="flex flex-col items-center justify-center p-12 glass-panel rounded-2xl">
                  <Loader2 className="h-6 w-6 text-indigo-500 animate-spin" />
                  <span className="text-xs text-slate-400 mt-2">Gemini is structuring the breakdown...</span>
                </div>
              )}

              {explainResult && !explainLoading && (
                <div className="glass-panel p-6 rounded-2xl border border-slate-850 space-y-4 max-h-[55vh] overflow-y-auto pr-1">
                  <h4 className="font-bold text-slate-200 border-b border-slate-800 pb-3 flex items-center gap-2">
                    <Brain className="h-4.5 w-4.5 text-indigo-400 animate-pulse" />
                    Explaining: {explainInput}
                  </h4>
                  <div className="space-y-4">
                    {renderMarkdown(explainResult)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: FLASHCARDS */}
          {activeTab === 'flashcards' && (
            <div className="h-full flex flex-col justify-between">
              {flashcardsLoading ? (
                <div className="flex flex-col items-center justify-center p-16">
                  <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
                  <span className="text-xs text-slate-400 mt-2">Generating study cards...</span>
                </div>
              ) : flashcards.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="bg-indigo-500/10 p-4 rounded-full w-fit mx-auto text-indigo-400">
                    <Layers className="h-8 w-8" />
                  </div>
                  <h4 className="font-bold text-slate-200">No Flashcards Available</h4>
                  <p className="text-slate-550 text-xs max-w-xs mx-auto">
                    Extract terms and definitions from the PDF as clean memory cards.
                  </p>
                  <button
                    onClick={handleLoadFlashcards}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Generate Flashcards
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Current Deck Card Display */}
                  <div
                    onClick={() => setCardFlipped(!cardFlipped)}
                    className="h-72 cursor-pointer perspective-1000 select-none relative"
                  >
                    <div
                      className={`w-full h-full relative transform-style-3d duration-500 rounded-3xl transition-transform ${
                        cardFlipped ? 'rotate-y-180' : ''
                      }`}
                    >
                      {/* FRONT CARD */}
                      <div className="absolute inset-0 w-full h-full glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col justify-between backface-hidden shadow-lg">
                        <div className="flex justify-between items-center text-4xs text-slate-500 font-bold uppercase tracking-wider">
                          <span>Card {currentCardIdx + 1} of {flashcards.length}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavoriteCard(flashcards[currentCardIdx]._id);
                            }}
                            className="p-1.5 rounded-lg hover:bg-slate-850 text-slate-500 hover:text-amber-400 transition-colors"
                          >
                            <Star className={`h-4 w-4 ${flashcards[currentCardIdx].isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                          </button>
                        </div>
                        <div className="text-center py-4">
                          <p className="font-bold text-slate-200 text-base sm:text-lg leading-relaxed line-clamp-5 px-3">
                            {flashcards[currentCardIdx].question}
                          </p>
                        </div>
                        <span className="text-3xs text-center text-slate-550 font-semibold border-t border-slate-850 pt-2.5">
                          Tap to reveal answer
                        </span>
                      </div>

                      {/* BACK CARD */}
                      <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-indigo-950/80 to-slate-900 border border-indigo-500/15 p-6 rounded-3xl flex flex-col justify-between backface-hidden rotate-y-180 shadow-2xl">
                        <div className="text-4xs text-indigo-400 font-bold uppercase tracking-wider">
                          <span>Answer Key</span>
                        </div>
                        <div className="text-center py-4 overflow-y-auto max-h-[140px] scrollbar-thin">
                          <p className="font-medium text-slate-350 text-sm sm:text-base leading-relaxed px-3">
                            {flashcards[currentCardIdx].answer}
                          </p>
                        </div>
                        <span className="text-3xs text-center text-indigo-400/60 font-semibold border-t border-indigo-500/10 pt-2.5">
                          Tap to flip back
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Navigation controls */}
                  <div className="flex items-center justify-between gap-4 max-w-xs mx-auto">
                    <button
                      onClick={() => {
                        setCardFlipped(false);
                        setCurrentCardIdx(prev => (prev === 0 ? flashcards.length - 1 : prev - 1));
                      }}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <span className="text-xs font-semibold text-slate-400">
                      {currentCardIdx + 1} / {flashcards.length}
                    </span>
                    <button
                      onClick={() => {
                        setCardFlipped(false);
                        setCurrentCardIdx(prev => (prev === flashcards.length - 1 ? 0 : prev + 1));
                      }}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: PRACTICE QUIZ */}
          {activeTab === 'quiz' && (
            <div className="space-y-6">
              
              {/* QUIZ SETUP STATE */}
              {quizQuestions.length === 0 && !quizLoading && (
                <div className="text-center py-12 space-y-4">
                  <div className="bg-indigo-500/10 p-4 rounded-full w-fit mx-auto text-indigo-400">
                    <Trophy className="h-8 w-8" />
                  </div>
                  <h4 className="font-bold text-slate-200">AI Practice Quiz Generator</h4>
                  <p className="text-slate-550 text-xs max-w-xs mx-auto">
                    Test your understanding with a custom multiple-choice quiz generated from this PDF.
                  </p>

                  <div className="max-w-xs mx-auto space-y-1.5 pt-3">
                    <div className="flex justify-between text-xs font-semibold text-slate-400">
                      <span>Questions count:</span>
                      <span className="text-indigo-400 font-bold">{quizCount} questions</span>
                    </div>
                    <input
                      type="range"
                      min="3"
                      max="10"
                      value={quizCount}
                      onChange={(e) => setQuizCount(parseInt(e.target.value))}
                      className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>

                  <button
                    onClick={handleGenerateQuiz}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                  >
                    Generate Quiz
                  </button>
                </div>
              )}

              {/* QUIZ LOADING STATE */}
              {quizLoading && (
                <div className="flex flex-col items-center justify-center p-16">
                  <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
                  <span className="text-xs text-slate-400 mt-2">Gemini is writing quiz questions...</span>
                </div>
              )}

              {/* QUIZ PLAY STATE (Not Submitted) */}
              {quizQuestions.length > 0 && !quizSubmitted && (
                <div className="space-y-6">
                  {/* Progress Header */}
                  <div className="flex justify-between items-center border-b border-slate-850 pb-3">
                    <span className="text-xs text-slate-400 font-semibold">
                      Question {quizCurrentQIdx + 1} of {quizQuestions.length}
                    </span>
                    {/* Progress Bar */}
                    <div className="h-1.5 w-32 bg-slate-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-500 rounded-full" 
                        style={{ width: `${((quizCurrentQIdx + 1) / quizQuestions.length) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Question Display */}
                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-200 text-sm sm:text-base leading-relaxed">
                      {quizQuestions[quizCurrentQIdx].question}
                    </h4>

                    {/* Options list */}
                    <div className="space-y-2 pt-2">
                      {quizQuestions[quizCurrentQIdx].options.map((opt, oIdx) => {
                        const isSelected = quizAnswers[quizCurrentQIdx] === opt;
                        return (
                          <button
                            key={oIdx}
                            onClick={() => handleSelectQuizAnswer(quizCurrentQIdx, opt)}
                            className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600/15 border-indigo-500 text-indigo-300 font-semibold'
                                : 'bg-slate-900 border-slate-800 text-slate-450 hover:border-slate-700 hover:text-slate-200'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quiz Navigation controls */}
                  <div className="flex items-center justify-between gap-4 border-t border-slate-850 pt-4">
                    <button
                      onClick={() => setQuizCurrentQIdx(prev => Math.max(0, prev - 1))}
                      disabled={quizCurrentQIdx === 0}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-450 hover:text-slate-200 transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                    >
                      Previous
                    </button>

                    {quizCurrentQIdx < quizQuestions.length - 1 ? (
                      <button
                        onClick={() => setQuizCurrentQIdx(prev => prev + 1)}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
                      >
                        Next Question
                      </button>
                    ) : (
                      <button
                        onClick={handleSubmitQuiz}
                        className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md shadow-indigo-600/10 transition-all cursor-pointer animate-pulse"
                      >
                        Submit Quiz
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* QUIZ SUBMITTED RESULTS STATE */}
              {quizQuestions.length > 0 && quizSubmitted && (
                <div className="space-y-6 animate-fadeIn">
                  {/* Visual score display */}
                  <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-2 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
                    <Trophy className="h-10 w-10 text-amber-400 mx-auto animate-bounce" />
                    <h4 className="text-xl font-extrabold text-white">Quiz Completed!</h4>
                    <p className="text-slate-400 text-xs">You scored:</p>
                    <div className="text-3xl font-black text-indigo-400">
                      {quizScore} <span className="text-slate-500 text-base font-normal">/ {quizQuestions.length}</span>
                    </div>
                    <span className="inline-block px-3 py-1 rounded-full text-2xs font-extrabold tracking-wide uppercase bg-indigo-500/10 text-indigo-300">
                      {Math.round((quizScore / quizQuestions.length) * 100)}% Correct
                    </span>
                  </div>

                  {/* Review of all questions with user selection & correct answers */}
                  <div className="space-y-4">
                    <h5 className="text-xs font-extrabold uppercase tracking-wide text-slate-400">
                      Answers Review Key
                    </h5>

                    <div className="space-y-4 overflow-y-auto max-h-[45vh] pr-1">
                      {quizQuestions.map((q, idx) => {
                        const ans = quizAnswers[idx] || 'Unanswered';
                        const isCorrect = ans === q.correctAnswer;

                        return (
                          <div
                            key={idx}
                            className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-2.5"
                          >
                            <div className="flex items-start gap-2">
                              {isCorrect ? (
                                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                              ) : (
                                <XCircle className="h-4.5 w-4.5 text-rose-500 shrink-0 mt-0.5" />
                              )}
                              <p className="text-xs sm:text-sm font-bold text-slate-200 leading-relaxed">
                                {idx + 1}. {q.question}
                              </p>
                            </div>

                            <div className="pl-6.5 space-y-1.5">
                              <p className="text-xs text-slate-400">
                                Your answer: <span className={isCorrect ? 'text-emerald-400 font-semibold' : 'text-rose-400'}>"{ans}"</span>
                              </p>
                              {!isCorrect && (
                                <p className="text-xs text-slate-450">
                                  Correct answer: <span className="text-emerald-400 font-semibold">"{q.correctAnswer}"</span>
                                </p>
                              )}
                              
                              {/* AI Explanation snippet */}
                              {q.explanation && (
                                <div className="p-2.5 mt-2 rounded bg-slate-950/60 border border-slate-850 text-3xs text-slate-500 leading-relaxed">
                                  <span className="font-bold text-indigo-400 block mb-0.5">AI Explanation:</span>
                                  {q.explanation}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Reset/Retry Button */}
                  <button
                    onClick={() => {
                      setQuizQuestions([]);
                      setQuizAnswers({});
                      setQuizCurrentQIdx(0);
                      setQuizSubmitted(false);
                      setQuizScore(null);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Take Another Practice Quiz
                  </button>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
      
    </div>
  );
};

export default Workspace;
