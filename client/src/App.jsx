import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import EmployeeDashboard from './pages/EmployeeDashboard.jsx';
import TrainingPlayer from './pages/TrainingPlayer.jsx';
import AdminPanel from './pages/AdminPanel.jsx';
import Feed from './pages/Feed.jsx';

const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

export default function App() {
  const [user, setUser] = useState(getUser);
  const handleLogout = () => setUser(null);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login onLogin={setUser} />} />
        <Route
          path="/dashboard"
          element={
            !user ? (
              <Navigate to="/login" />
            ) : user.role === 'admin' ? (
              <AdminPanel user={user} onLogout={handleLogout} onPasswordChanged={setUser} />
            ) : (
              <EmployeeDashboard user={user} onLogout={handleLogout} onPasswordChanged={setUser} />
            )
          }
        />
        <Route
          path="/train/:assignmentId"
          element={
            user ? (
              <TrainingPlayer user={user} onLogout={handleLogout} onPasswordChanged={setUser} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/watch/:trainingId"
          element={
            user ? (
              <TrainingPlayer user={user} onLogout={handleLogout} onPasswordChanged={setUser} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/feed"
          element={
            user ? (
              <Feed user={user} onLogout={handleLogout} onPasswordChanged={setUser} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} />} />
      </Routes>
    </BrowserRouter>
  );
}
