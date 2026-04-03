// src/App.jsx
import React, { useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./components/Login";
import Register from "./components/Register";
import MainLayout from "./components/MainLayout";
import PlayerDashboard from "./components/PlayerDashboard";
import PlayerNavbar from "./components/PlayerNavbar";
import Footer from "./components/Footer";
import PlayerSelectionPage from "./components/PlayerSelection";
import Confirmation from "./components/Confirmation";
import AdminDashboard from "./components/AdminDashboard";
import TeamNotifications from "./components/TeamNotifications";

function App() {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  const [isAuth, setIsAuth] = useState(() => {
    return localStorage.getItem("isAuthenticated") === "true";
  });

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
    setIsAuth(false);
  };

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            !isAuth ? (
              <Login setUser={setUser} setIsAuth={setIsAuth} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/register"
          element={
            !isAuth ? (
              <Register setUser={setUser} setIsAuth={setIsAuth} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Player Routes */}
        <Route
          path="/player/dashboard"
          element={
            isAuth && user && user.role === "player" ? (
              <>
                <PlayerNavbar onLogout={handleLogout} />
                <PlayerDashboard />
                <Footer />
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Team Routes */}
        <Route
          path="/team/*"
          element={
            isAuth && user && user.role === "team" ? (
              <MainLayout onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            isAuth && user && user.role === "admin" ? (
              <AdminDashboard onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Player Selection Page */}
        <Route
          path="/player-selection"
          element={
            isAuth && user && user.role === "team" ? (
              <PlayerSelectionPage />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Confirmation Page */}
        <Route
          path="/confirmation"
          element={
            isAuth && user && user.role === "team" ? (
              <Confirmation />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Root */}
        <Route
          path="/"
          element={
            isAuth && user ? (
              user.role === "admin" ? (
                <Navigate to="/admin/dashboard" replace />
              ) : user.role === "team" ? (
                <Navigate to="/team/home" replace />
              ) : (
                <Navigate to="/player/dashboard" replace />
              )
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
