// src/components/AdminDashboard.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("summary");
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalTeams, setTotalTeams] = useState(0);
  const [allUsers, setAllUsers] = useState([]);
  const [allTeams, setAllTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Total users
        const usersRes = await axios.get("http://localhost:5001/api/users");
        setAllUsers(usersRes.data || []);
        setTotalUsers(usersRes.data?.length || 0);

        // Total teams
        const teamsRes = await axios.get("http://localhost:5001/api/teams");
        setAllTeams(teamsRes.data || []);
        setTotalTeams(teamsRes.data?.length || 0);
      } catch (err) {
        console.error("Admin data fetch failed:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // ====================== Render Tabs ======================
  const renderSummary = () => {
    if (loading) return <h4 className="text-center">Loading summary...</h4>;

    return (
      <div className="row text-center mb-4">
        <div className="col-md-6">
          <div className="card bg-primary text-white p-4">
            <h5>Total Users</h5>
            <h2>{totalUsers}</h2>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card bg-success text-white p-4">
            <h5>Total Teams</h5>
            <h2>{totalTeams}</h2>
          </div>
        </div>
      </div>
    );
  };

  const renderUsers = () => {
    if (loading) return <h4 className="text-center">Loading users...</h4>;
    if (allUsers.length === 0)
      return <p className="text-center">No users found.</p>;

    return (
      <div className="table-responsive">
        <table className="table table-hover">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
            </tr>
          </thead>
          <tbody>
            {allUsers.map((user) => (
              <tr key={user.id}>
                <td>{user.id}</td>
                <td>{user.name}</td>
                <td>{user.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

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
              <th>Captain</th>
              <th>Players</th>
            </tr>
          </thead>
          <tbody>
            {allTeams.map((team) => (
              <tr key={team.id}>
                <td>{team.id}</td>
                <td>{team.team_name}</td>
                <td>{team.captain_name}</td>
                <td>{team.players?.length || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="container py-4">
      <h2 className="mb-4">Admin Dashboard</h2>

      <ul className="nav nav-tabs mb-4">
        {[
          { id: "summary", label: "Summary" },
          { id: "users", label: "Users" },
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

      <div className="card border-top-0 rounded-top-0">
        <div className="card-body">
          {activeTab === "summary" && renderSummary()}
          {activeTab === "users" && renderUsers()}
          {activeTab === "teams" && renderTeams()}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;