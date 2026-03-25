import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "./Navbar";

const Confirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const bookingData = location.state?.bookingData;

  if (!bookingData) {
    return (
      <>
        <Navbar />
        <div className="container mt-5 text-center">
          <h5>No booking data found.</h5>
          <button
            className="btn btn-primary mt-3"
            onClick={() => navigate("/team/booking")}
          >
            Go Back
          </button>
        </div>
      </>
    );
  }

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const options = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    return new Date(dateString).toLocaleDateString("en-US", options);
  };

  const handleConfirm = async () => {
    try {
      const payload = {
        u_id: bookingData.u_id,
        b_date: bookingData.b_date,   // FIXED
        start_time: bookingData.start_time,
        end_time: bookingData.end_time,
        needs_players: bookingData.needs_players, // FIXED
        num_players: bookingData.selectedPlayers?.length || 0,
        players: bookingData.selectedPlayers || [],
      };

      console.log("Sending booking payload:", payload);

      const response = await fetch("http://localhost:5001/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log("Response from server:", data);

      if (!response.ok) throw new Error(data.error || "Booking failed");

      alert(`Booking successful! Reference: ${data.b_reference}`); // FIXED
      navigate("/team/booking");
    } catch (err) {
      console.error("Booking error:", err);
      alert("Booking failed: " + err.message);
    }
  };

  return (
    <>
      <Navbar />
      <div className="container my-5">
        <h2 className="text-center mb-4">Confirm Booking</h2>

        <div className="card mb-4 border-primary">
          <div className="card-header bg-primary text-white">
            <h5 className="mb-0">Booking Summary</h5>
          </div>
          <div className="card-body">
            <div className="row">
              <div className="col-md-6">
                <h6>Date & Time</h6>
                <p>{formatDate(bookingData.b_date)}</p>
                <p>{bookingData.timeSlot}</p>
              </div>
              <div className="col-md-6">
                <h6>Players</h6>
                {bookingData.needs_players ? (
                  bookingData.selectedPlayers?.length > 0 ? (
                    <ul>
                      {bookingData.selectedPlayers.map((p) => (
                        <li key={p.id}>
                          {p.name} ({p.position})
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>No players selected</p>
                  )
                ) : (
                  <p>No players needed</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex justify-content-between">
          {bookingData.needs_players && (
            <button
              className="btn btn-outline-secondary"
              onClick={() => navigate(-1)}
            >
              Back
            </button>
          )}
          <button className="btn btn-success" onClick={handleConfirm}>
            Confirm Booking
          </button>
        </div>
      </div>
    </>
  );
};

export default Confirmation;