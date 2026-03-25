// components/Footer.jsx
import React from "react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="bg-dark text-white py-5 mt-auto">
      <div className="container">
        <div className="row">
          <div className="col-lg-4 mb-4">
            <h5 className="mb-3">
              <i className="bi bi-dribbble me-2"></i>
              FutsalBook
            </h5>
            <p className="text-muted">
              Nepal's premier platform for booking futsal grounds and finding
              players. Making futsal accessible and enjoyable for everyone.
            </p>
            <div className="d-flex gap-3">
              <a href="#" className="text-white">
                <i className="bi bi-facebook fs-5"></i>
              </a>
              <a href="#" className="text-white">
                <i className="bi bi-instagram fs-5"></i>
              </a>
              <a href="#" className="text-white">
                <i className="bi bi-twitter fs-5"></i>
              </a>
              <a href="#" className="text-white">
                <i className="bi bi-whatsapp fs-5"></i>
              </a>
            </div>
          </div>

          <div className="col-lg-2 col-md-6 mb-4">
            <h5 className="mb-3">Quick Links</h5>
            <ul className="list-unstyled">
              <li className="mb-2">
                <Link to="/" className="text-muted text-decoration-none">
                  Home
                </Link>
              </li>
              <li className="mb-2">
                <Link to="/booking" className="text-muted text-decoration-none">
                  Booking
                </Link>
              </li>
              <li className="mb-2">
                <Link to="/history" className="text-muted text-decoration-none">
                  History
                </Link>
              </li>
              <li className="mb-2">
                <Link to="/profile" className="text-muted text-decoration-none">
                  Profile
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6 mb-4">
            <h5 className="mb-3">Resources</h5>
            <ul className="list-unstyled">
              <li className="mb-2">
                <a href="#" className="text-muted text-decoration-none">
                  How It Works
                </a>
              </li>
              <li className="mb-2">
                <a href="#" className="text-muted text-decoration-none">
                  FAQs
                </a>
              </li>
              <li className="mb-2">
                <a href="#" className="text-muted text-decoration-none">
                  Privacy Policy
                </a>
              </li>
              <li className="mb-2">
                <a href="#" className="text-muted text-decoration-none">
                  Terms & Conditions
                </a>
              </li>
            </ul>
          </div>

          <div className="col-lg-3 mb-4">
            <h5 className="mb-3">Contact Us</h5>
            <ul className="list-unstyled">
              <li className="mb-2">
                <i className="bi bi-geo-alt me-2"></i>
                <span className="text-muted">Jawalakhel, Lalitpur, Nepal</span>
              </li>
              <li className="mb-2">
                <i className="bi bi-telephone me-2"></i>
                <span className="text-muted">+977 1-552XXXX</span>
              </li>
              <li className="mb-2">
                <i className="bi bi-envelope me-2"></i>
                <span className="text-muted">info@futsalbook.com</span>
              </li>
            </ul>
          </div>
        </div>

        <hr className="text-muted" />

        <div className="row">
          <div className="col-md-6">
            <p className="text-muted mb-0">
              © 2024 FutsalBook. All rights reserved.
            </p>
          </div>
          <div className="col-md-6 text-end">
            <p className="text-muted mb-0">
              Made with <i className="bi bi-heart-fill text-danger"></i> for
              futsal lovers
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
