import React, { useState, useEffect } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { useNavigate } from "react-router-dom";

const BookingStep = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const [date, setDate] = useState(null);
  const [timeSlot, setTimeSlot] = useState("");
  const [needsPlayer, setNeedsPlayer] = useState(null);
  const [bookedSlots, setBookedSlots] = useState([]);

  const timeSlots = [
    "07:00 – 08:00 AM",
    "08:00 – 09:00 AM",
    "09:00 – 10:00 AM",
    "10:00 – 11:00 AM",
    "11:00 – 12:00 PM",
    "12:00 – 01:00 PM",
    "01:00 PM – 02:00 PM",
    "02:00 PM – 03:00 PM",
    "03:00 PM – 04:00 PM",
    "04:00 PM – 05:00 PM",
    "05:00 PM – 06:00 PM",
    "06:00 PM – 07:00 PM",
    "07:00 PM – 08:00 PM",
    "08:00 PM – 09:00 PM",
  ];

  const convertTo24Hour = (time12h) => {
    let [time, modifier] = time12h.split(" ");
    let [hours, minutes] = time.split(":").map(Number);

    if (modifier === "PM" && hours < 12) hours += 12;
    if (modifier === "AM" && hours === 12) hours = 0;

    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
      2,
      "0"
    )}:00`;
  };

  const getTimes = (slot) => {
    const [startPart, endPart] = slot.split("–").map((s) => s.trim());
    const [startTime, startMeridiem] = startPart.split(" ");
    const [endTime, endMeridiem] = endPart.split(" ");

    return {
      start: convertTo24Hour(`${startTime} ${startMeridiem}`),
      end: convertTo24Hour(`${endTime} ${endMeridiem}`),
    };
  };

  const isSlotBooked = (slot) => {
    const { start, end } = getTimes(slot);
    const key = `${start}-${end}`;
    return bookedSlots.includes(key);
  };

  const isPastSlotToday = (slot) => {
    if (!date) return false;

    const todayStr = new Date().toISOString().split("T")[0];
    const selectedStr = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    if (todayStr !== selectedStr) return false;

    const { start } = getTimes(slot);
    const slotTime = new Date(`${selectedStr}T${start}`);
    const now = new Date();

    return slotTime < now;
  };

  useEffect(() => {
    if (!date) return;

    const fetchBookedSlots = async () => {
      try {
        const localDateString = `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

        const res = await fetch(
          `http://localhost:5001/api/booked-slots/${localDateString}`
        );

        const data = await res.json();
        const slots = data.map((b) => `${b.start_time}-${b.end_time}`);
        setBookedSlots(slots);
        setTimeSlot("");
      } catch (err) {
        console.error("FETCH BOOKED SLOTS ERROR:", err);
        setBookedSlots([]);
      }
    };

    fetchBookedSlots();
  }, [date]);

  const handleNext = (e) => {
    e.preventDefault();

    if (!user) {
      alert("User not logged in!");
      navigate("/login");
      return;
    }

    if (!date || !timeSlot || needsPlayer === null) {
      alert("Please fill all required fields");
      return;
    }

    if (isSlotBooked(timeSlot) || isPastSlotToday(timeSlot)) {
      alert("This time slot is not available. Please select another.");
      return;
    }

    const localDateString = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    const { start, end } = getTimes(timeSlot);

    // ⚡ No POST request here. Only prepare bookingData
    const bookingData = {
      u_id: user.id,
      b_date: localDateString,
      start_time: start,
      end_time: end,
      timeSlot: timeSlot,
      needs_player: needsPlayer,
      selectedPlayers: [],
    };

    sessionStorage.setItem("bookingData", JSON.stringify(bookingData));

    if (needsPlayer) {
      navigate("/player-selection", { state: { bookingData } });
    } else {
      navigate("/confirmation", { state: { bookingData } });
    }
  };

  return (
    <form onSubmit={handleNext}>
      <h2 className="text-center mb-4">Futsal Booking and Recommendation</h2>

      <div className="mb-4">
        <h4 className="mb-3">Select Date</h4>
        <DatePicker
          selected={date}
          onChange={(d) => {
            setDate(d);
            setTimeSlot("");
          }}
          dateFormat="MM/dd/yyyy"
          className="form-control"
          placeholderText="mm/dd/yyyy"
          minDate={new Date()}
        />
      </div>

      <h4 className="mb-3">Select Time Slot</h4>
      <div className="row mb-4">
        {timeSlots.map((slot) => {
          const booked = isSlotBooked(slot);
          const pastToday = isPastSlotToday(slot);
          const disabled = booked || pastToday;

          return (
            <div key={slot} className="col-6 col-md-4 mb-3">
              <button
                type="button"
                disabled={disabled}
                className={`btn w-100 ${
                  disabled
                    ? "btn-secondary"
                    : timeSlot === slot
                    ? "btn-primary"
                    : "btn-outline-primary"
                }`}
                onClick={() => !disabled && setTimeSlot(slot)}
                style={{
                  height: "50px",
                  cursor: disabled ? "not-allowed" : "pointer",
                }}
              >
                {slot} {booked && "(Booked)"} {pastToday && "(Passed)"}
              </button>
            </div>
          );
        })}
      </div>

      <h4 className="mb-3">Do you need a player?</h4>
      <div className="d-flex justify-content-center gap-3 mb-4">
        <button
          type="button"
          className={`btn btn-lg ${
            needsPlayer === true ? "btn-primary" : "btn-outline-primary"
          }`}
          onClick={() => setNeedsPlayer(true)}
        >
          Yes
        </button>

        <button
          type="button"
          className={`btn btn-lg ${
            needsPlayer === false ? "btn-primary" : "btn-outline-primary"
          }`}
          onClick={() => setNeedsPlayer(false)}
        >
          No
        </button>
      </div>

      <div className="d-flex justify-content-center">
        <button
          type="submit"
          className="btn btn-primary btn-lg px-5"
          disabled={!date || !timeSlot || needsPlayer === null}
        >
          Next
        </button>
      </div>
    </form>
  );
};

export default BookingStep;