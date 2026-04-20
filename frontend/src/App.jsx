import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Jobs from './pages/Jobs';
import JobDetail from './pages/JobDetail';
import Chat from './pages/Chat';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import AdminControlCenter from './pages/AdminControlCenter';
import CandidateOnboarding from './pages/CandidateOnboarding';
import PostJob from './pages/PostJob';
import useAuthStore from './store/useAuthStore';
import { initiateSocketConnection, disconnectSocket } from './socket/socket';
import useChatStore from './store/useChatStore';

const ProtectedRoute = ({ children }) => {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { user } = useAuthStore();
  if (!user || user.role !== 'admin') return <Navigate to="/" />;
  return children;
};

const RecruiterRoute = ({ children }) => {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" />;
  if (user.role !== 'recruiter') return <Navigate to={user.role === 'candidate' ? '/jobs' : '/'} replace />;
  return children;
};

const postAuthHome = (user) => {
  if (!user) return '/';
  if (user.role === 'admin') return '/admin-dashboard';
  if (user.role === 'candidate') return '/jobs';
  return '/dashboard';
};

function App() {
  const { user } = useAuthStore();
  const { setOnlineUsers, addMessage } = useChatStore();

  useEffect(() => {
    if (!user) return undefined;

    const socket = initiateSocketConnection(user);

    const onOnline = (users) => setOnlineUsers(users);
    const onMessage = (newMessage) => addMessage(newMessage);

    socket.on("online_users", onOnline);
    socket.on("message_received", onMessage);

    return () => {
      socket.off("online_users", onOnline);
      socket.off("message_received", onMessage);
      disconnectSocket();
    };
  }, [user, setOnlineUsers, addMessage]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white">
        <Navbar />
        <main className="pt-16 min-h-[calc(100vh-64px)]">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={!user ? <Login /> : <Navigate to={postAuthHome(user)} replace />} />
            <Route path="/register" element={!user ? <Register /> : <Navigate to={postAuthHome(user)} replace />} />
            
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />

            <Route path="/post-job" element={
              <RecruiterRoute>
                <PostJob />
              </RecruiterRoute>
            } />
            
            <Route path="/jobs/:id" element={<JobDetail />} />
            <Route path="/jobs" element={<Jobs />} />
            
            <Route path="/chat" element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            } />

            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />

            <Route path="/onboarding" element={
              <ProtectedRoute>
                <CandidateOnboarding />
              </ProtectedRoute>
            } />

            <Route path="/admin" element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            } />

            <Route path="/admin-dashboard" element={
              <AdminRoute>
                <AdminControlCenter />
              </AdminRoute>
            } />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
