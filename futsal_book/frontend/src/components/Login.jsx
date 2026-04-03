// src/components/Login.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const Login = ({ setUser, setIsAuth }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    userType: "team",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5001/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          u_email: formData.email,
          u_password: formData.password,
        }),
      });

      const data = await response.json();

      console.log("===== LOGIN RESPONSE =====");
      console.log("Response.ok:", response.ok);
      console.log("Data received from backend:", data);

      if (!response.ok) throw new Error(data.message || "Login failed");

      // Store in localStorage
      localStorage.setItem("user", JSON.stringify(data));
      localStorage.setItem("isAuthenticated", "true");

      // Update App state
      setUser(data);
      setIsAuth(true);

      console.log("User stored in localStorage");
      console.log("Role:", data.role);

      // Redirect based on role
      if (data.role === "admin") {
        console.log("Redirecting to Admin Dashboard");
        navigate("/admin/dashboard", { replace: true });
      } else if (data.role === "team") {
        console.log("Redirecting to Team Home");
        navigate("/team/home", { replace: true });
      } else {
        console.log("Redirecting to Player Dashboard");
        navigate("/player/dashboard", { replace: true });
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="row justify-content-center min-vh-100 align-items-center">
        <div className="col-md-6 col-lg-4">
          <div className="card shadow-lg border-0">
            <div className="card-body p-4 p-md-5">
              <div className="text-center mb-4">
                <i className="bi bi-dribbble text-primary fs-1"></i>
                <h2 className="mt-2 fw-bold">FPRS</h2>
                <p className="text-muted">Login to your account</p>
              </div>

              {error && <div className="alert alert-danger">{error}</div>}

              <form onSubmit={handleSubmit}>
                {/* User Type */}
                <div className="mb-4">
                  <label className="form-label fw-bold">Login as</label>
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className={`btn w-50 ${
                        formData.userType === "team"
                          ? "btn-primary"
                          : "btn-outline-primary"
                      }`}
                      onClick={() =>
                        setFormData({ ...formData, userType: "team" })
                      }
                    >
                      Team
                    </button>
                    <button
                      type="button"
                      className={`btn w-50 ${
                        formData.userType === "player"
                          ? "btn-primary"
                          : "btn-outline-primary"
                      }`}
                      onClick={() =>
                        setFormData({ ...formData, userType: "player" })
                      }
                    >
                      Player
                    </button>
                  </div>
                </div>

                <div className="mb-3">
                  <input
                    type="email"
                    className="form-control"
                    name="email"
                    placeholder="Email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-4">
                  <input
                    type="password"
                    className="form-control"
                    name="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={loading}
                >
                  {loading ? "Logging in..." : "Login"}
                </button>

                <div className="text-center mt-3">
                  <p>
                    Don’t have an account? <Link to="/register">Sign up</Link>
                  </p>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;