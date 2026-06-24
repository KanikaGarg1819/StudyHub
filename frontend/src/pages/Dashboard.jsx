import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FileUp, BookOpen, Layers, Trophy, FileText, Trash2, Calendar, 
  Sparkles, TrendingUp, AlertTriangle, Plus, Filter, Loader2, CheckCircle2,
  ArrowRight
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  
  // States
  const [stats, setStats] = useState({
    summary: { totalDocuments: 0, totalFlashcards: 0, totalQuizzesTaken: 0, averageQuizScore: 0 },
    subjectBreakdown: [],
    recentActivity: []
  });
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Upload States
  const [file, setFile] = useState(null);
  const [subject, setSubject] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState('');
  
  // Filter States
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [connectionError, setConnectionError] = useState(false);

  // Fetch Dashboard Stats & Documents
  const fetchData = async () => {
    try {
      setConnectionError(false);
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // Helper to check if response is valid JSON
      const parseJSONResponse = async (res) => {
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("offline");
        }
        return res.json();
      };

      // Check server is reachable
      const statusRes = await fetch('/api/status');
      if (!statusRes.ok) throw new Error("offline");
      await parseJSONResponse(statusRes);

      // Get stats
      const statsRes = await fetch('/api/stats', { headers });
      if (statsRes.ok) {
        const statsData = await parseJSONResponse(statsRes);
        setStats(statsData);
      } else {
        throw new Error("offline");
      }

      // Get documents
      const docsRes = await fetch(`/api/documents?subject=${selectedSubject}`, { headers });
      if (docsRes.ok) {
        const docsData = await parseJSONResponse(docsRes);
        setDocuments(docsData);
      } else {
        throw new Error("offline");
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      if (error.message === "offline" || error.message.includes("Unexpected token") || error.message.includes("is not valid JSON")) {
        setConnectionError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedSubject]);

  // Upload handler
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setUploadError('');
    setUploadSuccess(false);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('subject', subject.trim() || 'General');

    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        headers,
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Upload failed');
      }

      setUploadSuccess(true);
      setFile(null);
      setSubject('');
      
      // Reset input file element
      const fileInput = document.getElementById('pdf-file-input');
      if (fileInput) fileInput.value = '';

      fetchData(); // refresh dashboard data
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  // Delete handler
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document? This will remove all associated flashcards and quiz histories.')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setDocuments(documents.filter(doc => doc._id !== id));
        fetchData(); // refresh stats
      } else {
        const err = await response.json();
        alert(err.message || 'Delete failed');
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // Utilities
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Extract unique subjects from breakdown to feed the filter options
  const subjects = ['All', ...stats.subjectBreakdown.map(s => s.subject)];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Backend Offline Warning Card */}
      {connectionError && (
        <div className="p-6 rounded-3xl bg-rose-500/10 border border-rose-500/25 text-rose-200 space-y-4 shadow-xl animate-fadeIn">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-rose-400 shrink-0" />
            <h3 className="text-lg font-bold">Backend Server Offline or Unreachable</h3>
          </div>
          <p className="text-slate-400 text-sm leading-relaxed">
            The frontend client cannot communicate with the backend API on port <code className="text-rose-400 font-mono">5000</code>. 
            Please make sure your Node.js backend server is running.
          </p>
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 text-xs text-slate-350 space-y-2">
            <p className="font-semibold text-slate-300">To start the backend, open a new terminal window and run:</p>
            <pre className="font-mono text-indigo-300 p-2.5 rounded bg-slate-900 overflow-x-auto select-all">cd C:\Users\look\Desktop\ai-learning-assistant\backend
npm run dev</pre>
          </div>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-900 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-[60px] pointer-events-none"></div>
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Hi, <span className="bg-gradient-to-r from-indigo-300 to-violet-300 bg-clip-text text-transparent">{user?.username}</span>!
          </h2>
          <p className="text-slate-400 mt-1.5 text-sm sm:text-base">
            Ready to learn? Upload study guides or dive into your active documents below.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="glass-card p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden">
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Documents</span>
            <span className="text-2xl font-extrabold tracking-tight mt-0.5 block">{stats.summary.totalDocuments}</span>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden">
          <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Flashcards</span>
            <span className="text-2xl font-extrabold tracking-tight mt-0.5 block">{stats.summary.totalFlashcards}</span>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Quizzes Taken</span>
            <span className="text-2xl font-extrabold tracking-tight mt-0.5 block">{stats.summary.totalQuizzesTaken}</span>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Avg Quiz Score</span>
            <span className="text-2xl font-extrabold tracking-tight mt-0.5 block">{stats.summary.averageQuizScore}%</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Upload & List (Left), Activity Feed & subjects (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (2/3 width on desktop) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Upload Document Section */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800">
            <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
              <FileUp className="h-5 w-5 text-indigo-400" />
              Upload Study Document (PDF)
            </h3>

            {uploadSuccess && (
              <div className="mb-4 flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                <span>File uploaded and parsed successfully!</span>
              </div>
            )}

            {uploadError && (
              <div className="mb-4 flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
                <AlertTriangle className="h-4.5 w-4.5 text-rose-400 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Subject Tag */}
                <div>
                  <label className="block text-slate-400 text-xs font-semibold mb-1.5 uppercase tracking-wide">
                    Subject/Category
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Computer Science, Chemistry"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="block w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                
                {/* File Picker */}
                <div>
                  <label className="block text-slate-400 text-xs font-semibold mb-1.5 uppercase tracking-wide">
                    Select PDF File (Max 15MB)
                  </label>
                  <input
                    id="pdf-file-input"
                    type="file"
                    accept="application/pdf"
                    required
                    onChange={(e) => setFile(e.target.files[0])}
                    className="block w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 file:hover:bg-slate-700 file:cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={uploading || !file}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all shadow-md shadow-indigo-600/10 active:scale-98 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Parsing & Extacting text from PDF...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Upload & Process Document
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Documents Section */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="text-xl font-bold flex items-center gap-2.5">
                <BookOpen className="h-5.5 w-5.5 text-indigo-400" />
                Study Library
              </h3>

              {/* Subject Filter Bar */}
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-500" />
                <div className="flex flex-wrap gap-1 max-w-xs sm:max-w-md">
                  {subjects.slice(0, 5).map(sub => (
                    <button
                      key={sub}
                      onClick={() => setSelectedSubject(sub)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        selectedSubject === sub
                          ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                  {subjects.length > 5 && (
                    <select
                      value={selectedSubject}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                      className="bg-slate-900 border border-slate-800 text-slate-400 text-xs px-2.5 py-1 rounded-lg focus:outline-none"
                    >
                      <option disabled>More...</option>
                      {subjects.slice(5).map(sub => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center p-12 glass-panel rounded-3xl">
                <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
                <span className="text-sm text-slate-400 mt-2">Loading documents...</span>
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center p-12 glass-panel rounded-3xl border border-dashed border-slate-800">
                <FileText className="h-10 w-10 text-slate-600 mx-auto mb-3" />
                <h4 className="text-base font-semibold text-slate-300">No study guides found</h4>
                <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
                  Upload a PDF above to auto-generate summary notes, flashcards, and practice quizzes.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {documents.map((doc) => (
                  <div
                    key={doc._id}
                    className="glass-panel p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition-all group"
                  >
                    <div>
                      {/* Subject Tag */}
                      <span className="inline-block px-2.5 py-0.5 rounded-lg text-3xs font-extrabold uppercase tracking-wide bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-2">
                        {doc.subject}
                      </span>

                      {/* Doc Title */}
                      <h4 className="font-semibold text-slate-200 line-clamp-1 group-hover:text-indigo-300 transition-colors" title={doc.originalname}>
                        {doc.originalname}
                      </h4>

                      {/* File Details */}
                      <div className="flex items-center gap-3 text-slate-500 text-xs mt-3">
                        <span className="flex items-center gap-1">
                          <TrendingUp className="h-3.5 w-3.5" />
                          {formatBytes(doc.size)}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(doc.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-800/80">
                      <Link
                        to={`/workspace/${doc._id}`}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white text-xs font-bold transition-all border border-slate-700 hover:border-indigo-500"
                      >
                        Open Workspace
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        onClick={() => handleDelete(doc._id)}
                        className="p-2 rounded-xl bg-slate-900/50 hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 border border-slate-800/80 hover:border-rose-500/20 transition-colors cursor-pointer"
                        title="Delete Document"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1/3 width on desktop) - Subject Breakdown & Activity Feed */}
        <div className="space-y-8">
          
          {/* Subject Stats */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800">
            <h3 className="text-base font-bold flex items-center gap-2 mb-4">
              <TrendingUp className="h-4.5 w-4.5 text-indigo-400" />
              Subjects Analytics
            </h3>

            {stats.subjectBreakdown.length === 0 ? (
              <p className="text-slate-500 text-xs">No tags defined yet.</p>
            ) : (
              <div className="space-y-3.5">
                {stats.subjectBreakdown.map((item, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">{item.subject}</span>
                      <span className="text-slate-500">{item.documents} guides</span>
                    </div>
                    {/* Visual Bar graph */}
                    <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-500 rounded-full" 
                        style={{ width: `${Math.min(100, (item.documents / Math.max(1, stats.summary.totalDocuments)) * 100)}%` }}
                      ></div>
                    </div>
                    <div className="flex gap-2 text-3xs text-slate-500">
                      <span>{item.flashcards} cards</span>
                      <span>•</span>
                      <span>{item.quizzes} quiz attempts</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity Log */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800">
            <h3 className="text-base font-bold flex items-center gap-2 mb-4">
              <Sparkles className="h-4.5 w-4.5 text-indigo-400" />
              Activity Feed
            </h3>

            {stats.recentActivity.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                No activity logged yet.
              </div>
            ) : (
              <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
                {stats.recentActivity.map((act) => {
                  let badgeColor = 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
                  
                  if (act.type === 'quiz_completed') {
                    badgeColor = 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
                  } else if (act.type === 'flashcard_generate') {
                    badgeColor = 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
                  } else if (act.type === 'favorite_add') {
                    badgeColor = 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
                  }

                  return (
                    <div key={act._id} className="flex gap-3 text-xs items-start">
                      <div className={`mt-0.5 px-2 py-0.5 rounded text-4xs font-bold uppercase tracking-wider ${badgeColor}`}>
                        {act.type.split('_')[0]}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-slate-300 leading-tight">{act.description}</p>
                        <span className="text-4xs text-slate-500">
                          {new Date(act.createdAt).toLocaleTimeString(undefined, {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
