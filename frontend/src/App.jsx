import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Workspace from './pages/Workspace';
import FlashcardsCollection from './pages/FlashcardsCollection';
import QuizHistory from './pages/QuizHistory';
import { Loader2 } from 'lucide-react';

// Private Route Guard Component
const PrivateRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
        <span className="text-sm text-slate-400 mt-2 font-medium">Authorizing session...</span>
      </div>
    );
  }

  return isAuthenticated ? (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Navbar />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
      <footer className="border-t border-slate-800/60 py-4 px-6 text-center text-sm text-slate-500">
        Made with <span className="text-rose-400 animate-pulse">❤️</span> by{' '}
        <span className="font-semibold text-indigo-400">Kanika</span>
      </footer>
    </div>
  ) : (
    <Navigate to="/login" replace />
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected MERN Application Routes */}
          <Route 
            path="/dashboard" 
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/workspace/:id" 
            element={
              <PrivateRoute>
                <Workspace />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/flashcards" 
            element={
              <PrivateRoute>
                <FlashcardsCollection />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/quizzes" 
            element={
              <PrivateRoute>
                <QuizHistory />
              </PrivateRoute>
            } 
          />

          {/* Fallback Redirection */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
