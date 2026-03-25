// src/components/Register.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const Register = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    contact: "",
    userType: "team", // team or player
    location: "Lalitpur",
    position: "midfielder",
    skillLevel: 0.5,
    avail_morning: false,
    avail_afternoon: false,
    avail_evening: false,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const locations = ["Lalitpur", "Kathmandu", "Bhaktapur"];
  const positions = [
    { value: "goalkeeper", label: "Goalkeeper" },
    { value: "defender", label: "Defender" },
    { value: "midfielder", label: "Midfielder" },
    { value: "striker", label: "Striker" },
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: "" });
  };

  // Step 1 validation (basic info)
  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = "Email is invalid";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 6)
      newErrors.password = "Password must be at least 6 characters";
    if (formData.password !== formData.confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";
    if (!formData.contact.trim())
      newErrors.contact = "Contact number is required";
    if (!agreeToTerms)
      newErrors.terms = "You must agree to the Terms & Conditions";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Step 2 validation (player profile)
  const validateStep2 = () => {
    const newErrors = {};
    if (!formData.position) newErrors.position = "Position is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep1()) {
      if (formData.userType === "team") {
        handleSubmit();
      } else {
        setStep(2);
      }
    }
  };

  const handleBack = () => setStep(1);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    // Step 2 validation for player
    if (formData.userType === "player" && step === 2 && !validateStep2())
      return;
    if (!validateStep1()) return;

    setLoading(true);
    setSuccessMessage("");

    try {
      const payload = {
        u_name: formData.name,
        u_email: formData.email,
        u_password: formData.password,
        u_contact: formData.contact,
        u_role: formData.userType,
        u_location: formData.location,
        ...(formData.userType === "player" && {
          player_position: formData.position,
          skill_level: formData.skillLevel,
          avail_morning: formData.avail_morning ? 1 : 0,
          avail_afternoon: formData.avail_afternoon ? 1 : 0,
          avail_evening: formData.avail_evening ? 1 : 0,
        }),
      };

      let data = {};
      const response = await fetch("http://127.0.0.1:5001/api/users/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      try {
        data = await response.json();
      } catch (err) {
        console.error("Invalid JSON response", err);
      }

      if (!response.ok) throw new Error(data.message || "Registration failed");

      setSuccessMessage(
        `✅ ${formData.userType === "team" ? "Team" : "Player"} registered successfully!`
      );

      localStorage.setItem("user", JSON.stringify(data));
      localStorage.setItem("isAuthenticated", "true");
      localStorage.setItem("userType", formData.userType);

      setTimeout(() => {
        if (formData.userType === "team") navigate("/team/home");
        else navigate("/player/dashboard");
      }, 1000);
    } catch (err) {
      console.error(err);
      setSuccessMessage(`⚠️ ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const getSkillLevelLabel = (value) => {
    if (value >= 0.8) return "Advanced";
    if (value >= 0.4) return "Intermediate";
    return "Beginner";
  };

  const renderStep1 = () => (
    <>
      <h3 className="text-center mb-4">Create Account</h3>

      {/* User Type */}
      <div className="mb-4">
        <label className="form-label fw-bold">Register as</label>
        <div className="d-flex gap-2">
          <button
            type="button"
            className={`btn w-50 ${
              formData.userType === "team" ? "btn-primary" : "btn-outline-primary"
            }`}
            onClick={() => setFormData({ ...formData, userType: "team" })}
          >
            Team
          </button>
          <button
            type="button"
            className={`btn w-50 ${
              formData.userType === "player" ? "btn-primary" : "btn-outline-primary"
            }`}
            onClick={() => setFormData({ ...formData, userType: "player" })}
          >
            Player
          </button>
        </div>
      </div>

      {/* Location */}
      <div className="mb-3">
        <label className="form-label">
          {formData.userType === "team" ? "Team Location" : "Your Location"}
        </label>
        <select
          className="form-select"
          name="location"
          value={formData.location}
          onChange={handleChange}
        >
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* Name, Email, Password, Contact */}
      <div className="mb-3">
        <label className="form-label">{formData.userType === "team" ? "Team Name" : "Full Name"}</label>
        <input
          type="text"
          className={`form-control ${errors.name ? "is-invalid" : ""}`}
          name="name"
          value={formData.name}
          onChange={handleChange}
        />
        {errors.name && <div className="invalid-feedback">{errors.name}</div>}
      </div>

      <div className="mb-3">
        <label className="form-label">Email</label>
        <input
          type="email"
          className={`form-control ${errors.email ? "is-invalid" : ""}`}
          name="email"
          value={formData.email}
          onChange={handleChange}
        />
        {errors.email && <div className="invalid-feedback">{errors.email}</div>}
      </div>

      <div className="mb-3">
        <label className="form-label">Password</label>
        <input
          type="password"
          className={`form-control ${errors.password ? "is-invalid" : ""}`}
          name="password"
          value={formData.password}
          onChange={handleChange}
        />
        {errors.password && <div className="invalid-feedback">{errors.password}</div>}
      </div>

      <div className="mb-3">
        <label className="form-label">Confirm Password</label>
        <input
          type="password"
          className={`form-control ${errors.confirmPassword ? "is-invalid" : ""}`}
          name="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
        />
        {errors.confirmPassword && <div className="invalid-feedback">{errors.confirmPassword}</div>}
      </div>

      <div className="mb-3">
        <label className="form-label">Contact Number</label>
        <input
          type="tel"
          className={`form-control ${errors.contact ? "is-invalid" : ""}`}
          name="contact"
          value={formData.contact}
          onChange={handleChange}
        />
        {errors.contact && <div className="invalid-feedback">{errors.contact}</div>}
      </div>

      {/* Terms */}
      <div className="form-check mb-4">
        <input
          type="checkbox"
          className={`form-check-input ${errors.terms ? "is-invalid" : ""}`}
          checked={agreeToTerms}
          onChange={(e) => setAgreeToTerms(e.target.checked)}
        />
        <label className="form-check-label">I agree to the Terms & Conditions</label>
        {errors.terms && <div className="invalid-feedback d-block">{errors.terms}</div>}
      </div>

      {/* Success */}
      {successMessage && (
        <div className={`alert ${successMessage.includes("✅") ? "alert-success" : "alert-warning"} mb-3`}>
          {successMessage}
        </div>
      )}

      <button
        type="button"
        className="btn btn-primary w-100 py-2"
        onClick={handleNext}
        disabled={loading}
      >
        {loading ? "Processing..." : formData.userType === "team" ? "Register Team" : "Next Step"}
      </button>
    </>
  );

  const renderPlayerStep2 = () => (
    <>
      <h3 className="text-center mb-4">Player Profile</h3>

      {/* Position */}
      <div className="mb-4">
        <label className="form-label fw-bold mb-2">Select Your Position</label>
        <div className="row g-2">
          {positions.map((pos) => (
            <div key={pos.value} className="col-6">
              <button
                type="button"
                className={`btn w-100 ${formData.position === pos.value ? "btn-primary" : "btn-outline-primary"}`}
                onClick={() => setFormData({ ...formData, position: pos.value })}
              >
                {pos.label}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Skill */}
      <div className="mb-4">
        <label className="form-label fw-bold">
          Skill Level: {getSkillLevelLabel(formData.skillLevel)} ({formData.skillLevel.toFixed(1)})
        </label>
        <input
          type="range"
          className="form-range"
          min="0"
          max="1"
          step="0.1"
          value={formData.skillLevel}
          onChange={(e) => setFormData({ ...formData, skillLevel: parseFloat(e.target.value) })}
        />
      </div>

      {/* Availability */}
      <div className="mb-4">
        <label className="form-label fw-bold mb-2">Select Your Availability</label>
        <div className="form-check">
          <input
            type="checkbox"
            className="form-check-input"
            id="availMorning"
            checked={formData.avail_morning}
            onChange={(e) => setFormData({ ...formData, avail_morning: e.target.checked })}
          />
          <label className="form-check-label" htmlFor="availMorning">
            Morning (7:00 AM - 12:00 PM)
          </label>
        </div>
        <div className="form-check">
          <input
            type="checkbox"
            className="form-check-input"
            id="availAfternoon"
            checked={formData.avail_afternoon}
            onChange={(e) => setFormData({ ...formData, avail_afternoon: e.target.checked })}
          />
          <label className="form-check-label" htmlFor="availAfternoon">
            Afternoon (12:00 PM - 4:00 PM)
          </label>
        </div>
        <div className="form-check">
          <input
            type="checkbox"
            className="form-check-input"
            id="availEvening"
            checked={formData.avail_evening}
            onChange={(e) => setFormData({ ...formData, avail_evening: e.target.checked })}
          />
          <label className="form-check-label" htmlFor="availEvening">
            Evening (4:00 PM - 9:00 PM)
          </label>
        </div>
      </div>

      <div className="d-flex gap-2">
        <button type="button" className="btn btn-outline-secondary w-50" onClick={handleBack}>Back</button>
        <button type="button" className="btn btn-primary w-50" onClick={handleSubmit} disabled={loading}>
          {loading ? "Registering..." : "Register as Player"}
        </button>
      </div>
    </>
  );

  return (
    <div className="auth-container">
      <div className="row justify-content-center min-vh-100 align-items-center">
        <div className="col-md-8 col-lg-6">
          <div className="card shadow-lg border-0">
            <div className="card-body p-4 p-md-5">
              <div className="text-center mb-4">
                <h2 className="mt-2 fw-bold">FutsalBook</h2>
                <p className="text-muted">
                  Register as {formData.userType === "team" ? "Team" : "Player"}
                </p>
              </div>

              <form onSubmit={(e) => e.preventDefault()}>
                {step === 1 ? renderStep1() : renderPlayerStep2()}
              </form>

              <div className="text-center mt-4">
                <p className="mb-0">
                  Already have an account?{" "}
                  <Link to="/login" className="fw-bold text-decoration-none">
                    Sign in
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
