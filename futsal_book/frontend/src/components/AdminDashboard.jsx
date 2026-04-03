// src/components/AdminDashboard.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";

const AdminDashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState("summary");

  const [totalPlayers, setTotalPlayers] = useState(0);
  const [totalTeams, setTotalTeams] = useState(0);
  const [totalBookings, setTotalBookings] = useState(0);
  const [pendingBookings, setPendingBookings] = useState(0);
  const [completedBookings, setCompletedBookings] = useState(0);

  const [allPlayers, setAllPlayers] = useState([]);
  const [allTeams, setAllTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // ✅ Fetch summary
        const summaryRes = await axios.get(
          "http://localhost:5001/api/admin/summary"
        );

        setTotalPlayers(summaryRes.data.total_players || 0);
        setTotalTeams(summaryRes.data.total_teams || 0);
        setTotalBookings(summaryRes.data.total_bookings || 0);
        setPendingBookings(summaryRes.data.pending_bookings || 0);
        setCompletedBookings(summaryRes.data.completed_bookings || 0);

        // ✅ Fetch all users and filter players
        const usersRes = await axios.get("http://localhost:5001/api/users");
        const playersOnly = usersRes.data.filter((u) => u.role === "player");
        setAllPlayers(playersOnly || []);

        // ✅ Fetch all teams
        const teamsRes = await axios.get("http://localhost:5001/api/teams");
        setAllTeams(teamsRes.data || []);
      } catch (err) {
        console.error("Admin data fetch failed:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // ================= SUMMARY =================
  const renderSummary = () => {
    if (loading) return <h4 className="text-center">Loading summary...</h4>;

    return (
      <div className="row text-center mb-4">
        <div className="col-md-2">
          <div className="card bg-primary text-white p-4">
            <h5>Total Players</h5>
            <h2>{totalPlayers}</h2>
          </div>
        </div>

        <div className="col-md-2">
          <div className="card bg-success text-white p-4">
            <h5>Total Teams</h5>
            <h2>{totalTeams}</h2>
          </div>
        </div>

        <div className="col-md-2">
          <div className="card bg-dark text-white p-4">
            <h5>Total Bookings</h5>
            <h2>{totalBookings}</h2>
          </div>
        </div>

        
      </div>
    );
  };

  // ================= PLAYERS =================
  const renderPlayers = () => {
    if (loading) return <h4 className="text-center">Loading players...</h4>;
    if (allPlayers.length === 0)
      return <p className="text-center">No players found.</p>;

    return (
      <div className="table-responsive">
        <table className="table table-hover">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Location</th>
            </tr>
          </thead>
          <tbody>
            {allPlayers.map((player) => (
              <tr key={player.id}>
                <td>{player.id}</td>
                <td>{player.name}</td>
                <td>{player.email}</td>
                <td>{player.role}</td>
                <td>{player.location}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // ================= TEAMS =================
  const renderTeams = () => {
    if (loading) return <h4 className="text-center">Loading teams...</h4>;
    if (allTeams.length === 0)
      return <p className="text-center">No teams found.</p>;

    return (
      <div className="table-responsive">
        <table className="table table-hover">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Team Name</th>
              <th>Contact</th>
              <th>Location</th>
              <th>Players Invited</th>
            </tr>
          </thead>
          <tbody>
            {allTeams.map((team) => (
              <tr key={team.id}>
                <td>{team.id}</td>
                <td>{team.team_name}</td>
                <td>{team.contact}</td>
                <td>{team.location}</td>
                <td>{team.players}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="container py-4">
      {/* Header + Logout */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Admin Dashboard</h2>
        <button className="btn btn-danger" onClick={onLogout}>
          Logout
        </button>
      </div>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        {[
          { id: "summary", label: "Summary" },
          { id: "players", label: "Players" },
          { id: "teams", label: "Teams" },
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

      {/* Tab content */}
      <div className="card border-top-0 rounded-top-0">
        <div className="card-body">
          {activeTab === "summary" && renderSummary()}
          {activeTab === "players" && renderPlayers()}
          {activeTab === "teams" && renderTeams()}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;