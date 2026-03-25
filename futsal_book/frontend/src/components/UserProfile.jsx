// components/UserProfile.jsx
import React, { useState } from "react";

const UserProfile = () => {
  const [activeTab, setActiveTab] = useState("profile");
  const [isEditing, setIsEditing] = useState(false);

  const userData = {
    name: "John Doe",
    email: "john.doe@example.com",
    phone: "+977 9841XXXXXX",
    userType: "Team Manager",
    location: "Lalitpur",
    joinDate: "January 2024",
    totalBookings: 12,
    playerBookings: 8,
    rating: 4.8,
  };

  const [formData, setFormData] = useState(userData);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSave = () => {
    console.log("Saved:", formData);
    setIsEditing(false);
    // Here you would typically make an API call
  };

  return (
    <div className="container py-5">
      <div className="row">
        {/* Left Column - Profile Card */}
        <div className="col-md-4 mb-4">
          <div className="card shadow">
            <div className="card-body text-center">
              <div className="mb-4">
                <div
                  className="rounded-circle bg-primary d-inline-flex align-items-center justify-content-center mb-3"
                  style={{ width: "120px", height: "120px" }}
                >
                  <i className="bi bi-person fs-1 text-white"></i>
                </div>
                <h4 className="mb-1">{userData.name}</h4>
                <p className="text-muted">{userData.userType}</p>
                <div className="d-flex justify-content-center gap-2 mb-3">
                  <span className="badge bg-primary">{userData.location}</span>
                  <span className="badge bg-success">
                    <i className="bi bi-star-fill me-1"></i>
                    {userData.rating}
                  </span>
                </div>
              </div>

              <div className="list-group list-group-flush">
                <div className="list-group-item d-flex justify-content-between">
                  <span>Email</span>
                  <span className="text-muted">{userData.email}</span>
                </div>
                <div className="list-group-item d-flex justify-content-between">
                  <span>Phone</span>
                  <span className="text-muted">{userData.phone}</span>
                </div>
                <div className="list-group-item d-flex justify-content-between">
                  <span>Member Since</span>
                  <span className="text-muted">{userData.joinDate}</span>
                </div>
                <div className="list-group-item d-flex justify-content-between">
                  <span>Total Bookings</span>
                  <span className="text-muted">{userData.totalBookings}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Tabs */}
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-header bg-white">
              <ul className="nav nav-tabs card-header-tabs">
                <li className="nav-item">
                  <button
                    className={`nav-link ${
                      activeTab === "profile" ? "active" : ""
                    }`}
                    onClick={() => setActiveTab("profile")}
                  >
                    Profile Settings
                  </button>
                </li>
                <li className="nav-item">
                  <button
                    className={`nav-link ${
                      activeTab === "security" ? "active" : ""
                    }`}
                    onClick={() => setActiveTab("security")}
                  >
                    Security
                  </button>
                </li>
                <li className="nav-item">
                  <button
                    className={`nav-link ${
                      activeTab === "preferences" ? "active" : ""
                    }`}
                    onClick={() => setActiveTab("preferences")}
                  >
                    Preferences
                  </button>
                </li>
                <li className="nav-item">
                  <button
                    className={`nav-link ${
                      activeTab === "notifications" ? "active" : ""
                    }`}
                    onClick={() => setActiveTab("notifications")}
                  >
                    Notifications
                  </button>
                </li>
              </ul>
            </div>

            <div className="card-body">
              {/* Profile Tab */}
              {activeTab === "profile" && (
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <h5>Profile Information</h5>
                    <button
                      className="btn btn-outline-primary"
                      onClick={() => setIsEditing(!isEditing)}
                    >
                      {isEditing ? "Cancel" : "Edit Profile"}
                    </button>
                  </div>

                  <form>
                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label className="form-label">Full Name</label>
                        <input
                          type="text"
                          className="form-control"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Email</label>
                        <input
                          type="email"
                          className="form-control"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                        />
                      </div>
                    </div>

                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label className="form-label">Phone Number</label>
                        <input
                          type="tel"
                          className="form-control"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Location</label>
                        <select
                          className="form-select"
                          name="location"
                          value={formData.location}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                        >
                          <option value="Kathmandu">Kathmandu</option>
                          <option value="Lalitpur">Lalitpur</option>
                          <option value="Bhaktapur">Bhaktapur</option>
                        </select>
                      </div>
                    </div>

                    <div className="row mb-3">
                      <div className="col-md-6">
                        <label className="form-label">User Type</label>
                        <select
                          className="form-select"
                          name="userType"
                          value={formData.userType}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                        >
                          <option value="Team Manager">Team Manager</option>
                          <option value="Player">Player</option>
                          <option value="Both">Both</option>
                        </select>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={handleSave}
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => {
                            setFormData(userData);
                            setIsEditing(false);
                          }}
                        >
                          Reset
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              )}

              {/* Security Tab */}
              {activeTab === "security" && (
                <div>
                  <h5 className="mb-4">Security Settings</h5>
                  <div className="mb-4">
                    <h6>Change Password</h6>
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <label className="form-label">Current Password</label>
                        <input type="password" className="form-control" />
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label">New Password</label>
                        <input type="password" className="form-control" />
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label">
                          Confirm New Password
                        </label>
                        <input type="password" className="form-control" />
                      </div>
                    </div>
                    <button className="btn btn-primary">Update Password</button>
                  </div>
                </div>
              )}

              {/* Preferences Tab */}
              {activeTab === "preferences" && (
                <div>
                  <h5 className="mb-4">Preferences</h5>
                  <div className="mb-4">
                    <h6>Default Booking Preferences</h6>
                    <div className="form-check mb-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="playerRecommendations"
                      />
                      <label
                        className="form-check-label"
                        htmlFor="playerRecommendations"
                      >
                        Always show player recommendations
                      </label>
                    </div>
                    <div className="form-check mb-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="autoConfirm"
                      />
                      <label className="form-check-label" htmlFor="autoConfirm">
                        Auto-confirm bookings after player selection
                      </label>
                    </div>
                    <div className="form-check mb-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="savePayment"
                      />
                      <label className="form-check-label" htmlFor="savePayment">
                        Save payment methods for faster checkout
                      </label>
                    </div>
                  </div>
                  <button className="btn btn-primary">Save Preferences</button>
                </div>
              )}

              {/* Notifications Tab */}
              {activeTab === "notifications" && (
                <div>
                  <h5 className="mb-4">Notification Settings</h5>
                  <div className="mb-4">
                    <h6>Email Notifications</h6>
                    <div className="form-check mb-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="emailBooking"
                        defaultChecked
                      />
                      <label
                        className="form-check-label"
                        htmlFor="emailBooking"
                      >
                        Booking confirmations & updates
                      </label>
                    </div>
                    <div className="form-check mb-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="emailPlayer"
                        defaultChecked
                      />
                      <label className="form-check-label" htmlFor="emailPlayer">
                        Player responses to invitations
                      </label>
                    </div>
                    <div className="form-check mb-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="emailPromo"
                      />
                      <label className="form-check-label" htmlFor="emailPromo">
                        Promotional offers and updates
                      </label>
                    </div>
                  </div>
                  <button className="btn btn-primary">
                    Save Notification Settings
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
