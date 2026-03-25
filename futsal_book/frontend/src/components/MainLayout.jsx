import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./Navbar";
import HomePage from "./HomePage";
import BookingFlow from "./BookingFlow";
import BookingHistory from "./BookingHistory";
import UserProfile from "./UserProfile";
import Footer from "./Footer";
import TeamNotifications from "./TeamNotifications";

const MainLayout = () => {
  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  return (
    <>
      <Navbar onLogout={handleLogout} />

      <div className="main-content">
        <Routes>
          <Route path="home" element={<HomePage />} />
          <Route path="booking" element={<BookingFlow />} />
          <Route path="history" element={<BookingHistory />} />
          <Route path="profile" element={<UserProfile />} />
          <Route path="/team/notifications" element={<TeamNotifications />} />


          {/* Default */}
          <Route path="" element={<Navigate to="home" replace />} />
          <Route path="*" element={<Navigate to="home" replace />} />
        </Routes>
      </div>

      <Footer />
    </>
  );
};

export default MainLayout;
