// src/components/PlayerNavbar.jsx - MINIMAL VERSION
import React, { useState } from "react";
import { Link } from "react-router-dom";

const PlayerNavbar = ({ onLogout }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow">
      <div className="container">
        <Link
          className="navbar-brand d-flex align-items-center"
          to="/player/dashboard"
        >
          <i className="bi bi-dribbble fs-3 me-2"></i>
          <span className="fw-bold">FutsalBook</span>
          <span className="badge bg-light text-primary ms-2">Player</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className={`collapse navbar-collapse ${isMenuOpen ? "show" : ""}`}>
          <div className="navbar-nav me-auto">
            <Link className="nav-link" to="/player/dashboard">
              Dashboard
            </Link>
          </div>

          <div className="d-flex align-items-center">
            <div className="dropdown">
              <button
                className="btn btn-outline-light dropdown-toggle"
                type="button"
                data-bs-toggle="dropdown"
              >
                {user.u_name || "Player"}
              </button>
              <ul className="dropdown-menu dropdown-menu-end">
                <li>
                  <button className="dropdown-item">Profile</button>
                </li>
                <li>
                  <button
                    className="dropdown-item text-danger"
                    onClick={onLogout}
                  >
                    Logout
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default PlayerNavbar;
