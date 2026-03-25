// src/components/Navbar.jsx
import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

const Navbar = ({ onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const teamId = user.id || user.u_id;

  const navItems = [
    { path: "/", label: "Home", icon: "bi-house-door" },
    { path: "/team/booking", label: "Booking", icon: "bi-calendar-plus" },
    { path: "/team/history", label: "History", icon: "bi-clock-history" },
    { path: "/team/profile", label: "Profile", icon: "bi-person-circle" },
  ];

  // ================= FETCH TEAM NOTIFICATIONS =================
  const fetchNotifications = async () => {
    if (!teamId) return;

    try {
      const res = await axios.get(
        `http://localhost:5001/api/team-invitations/${teamId}`
      );

      const data = Array.isArray(res.data) ? res.data : [];

      const rejectedCount = data.filter(
        (i) => i.invitation_status === "rejected"
      ).length;

      setNotifCount(rejectedCount);
    } catch (err) {
      console.error("Team notification error:", err.message);
      setNotifCount(0);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [teamId]);

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      localStorage.removeItem("isAuthenticated");
      localStorage.removeItem("user");
      navigate("/login");
    }
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/">
          <i className="bi bi-dribbble fs-3 me-2"></i>
          <span className="fw-bold">FutsalBook</span>
        </Link>

        <button
          className="navbar-toggler"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className={`collapse navbar-collapse ${isMenuOpen ? "show" : ""}`}>
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            {navItems.map((item) => (
              <li className="nav-item" key={item.path}>
                <Link
                  className={`nav-link d-flex align-items-center ${
                    location.pathname === item.path ? "active" : ""
                  }`}
                  to={item.path}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <i className={`bi ${item.icon} me-2`}></i>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          {/* 🔔 TEAM NOTIFICATION BELL */}
          <Link
            to="/team/history"
            className="btn btn-outline-light me-3 position-relative"
            title="Player Responses"
          >
            <i className="bi bi-bell fs-5"></i>

            {notifCount > 0 && (
              <span
                className="badge bg-danger"
                style={{
                  position: "absolute",
                  top: "-5px",
                  right: "-8px",
                  fontSize: "11px",
                }}
              >
                {notifCount}
              </span>
            )}
          </Link>

          {/* USER DROPDOWN */}
          <div className="dropdown">
            <button
              className="btn btn-outline-light dropdown-toggle d-flex align-items-center"
              data-bs-toggle="dropdown"
            >
              <div
                className="rounded-circle bg-light text-primary d-flex align-items-center justify-content-center me-2"
                style={{ width: "32px", height: "32px" }}
              >
                <i className="bi bi-person"></i>
              </div>

              <span>{user.name || "User"}</span>

              <span className="badge bg-light text-primary ms-2">
                {user.role === "team" ? "Team" : "Player"}
              </span>
            </button>

            <ul className="dropdown-menu dropdown-menu-end">
              <li>
                <button
                  className="dropdown-item text-danger"
                  onClick={handleLogout}
                >
                  <i className="bi bi-box-arrow-right me-2"></i>
                  Logout
                </button>
              </li>
            </ul>
          </div>

        </div>
      </div>
    </nav>
  );
};

export default Navbar;
