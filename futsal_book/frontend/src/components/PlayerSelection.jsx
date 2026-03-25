// PlayerSelection.jsx
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "./Navbar";

const PlayerSelection = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const bookingData = location.state?.bookingData;

  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [positionFilter, setPositionFilter] = useState("all");
  const [skillFilter, setSkillFilter] = useState("all");

  const [isRecommendation, setIsRecommendation] = useState(false);
  const [hasTeamPreference, setHasTeamPreference] = useState(false);
  const [cachedRecommendation, setCachedRecommendation] = useState(null);

  const teamId = bookingData?.u_id;

  // ================= FETCH PLAYERS / TEAM PREFERENCE =================
  useEffect(() => {
    const fetchPlayers = async () => {
      if (!teamId) return;

      setLoading(true);
      try {
        // 1️⃣ Check if team has previous booking preference
        const prefRes = await fetch(
          `http://localhost:5001/api/team/${teamId}/has-preference`
        );
        const prefData = await prefRes.json();
        setHasTeamPreference(prefData.hasPreference);

        // 2️⃣ Fetch initial players
        const playersRes = await fetch("http://localhost:5001/api/players");
        const data = await playersRes.json();
        setPlayers(data);
        setIsRecommendation(false);
      } catch (err) {
        console.error("Failed to load players", err);
        alert("Failed to load players from server");
      } finally {
        setLoading(false);
      }
    };

    fetchPlayers();
  }, [teamId]);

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

  const positions = ["all", "striker", "midfielder", "defender", "goalkeeper"];
  const skills = ["all", "beginner", "intermediate", "advanced"];

  const getSkillLevel = (skill) => {
    if (skill >= 0.8) return "advanced";
    if (skill >= 0.6) return "intermediate";
    return "beginner";
  };

  // ================= GET SLOT KEY FROM BOOKING =================
  const getSlotKey = () => {
    if (!bookingData?.timeSlot) return "morning";

    const startPart = bookingData.timeSlot.split("–")[0].trim(); // e.g., "07:00 AM"
    let [time, meridiem] = startPart.split(" ");
    let [hour] = time.split(":").map(Number);

    if (meridiem === "PM" && hour < 12) hour += 12;
    if (meridiem === "AM" && hour === 12) hour = 0;

    // Morning: 7-11, Afternoon: 12-15, Evening: 16+
    if (hour >= 7 && hour < 12) return "morning";
    if (hour >= 12 && hour < 16) return "afternoon";
    return "evening";
  };

  const currentSlot = getSlotKey();

  // ================= FILTER PLAYERS =================
  const filteredPlayers = isRecommendation
    ? cachedRecommendation || players // Show recommended list if exists, else fallback to players
    : players.filter((player) => {
        // Position filter
        if (positionFilter !== "all" && player.position !== positionFilter)
          return false;

        // Skill filter
        if (skillFilter !== "all" && getSkillLevel(player.skill) !== skillFilter)
          return false;

        // Availability filter based on booking slot
        if (currentSlot === "morning" && !player.avail_morning) return false;
        if (currentSlot === "afternoon" && !player.avail_afternoon) return false;
        if (currentSlot === "evening" && !player.avail_evening) return false;

        return true;
      });

  const togglePlayer = (id) => {
    setSelectedPlayers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // ================= CONTINUE =================
  const handleContinue = () => {
    const selectedPlayersData = players.filter((p) =>
      selectedPlayers.includes(p.id)
    );

    navigate("/confirmation", {
      state: {
        bookingData: {
          ...bookingData,
          needs_players: 1,
          selectedPlayers: selectedPlayersData,
        },
      },
    });
  };

  // ================= SHOW RECOMMENDATIONS =================
  const handleShowRecommendation = async () => {
  if (!teamId) return;

  // If we already cached it in frontend, just use it
  if (cachedRecommendation) {
    setIsRecommendation(true);
    return;
  }

  setLoading(true);
  try {
    // Include booking date and slot in the request
    const res = await fetch(
      `http://localhost:5001/api/recommendations/${teamId}?date=${bookingData.b_date}&slot=${bookingData.timeSlot}`
    );
    const data = await res.json();

    if (!data || data.length === 0) {
      alert("No recommendations found for this booking.");
      setCachedRecommendation([]);
      setPlayers([]);
    } else {
      // Cache the recommendation
      setCachedRecommendation(data);
      setPlayers(data);
    }

    setIsRecommendation(true);
  } catch (err) {
    console.error("Failed to fetch recommendations", err);
    alert("Failed to fetch recommended players");
  } finally {
    setLoading(false);
  }
};

  // ================= SHOW FILTER =================
  const handleShowFilter = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5001/api/players");
      const data = await res.json();
      setPlayers(data);
      setIsRecommendation(false);
    } catch (err) {
      console.error("Failed to fetch players", err);
      alert("Failed to fetch players");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="text-center mt-5">
          <h5>Loading players...</h5>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <h1 className="display-4 text-primary fw-bold text-center">
        Futsal Booking and Recommendation
      </h1>

      <div className="booking-flow mt-4">
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-6">
            <div className="card shadow-lg border-0">
              <div className="card-body p-4 p-md-5">
                <h3 className="text-center mb-3">Select Players</h3>
                <p className="text-center text-muted mb-4">
                  Booking for: {bookingData.date} at {bookingData.timeSlot}
                </p>

                {/* ================= RECOMMENDATION / FILTER TOGGLE ================= */}
                {hasTeamPreference && (
                  <div className="d-flex justify-content-center gap-3 mb-4">
                    <button
                      type="button"
                      className={`btn btn-lg ${
                        isRecommendation ? "btn-primary" : "btn-outline-primary"
                      }`}
                      onClick={handleShowRecommendation}
                    >
                      Recommended
                    </button>
                    <button
                      type="button"
                      className={`btn btn-lg ${
                        !isRecommendation
                          ? "btn-primary"
                          : "btn-outline-primary"
                      }`}
                      onClick={handleShowFilter}
                    >
                      Filter
                    </button>
                  </div>
                )}

                {/* ================= FILTERS ================= */}
                {!isRecommendation && (
                  <div className="row mb-4">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Position</label>
                      <div className="d-flex flex-wrap gap-2">
                        {positions.map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            className={`btn btn-sm ${
                              positionFilter === pos
                                ? "btn-primary"
                                : "btn-outline-primary"
                            }`}
                            onClick={() => setPositionFilter(pos)}
                          >
                            {pos}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Skill</label>
                      <div className="d-flex flex-wrap gap-2">
                        {skills.map((skill) => (
                          <button
                            key={skill}
                            type="button"
                            className={`btn btn-sm ${
                              skillFilter === skill
                                ? "btn-primary"
                                : "btn-outline-primary"
                            }`}
                            onClick={() => setSkillFilter(skill)}
                          >
                            {skill}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ================= PLAYERS LIST ================= */}
                <div className="row g-3 mb-4">
                  {filteredPlayers.length === 0 && (
                    <p className="text-center text-muted">No players found.</p>
                  )}

                  {filteredPlayers.map((player) => {
                    const skillLevel = getSkillLevel(player.skill);
                    return (
                      <div key={player.id} className="col-12">
                        <div className="d-flex justify-content-between align-items-center border rounded p-3 shadow-sm hover-shadow">
                          <div>
                            <h6 className="mb-1">{player.name}</h6>
                            <small className="text-muted">
                              {player.position} • {player.location}
                            </small>
                            <div className="mt-1">
                              <span
                                className={`badge ${
                                  skillLevel === "advanced"
                                    ? "bg-success"
                                    : skillLevel === "intermediate"
                                    ? "bg-warning"
                                    : "bg-secondary"
                                } text-white`}
                              >
                                {skillLevel.toUpperCase()}
                              </span>
                            </div>
                          </div>
                          <button
                            className={`btn btn-sm ${
                              selectedPlayers.includes(player.id)
                                ? "btn-primary"
                                : "btn-outline-primary"
                            }`}
                            onClick={() => togglePlayer(player.id)}
                          >
                            {selectedPlayers.includes(player.id)
                              ? "Selected"
                              : "Select"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ================= CONTINUE BUTTON ================= */}
                <button
                  className="btn btn-primary w-100"
                  disabled={selectedPlayers.length === 0}
                  onClick={handleContinue}
                >
                  Continue ({selectedPlayers.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PlayerSelection;