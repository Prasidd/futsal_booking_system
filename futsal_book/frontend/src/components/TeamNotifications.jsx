import React, { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "./Navbar";

const TeamNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const teamId = user.id || user.u_id;

  const fetchNotifications = async () => {
    if (!teamId) return;

    try {
      const res = await axios.get(
        `http://localhost:5001/api/team-invitations/${teamId}`
      );

      const data = Array.isArray(res.data) ? res.data : [];

      // keep only accepted/rejected
      const filtered = data.filter(
        (i) =>
          i.invitation_status === "accepted" ||
          i.invitation_status === "rejected"
      );

      // newest first
      filtered.sort(
        (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
      );

      setNotifications(filtered);
    } catch (err) {
      console.error(err);
      setNotifications([]);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [teamId]);

  const getBadge = (status) => {
    if (status === "accepted")
      return <span className="badge bg-success">Accepted</span>;
    if (status === "rejected")
      return <span className="badge bg-danger">Rejected</span>;
  };

  return (
    <>
      <Navbar />

      <div className="container py-5">
        <h3 className="mb-4">Player Notifications</h3>

        <div className="card shadow">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>Player</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Message</th>
                </tr>
              </thead>

              <tbody>
                {notifications.map((n) => (
                  <tr key={n.invite_id}>
                    <td>{n.player_name}</td>
                    <td>{n.b_date}</td>
                    <td>
                      {n.start_time} – {n.end_time}
                    </td>
                    <td>{getBadge(n.invitation_status)}</td>
                    <td>
                      Player <strong>{n.player_name}</strong>{" "}
                      {n.invitation_status === "accepted"
                        ? "accepted"
                        : "rejected"}{" "}
                      booking
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {notifications.length === 0 && (
              <div className="text-center py-5">
                <h5>No notifications yet</h5>
                <p className="text-muted">
                  Player responses will appear here.
                </p>
              </div>
            )}

          </div>
        </div>
      </div>
    </>
  );
};

export default TeamNotifications;
