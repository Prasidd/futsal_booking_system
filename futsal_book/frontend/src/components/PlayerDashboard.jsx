// src/components/PlayerDashboard.jsx
import React, { useEffect, useState, useRef } from "react";
import axios from "axios";

const PlayerDashboard = () => {
  const [activeTab, setActiveTab] = useState("invitations");
  const [invitations, setInvitations] = useState([]);
  const [matchHistory, setMatchHistory] = useState([]);
  const [loadingInvitations, setLoadingInvitations] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // ================= Availability =================
  const [timeSlots, setTimeSlots] = useState({
    morning: null,
    afternoon: null,
    evening: null,
  });
  const [initialTimeSlots, setInitialTimeSlots] = useState({
    morning: false,
    afternoon: false,
    evening: false,
  });

  const [userProfile, setUserProfile] = useState({});
  const [availabilityChanged, setAvailabilityChanged] = useState(false);

  const cancelledInvitations = useRef([]); // Track cancelled invitations locally

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const playerId = user?.id || user?.u_id;

  useEffect(() => {
    if (!playerId) {
      console.warn("Player ID not found in localStorage");
      setLoadingInvitations(false);
      setLoadingHistory(false);
      return;
    }

    const fetchData = async () => {
      // ================= Invitations =================
      try {
        setLoadingInvitations(true);
        const invRes = await axios.get(
          `http://localhost:5001/api/player-invitations/${playerId}`
        );
        const newInvitations = invRes.data || [];

        // Detect cancelled invitations
        const justCancelled = invitations.filter(
          (oldInv) => !newInvitations.find((ni) => ni.pi_id === oldInv.pi_id)
        ).map((inv) => ({ ...inv, invitation_status: "cancelled" }));

        // Store cancelled invitations
        cancelledInvitations.current = [
          ...cancelledInvitations.current,
          ...justCancelled,
        ];

        // Merge and sort: cancelled first
        const merged = [...cancelledInvitations.current, ...newInvitations];
        merged.sort((a, b) => {
          if (a.invitation_status === "cancelled" && b.invitation_status !== "cancelled") return -1;
          if (b.invitation_status === "cancelled" && a.invitation_status !== "cancelled") return 1;
          return 0;
        });

        setInvitations(merged);
      } catch (err) {
        console.error("Invitation fetch failed:", err);
        setInvitations([]);
      } finally {
        setLoadingInvitations(false);
      }

      // ================= Match History =================
      try {
        setLoadingHistory(true);
        const historyRes = await axios.get(
          `http://localhost:5001/api/player-history/${playerId}`
        );
        setMatchHistory(historyRes.data || []);
      } catch (err) {
        console.error("History fetch failed:", err);
        setMatchHistory([]);
      } finally {
        setLoadingHistory(false);
      }

      // ================= Profile + Availability =================
      try {
        const profileRes = await axios.get(
          `http://localhost:5001/api/users/${playerId}`
        );
        const data = profileRes.data || {};
        setUserProfile(data);

        const dbTimeSlots = {
          morning: !!data.avail_morning,
          afternoon: !!data.avail_afternoon,
          evening: !!data.avail_evening,
        };
        setTimeSlots(dbTimeSlots);
        setInitialTimeSlots(dbTimeSlots);
      } catch (err) {
        console.error("Profile fetch failed:", err);
      }
    };

    fetchData();
  }, [playerId]);

  // ====================== Invitation Response ======================
  const handleInvitationResponse = async (invitationId, response) => {
    try {
      await axios.put(
        `http://localhost:5001/api/player-invitations/${invitationId}/status`,
        { status: response }
      );

      const res = await axios.get(
        `http://localhost:5001/api/player-invitations/${playerId}`
      );
      const newInvitations = res.data || [];

      // Merge with cancelled invitations
      const merged = [...cancelledInvitations.current, ...newInvitations];
      merged.sort((a, b) => {
        if (a.invitation_status === "cancelled" && b.invitation_status !== "cancelled") return -1;
        if (b.invitation_status === "cancelled" && a.invitation_status !== "cancelled") return 1;
        return 0;
      });

      setInvitations(merged);

      if (window.updateBookings) window.updateBookings();

      alert(`Invitation ${response} successfully!`);
    } catch (error) {
      console.error("Failed to respond to invitation:", error);
      alert("Failed to respond. Try again.");
    }
  };

  // ====================== Availability ======================
  const toggleTimeSlot = (slot) => {
    setTimeSlots((prev) => {
      const updated = { ...prev, [slot]: !prev[slot] };
      setAvailabilityChanged(
        updated.morning !== initialTimeSlots.morning ||
        updated.afternoon !== initialTimeSlots.afternoon ||
        updated.evening !== initialTimeSlots.evening
      );
      return updated;
    });
  };

  const saveAvailability = async () => {
    try {
      await axios.put(
        `http://localhost:5001/api/player/availability/${playerId}`,
        timeSlots
      );
      alert("Availability saved successfully!");
      setInitialTimeSlots(timeSlots);
      setAvailabilityChanged(false);
    } catch (err) {
      console.error("Availability save failed:", err);
      alert("Failed to save availability");
    }
  };

  // ====================== Render Functions ======================
  const renderInvitations = () => {
    if (loadingInvitations)
      return <h3 style={{ textAlign: "center" }}>Loading invitations...</h3>;

    return (
      <div>
        <h4 className="mb-4">Game Invitations</h4>
        {invitations.length === 0 ? (
          <div className="text-center py-5">
            <i className="bi bi-envelope fs-1 text-muted mb-3"></i>
            <h5>No invitations yet</h5>
            <p className="text-muted">
              You will see game invitations here when teams need players.
            </p>
          </div>
        ) : (
          <div className="row">
            {invitations.map((inv) => (
              <div key={inv.pi_id} className="col-md-6 mb-3">
                <div className="card h-100">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h5 className="card-title mb-0">{inv.team_name}</h5>
                      <span
                        className={`badge ${
                          inv.invitation_status === "pending"
                            ? "bg-warning"
                            : inv.invitation_status === "accepted"
                            ? "bg-success"
                            : inv.invitation_status === "rejected"
                            ? "bg-danger"
                            : inv.invitation_status === "cancelled"
                            ? "bg-danger"
                            : ""
                        }`}
                      >
                        {inv.invitation_status}
                      </span>
                    </div>

                    <div className="mb-3">
                      <div className="d-flex align-items-center mb-1">
                        <i className="bi bi-calendar me-2 text-muted"></i>
                        <span className="fw-bold">{inv.b_date}</span>
                      </div>
                      <div className="d-flex align-items-center mb-1">
                        <i className="bi bi-clock me-2 text-muted"></i>
                        <span>
                          {inv.start_time} - {inv.end_time}
                        </span>
                      </div>
                      <div className="d-flex align-items-center mb-1">
                        <i className="bi bi-person-badge me-2 text-muted"></i>
                        <span>
                          Position:{" "}
                          <strong className="text-primary">
                            {inv.position_needed}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="d-flex align-items-center mb-1">
                      <i className="bi bi-telephone me-2 text-muted"></i>
                      <span>
                        Contact:{" "}
                        <strong className="text-success">
                          {inv.team_contact || "N/A"}
                        </strong>
                      </span>
                    </div>

                    {/* Only show buttons for pending invitations */}
                    {inv.invitation_status === "pending" && (
                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-success btn-sm flex-fill"
                          onClick={() =>
                            handleInvitationResponse(inv.pi_id, "accepted")
                          }
                        >
                          Accept
                        </button>
                        <button
                          className="btn btn-danger btn-sm flex-fill"
                          onClick={() =>
                            handleInvitationResponse(inv.pi_id, "rejected")
                          }
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderHistory = () => {
    if (loadingHistory)
      return <h3 style={{ textAlign: "center" }}>Loading history...</h3>;

    return (
      <div>
        <h4 className="mb-4">Match History</h4>
        {matchHistory.length === 0 ? (
          <div className="text-center py-5">
            <i className="bi bi-calendar-x fs-1 text-muted mb-3"></i>
            <h5>No match history</h5>
            <p className="text-muted">You haven't played any matches yet.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover">
              <thead className="table-light">
                <tr>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Team</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {matchHistory.map((match) => (
                  <tr key={match.id}>
                    <td className="fw-bold">{match.b_date}</td>
                    <td>
                      {match.start_time} - {match.end_time}
                    </td>
                    <td>{match.team_name}</td>
                    <td>
                      <span
                        className={`badge ${
                          match.status === "completed"
                            ? "bg-success"
                            : "bg-warning"
                        }`}
                      >
                        {match.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  const renderAvailability = () => {
    if (timeSlots.morning === null) {
      return <h5 style={{ textAlign: "center" }}>Loading availability...</h5>;
    }

    return (
      <div>
        <h4 className="mb-4">Set Your Availability</h4>
        <div className="row">
          {[
            { key: "morning", label: "Morning (7 AM – 12 PM)" },
            { key: "afternoon", label: "Afternoon (12 PM – 4 PM)" },
            { key: "evening", label: "Evening (4 PM – 9 PM)" },
          ].map((slot) => (
            <div className="col-md-4 mb-3" key={slot.key}>
              <div
                className={`card text-center ${
                  timeSlots[slot.key] ? "border-primary bg-primary text-white" : ""
                }`}
                style={{ minHeight: "120px", cursor: "pointer" }}
                onClick={() => toggleTimeSlot(slot.key)}
              >
                <div className="card-body d-flex flex-column justify-content-center">
                  <h5>{slot.label}</h5>
                  <div className="mt-2">
                    <i
                      className={`bi ${
                        timeSlots[slot.key] ? "bi-check-circle-fill" : "bi-circle"
                      } fs-4`}
                    ></i>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 d-flex justify-content-between">
          <button
            className="btn btn-outline-secondary"
            onClick={() =>
              setTimeSlots({ morning: false, afternoon: false, evening: false })
            }
          >
            Clear All
          </button>
          <button
            className="btn btn-primary"
            onClick={saveAvailability}
            disabled={!availabilityChanged}
          >
            Save Availability
          </button>
        </div>
      </div>
    );
  };

  const renderProfile = () => (
    <div>
      <h4 className="mb-4">Player Profile</h4>
      <div className="row">
        <div className="col-md-4 mb-4">
          <div className="card">
            <div className="card-body text-center">
              <h5>{userProfile.u_name || user.u_name}</h5>
              <p className="text-muted">{userProfile.u_email || user.u_email}</p>
              <div className="d-flex flex-column gap-2 mb-3">
                <span className="badge bg-primary">
                  Position: {userProfile.player_position || user.player_position}
                </span>
                <span className="badge bg-info">
                  Skill: {userProfile.skill_level || user.skill_level}
                </span>
                <span className="badge bg-success">
                  Location: {userProfile.u_location || user.u_location}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="container py-4">
      <div className="mb-4 d-flex justify-content-between align-items-center">
        <div>
          <h2>Player Dashboard</h2>
          <p className="text-muted mb-0">
            Welcome back,{" "}
            <span className="fw-bold text-primary">
              {userProfile.u_name || user.u_name || "Player"}
            </span>
          </p>
        </div>
        <div className="badge bg-primary fs-6 p-2">
          {userProfile.player_position || user.player_position || "Player"}
        </div>
      </div>

      <ul className="nav nav-tabs mb-4">
        {[
          { id: "invitations", label: "Invitations" },
          { id: "history", label: "History" },
          { id: "availability", label: "Availability" },
          { id: "profile", label: "Profile" },
        ].map((tab) => (
          <li className="nav-item" key={tab.id}>
            <button
              className={`nav-link ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          </li>
        ))}
      </ul>

      <div className="card border-top-0 rounded-top-0">
        <div className="card-body">
          {activeTab === "invitations" && renderInvitations()}
          {activeTab === "history" && renderHistory()}
          {activeTab === "availability" && renderAvailability()}
          {activeTab === "profile" && renderProfile()}
        </div>
      </div>
    </div>
  );
};

export default PlayerDashboard;