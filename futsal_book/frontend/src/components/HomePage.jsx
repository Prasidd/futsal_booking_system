// components/HomePage.jsx
import React from "react";
import { Link } from "react-router-dom";

const HomePage = () => {
  return (
    <div className="home-page">
      {/* Hero Section */}
      <div className="hero-section bg-primary text-white py-5">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6">
              <h1 className="display-4 fw-bold mb-4">
                Book Futsal. Find Players. Play More.
              </h1>
              <p className="lead mb-4">
                Nepal's premier platform for booking futsal grounds and finding
                players. Smart matching, instant booking, and seamless
                experience.
              </p>
              <div className="d-flex gap-3">
                <Link to="/team/booking" className="btn btn-light btn-lg px-4">
                  <i className="bi bi-calendar-plus me-2"></i>
                  Book Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="how-it-works py-5 bg-light">
        <div className="container">
          <h2 className="text-center mb-5">How It Works</h2>
          <div className="row">
            <div className="col-md-4 text-center mb-4">
              <div
                className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center mb-3"
                style={{ width: "80px", height: "80px" }}
              >
                <i className="bi bi-calendar-check fs-3"></i>
              </div>
              <h4>1. Book Ground</h4>
              <p>Choose date, time, and futsal ground in Kathmandu Valley</p>
            </div>
            <div className="col-md-4 text-center mb-4">
              <div
                className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center mb-3"
                style={{ width: "80px", height: "80px" }}
              >
                <i className="bi bi-people fs-3"></i>
              </div>
              <h4>2. Find Players</h4>
              <p>
                Our smart algorithm recommends players based on position and
                skill
              </p>
            </div>
            <div className="col-md-4 text-center mb-4">
              <div
                className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center mb-3"
                style={{ width: "80px", height: "80px" }}
              >
                <i className="bi bi-check-circle fs-3"></i>
              </div>
              <h4>3. Play & Enjoy</h4>
              <p>Confirm booking, pay securely, and enjoy your match</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
