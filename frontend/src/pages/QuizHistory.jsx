import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Trophy, Calendar, CheckCircle2, XCircle, ChevronDown, ChevronUp, AlertCircle, HelpCircle, FileText, Loader2 } from 'lucide-react';

const QuizHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedQuiz, setExpandedQuiz] = useState(null);

  const fetchHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/quizzes/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
      }
    } catch (error) {
      console.error('Error fetching quiz history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const toggleExpand = (id) => {
    if (expandedQuiz === id) {
      setExpandedQuiz(null);
    } else {
      setExpandedQuiz(id);
    }
  };

  const getScoreColor = (pct) => {
    if (pct >= 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (pct >= 50) return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-3">
          <Trophy className="h-7 w-7 text-indigo-400" />
          Quiz Performance History
        </h2>
        <p className="text-slate-400 mt-1 text-sm">
          Review your results and explanation key for all previous practice exams.
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-24 glass-panel rounded-3xl">
          <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
          <span className="text-sm text-slate-400 mt-2">Loading performance history...</span>
        </div>
      ) : history.length === 0 ? (
        <div className="text-center p-16 glass-panel rounded-3xl border border-slate-800/80">
          <HelpCircle className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <h4 className="text-base font-semibold text-slate-300">No quizzes completed yet</h4>
          <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
            Open any document workspace from the dashboard to start generating customized AI practice exams.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((attempt) => {
            const isExpanded = expandedQuiz === attempt._id;
            const pct = Math.round((attempt.score / attempt.totalQuestions) * 100);

            return (
              <div
                key={attempt._id}
                className={`glass-panel rounded-2xl border transition-all overflow-hidden ${
                  isExpanded ? 'border-indigo-500/35 shadow-xl' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Header Summary Row */}
                <div
                  onClick={() => toggleExpand(attempt._id)}
                  className="p-5 flex items-center justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="flex-1 space-y-1">
                    {/* Subject Tag */}
                    <span className="inline-block px-2 py-0.5 rounded text-4xs font-extrabold uppercase tracking-wide bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {attempt.subject}
                    </span>

                    {/* Doc Title */}
                    <h4 className="font-semibold text-slate-200 line-clamp-1 text-sm sm:text-base">
                      {attempt.document?.originalname || 'Deleted Document'}
                    </h4>

                    {/* Meta Details */}
                    <div className="flex items-center gap-3 text-slate-500 text-xs mt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(attempt.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Score badge & Expand Arrow */}
                  <div className="flex items-center gap-4">
                    <div className={`px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 ${getScoreColor(pct)}`}>
                      <Trophy className="h-4 w-4" />
                      <span>{attempt.score}/{attempt.totalQuestions}</span>
                      <span className="text-3xs font-medium opacity-85">({pct}%)</span>
                    </div>

                    <button className="text-slate-500 hover:text-slate-300">
                      {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Quiz Details */}
                {isExpanded && (
                  <div className="px-5 pb-6 border-t border-slate-800/80 pt-5 bg-slate-950/40 space-y-5 animate-slideDown">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                      Question Review Key
                    </h5>

                    <div className="space-y-6">
                      {attempt.details.map((q, idx) => {
                        const isCorrect = q.userAnswer === q.correctAnswer;

                        return (
                          <div
                            key={idx}
                            className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/85 space-y-3"
                          >
                            {/* Question Title */}
                            <div className="flex items-start gap-2.5">
                              <span className="h-5 w-5 shrink-0 rounded bg-indigo-500/20 text-indigo-400 text-3xs font-extrabold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <p className="text-sm font-semibold text-slate-200 leading-relaxed">
                                {q.question}
                              </p>
                            </div>

                            {/* Options List */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-7">
                              {q.options.map((opt, oIdx) => {
                                const selected = opt === q.userAnswer;
                                const correct = opt === q.correctAnswer;
                                
                                let optStyle = 'border-slate-800 text-slate-400 bg-slate-950/20';
                                
                                if (correct) {
                                  optStyle = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 font-semibold';
                                } else if (selected && !correct) {
                                  optStyle = 'border-rose-500/30 bg-rose-500/10 text-rose-300';
                                }

                                return (
                                  <div
                                    key={oIdx}
                                    className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between ${optStyle}`}
                                  >
                                    <span className="truncate">{opt}</span>
                                    {correct && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 ml-2" />}
                                    {selected && !correct && <XCircle className="h-4 w-4 text-rose-400 shrink-0 ml-2" />}
                                  </div>
                                );
                              })}
                            </div>

                            {/* Correct / Incorrect Status Banner */}
                            <div className="pl-7 pt-1">
                              {isCorrect ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-semibold">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Correct
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-400 text-xs font-semibold">
                                  <XCircle className="h-3.5 w-3.5" />
                                  Incorrect (You selected: "{q.userAnswer}")
                                </span>
                              )}
                            </div>

                            {/* AI Explanation Accordion */}
                            {q.explanation && (
                              <div className="pl-7 mt-2 p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs leading-relaxed text-slate-400 space-y-1">
                                <span className="font-bold text-indigo-300 block">AI Explanation:</span>
                                <p>{q.explanation}</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default QuizHistory;
