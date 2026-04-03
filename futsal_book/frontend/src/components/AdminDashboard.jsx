import React, { useEffect, useState } from "react";
import axios from "axios";

const AdminDashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState("summary");
  const [loading, setLoading] = useState(true);

  const [totalPlayers, setTotalPlayers] = useState(0);
  const [totalTeams, setTotalTeams] = useState(0);
  const [totalBookings, setTotalBookings] = useState(0);

  const [allPlayers, setAllPlayers] = useState([]);
  const [allTeams, setAllTeams] = useState([]);
  const [allBookings, setAllBookings] = useState([]);

  // ================= TIME FORMAT =================
  const formatTime = (time) => {
    if (!time) return "";
    return new Date(`1970-01-01T${time}`)
      .toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true })
      .toLowerCase();
  };

  // ================= DATE FORMAT =================
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const today = new Date();
    const d1 = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const d2 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffDays = (d1 - d2) / (1000 * 60 * 60 * 24);

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Tomorrow";
    if (diffDays === -1) return "Yesterday";

    return date.toLocaleDateString("en-US", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // ================= STATUS FIX =================
  const applyStatus = (bookingList) => {
    const now = new Date();
    return bookingList.map((b) => {
      const endTime = b.end_time?.length === 5 ? b.end_time + ":00" : b.end_time;
      const bookingEnd = new Date(`${b.b_date}T${endTime}`);
      let status = b.status || "upcoming";
      if (status !== "cancelled" && bookingEnd < now) status = "completed";
      return { ...b, status };
    });
  };

  // ================= FETCH DATA =================
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Summary
      const summaryRes = await axios.get("http://localhost:5001/api/admin/summary");
      setTotalPlayers(summaryRes.data.total_players || 0);
      setTotalTeams(summaryRes.data.total_teams || 0);
      setTotalBookings(summaryRes.data.total_bookings || 0);

      // Players
      const usersRes = await axios.get("http://localhost:5001/api/users");
      setAllPlayers(usersRes.data.filter((u) => u.role === "player"));

      // Teams
      const teamsRes = await axios.get("http://localhost:5001/api/teams");
      setAllTeams(teamsRes.data || []);

      // Bookings
      const bookingsRes = await axios.get("http://localhost:5001/api/admin/bookings");
      setAllBookings(applyStatus(bookingsRes.data || []));

      setLoading(false);
    } catch (error) {
      console.error("Error fetching admin data", error);
      setLoading(false);
    }
  };

  // ================= AUTO STATUS UPDATE =================
  useEffect(() => {
    const interval = setInterval(() => {
      setAllBookings((prev) => applyStatus(prev));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // ================= BOOKINGS TABLE =================
  const renderBookings = () => {
    if (allBookings.length === 0) return <p className="text-center">No bookings found.</p>;

    return (
      <div className="table-responsive">
        <table className="table table-hover">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Team</th>
              <th>Date</th>
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {allBookings.map((b) => {
              const date = formatDate(b.b_date);
              const start = formatTime(b.start_time);
              const end = formatTime(b.end_time);
              return (
                <tr key={b.b_id}>
                  <td>{b.b_id}</td>
                  <td>{b.team_name}</td>
                  <td>
                    {date}
                    {date === "Today" && <span className="badge bg-success ms-2">Today</span>}
                  </td>
                  <td>{start}</td>
                  <td>{end}</td>
                  <td>
                    <span
                      className={`badge ${
                        b.status === "completed"
                          ? "bg-success"
                          : b.status === "cancelled"
                          ? "bg-danger"
                          : "bg-primary"
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  // ================= PLAYERS TABLE =================
  const renderPlayers = () => {
    if (allPlayers.length === 0) return <p className="text-center">No players found.</p>;

    return (
      <div className="table-responsive">
        <table className="table table-hover">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Location</th>
            </tr>
          </thead>
          <tbody>
            {allPlayers.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.name}</td>
                <td>{p.email}</td>
                <td>{p.location}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // ================= TEAMS TABLE =================
  const renderTeams = () => {
    if (allTeams.length === 0) return <p className="text-center">No teams found.</p>;

    return (
      <div className="table-responsive">
        <table className="table table-hover">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Team Name</th>
              <th>Contact</th>
              <th>Location</th>
              <th>Players</th>
            </tr>
          </thead>
          <tbody>
            {allTeams.map((t) => (
              <tr key={t.id}>
                <td>{t.id}</td>
                <td>{t.team_name}</td>
                <td>{t.contact}</td>
                <td>{t.location}</td>
                <td>{t.players}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // ================= UI =================
  return (
    <div>
      <div className="bg-primary text-white py-4 mb-4">
        <div className="container d-flex justify-content-between">
          <h2>Admin Dashboard</h2>
          <button className="btn btn-light" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="container">
        <div className="mb-4 text-center">
          {["summary", "players", "teams", "bookings"].map((tab) => (
            <button
              key={tab}
              className={`btn me-2 ${activeTab === tab ? "btn-primary" : "btn-outline-primary"}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="card shadow">
          <div className="card-body">
            {loading ? (
              <h4 className="text-center">Loading...</h4>
            ) : (
              <>
                {activeTab === "summary" && (
                  <div className="row text-center">
                    <div className="col-md-4">
                      <h5>Total Players</h5>
                      <h2>{totalPlayers}</h2>
                    </div>
                    <div className="col-md-4">
                      <h5>Total Teams</h5>
                      <h2>{totalTeams}</h2>
                    </div>
                    <div className="col-md-4">
                      <h5>Total Bookings</h5>
                      <h2>{totalBookings}</h2>
                    </div>
                  </div>
                )}
                {activeTab === "players" && renderPlayers()}
                {activeTab === "teams" && renderTeams()}
                {activeTab === "bookings" && renderBookings()}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;