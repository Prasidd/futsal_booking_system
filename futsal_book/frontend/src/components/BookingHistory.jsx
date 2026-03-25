// components/BookingHistory.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";

const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [replacements, setReplacements] = useState({});

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const u_id = user.id || user.u_id;
  const role = user.role || "";

  // ================= STATUS CALCULATOR + SORTING =================
  const applyStatus = (bookingList) => {
    const now = new Date();

    const updated = bookingList.map((b) => {
      const endTime = b.end_time.length === 5 ? b.end_time + ":00" : b.end_time;
      const bookingEnd = new Date(`${b.b_date}T${endTime}`);

      let status = b.status || "upcoming";
      if (status !== "cancelled" && bookingEnd < now) status = "completed";

      const hasRejection =
        b.invited_players &&
        b.invited_players.some((p) => p.invitation_status === "rejected");

      return { ...b, status, hasRejection };
    });

    updated.sort((a, b) => {
      const dateA = new Date(`${a.b_date}T${a.start_time}`);
      const dateB = new Date(`${b.b_date}T${b.start_time}`);
      return dateA - dateB;
    });

    return updated;
  };

  // ================= CAN INVITE LIMIT CHECK =================
  const canInviteReplacement = (booking) => {
    if (!booking.invited_players) return false;

    const rejected = booking.invited_players.filter(
      (p) => p.invitation_status === "rejected"
    ).length;

    const invited = booking.invited_players.filter(
      (p) =>
        p.invitation_status === "pending" ||
        p.invitation_status === "accepted"
    ).length;

    return invited < rejected;
  };

  // ================= FETCH REPLACEMENTS =================
  const fetchReplacements = async (booking) => {
    try {
      const res = await axios.get(
        `http://localhost:5001/api/recommendations/${u_id}`,
        {
          params: {
            b_date: booking.b_date,
            start_time: booking.start_time,
          },
        }
      );

      setReplacements((prev) => ({
        ...prev,
        [booking.b_id]: res.data.slice(0, 3),
      }));
    } catch (err) {
      console.error("Replacement fetch error:", err);
    }
  };

  // ================= INVITE REPLACEMENT =================
  const handleInvite = async (booking, player) => {
    try {
      await axios.post("http://localhost:5001/api/invite-replacement", {
        b_id: booking.b_id,
        player_id: player.id,
        position: player.position,
      });

      alert("Player invited successfully!");
      window.updateBookings();
    } catch (err) {
      console.error("Invite error:", err);
      alert(err.response?.data?.message || "Failed to invite player");
    }
  };

  // ================= FETCH BOOKINGS =================
  useEffect(() => {
    const fetchBookings = async () => {
      if (!u_id) return;

      try {
        setLoading(true);

        const endpoint =
          role === "player"
            ? `http://localhost:5001/api/player-history/${u_id}`
            : `http://localhost:5001/api/bookings?u_id=${u_id}`;

        const res = await axios.get(endpoint);
        let data = res.data || [];

        // Transform player history
        if (role === "player") {
          data = data.map((b) => ({
            b_id: b.id,
            b_date: b.b_date,
            start_time: b.start_time,
            end_time: b.end_time,
            status: b.status,
            invited_players: [
              {
                name: b.team_name,
                contact: b.team_contact || "",
                position_needed: b.position_needed || "",
                skill: null,
                invitation_status: "accepted",
              },
            ],
            hasRejection: false,
          }));
        }

        const updated = applyStatus(data);
        setBookings(updated);

        // Load replacements if rejection exists
        updated.forEach((b) => {
          if (b.hasRejection && b.status === "upcoming") {
            fetchReplacements(b);
          }
        });
      } catch (err) {
        console.error("Error fetching bookings:", err);
        setBookings([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
    window.updateBookings = fetchBookings;
  }, [u_id, role]);

  // ================= AUTO UPDATE STATUS =================
  useEffect(() => {
    const interval = setInterval(() => {
      setBookings((prev) => applyStatus(prev));
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // ================= CANCEL =================
  const handleCancel = async (b_id) => {
    const ok = window.confirm("Are you sure you want to cancel this booking?");
    if (!ok) return;

    try {
      await axios.put(`http://localhost:5001/api/bookings/${b_id}/cancel`);
      window.updateBookings();
    } catch (err) {
      console.error("Cancel booking error:", err);
      alert("Failed to cancel booking");
    }
  };

  // ================= FILTERED =================
  const filteredBookings =
    filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  // ================= HELPERS =================
  const getStatusBadge = (status) => {
    const badges = {
      completed: "success",
      upcoming: "primary",
      cancelled: "danger",
    };
    return (
      <span className={`badge bg-${badges[status] || "secondary"}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getSkillLabel = (skill) => {
    if (skill === null || skill === undefined) return "N/A";
    if (skill <= 0.4) return "Beginner";
    if (skill <= 0.7) return "Intermediate";
    return "Advanced";
  };

  if (loading) return <h3 className="text-center py-5">Loading bookings...</h3>;

  // ================= UI =================
  return (
    <div className="container py-5">
      <h2 className="mb-4">Booking History</h2>

      <div className="d-flex gap-2 mb-4">
        {["all", "upcoming", "completed", "cancelled"].map((f) => (
          <button
            key={f}
            className={`btn ${
              filter === f ? "btn-primary" : "btn-outline-primary"
            }`}
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="card shadow">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>Date & Time</th>
                <th>Players Invited</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((booking) => (
                <tr key={booking.b_id}>
                  <td>
                    <div className="fw-bold">{booking.b_date}</div>
                    <div className="text-muted small">
                      {booking.start_time} – {booking.end_time}
                    </div>
                  </td>

                  <td>
                    {booking.invited_players &&
                    booking.invited_players.length > 0 ? (
                      <>
                        {booking.invited_players.map((p, idx) => (
                          <div key={idx} className="small">
                            {p.name} ({p.contact}) - {p.position_needed} | Skill:{" "}
                            {getSkillLabel(p.skill)} [
                            {p.invitation_status === "rejected"
                              ? "Rejected ❌"
                              : p.invitation_status}
                            ]
                          </div>
                        ))}

                        {booking.hasRejection && (
                          <div className="text-danger small mt-1">
                            ⚠️ A player rejected this invitation
                          </div>
                        )}

                        {/* Replacement Suggestions */}
                        {replacements[booking.b_id] &&
                          role !== "player" &&
                          booking.status === "upcoming" &&
                          booking.hasRejection && (
                            <div className="mt-2">
                              <div className="small fw-bold text-primary">
                                Suggested Replacement Players:
                              </div>

                              {replacements[booking.b_id].map((rp) => (
                                <div
                                  key={rp.id}
                                  className="small d-flex justify-content-between align-items-center"
                                >
                                  <span>
                                    {rp.name} - {rp.position} | Skill:{" "}
                                    {getSkillLabel(rp.skill)}
                                  </span>

                                  <button
                                    className="btn btn-sm btn-outline-success"
                                    disabled={
                                      booking.status !== "upcoming" ||
                                      !canInviteReplacement(booking)
                                    }
                                    onClick={() => handleInvite(booking, rp)}
                                  >
                                    Invite
                                  </button>
                                </div>
                              ))}

                              {!canInviteReplacement(booking) && (
                                <div className="text-muted small">
                                  Replacement invite limit reached
                                </div>
                              )}
                            </div>
                          )}
                      </>
                    ) : (
                      <span className="text-muted">No invitations</span>
                    )}
                  </td>

                  <td>{getStatusBadge(booking.status)}</td>

                  <td>
                    <div className="d-flex gap-2">
                      <button className="btn btn-sm btn-outline-primary">
                        View
                      </button>
                      {booking.status === "upcoming" && role !== "player" && (
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleCancel(booking.b_id)}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredBookings.length === 0 && (
            <div className="text-center py-5">
              <h5>No bookings found</h5>
              <p className="text-muted">
                You don't have any {filter} bookings.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingHistory;