// components/BookingFlow.js
import React, { useState } from "react";
import BookingStep from "./BookingStep";
import PlayerSelection from "./PlayerSelection";
import Confirmation from "./Confirmation";

const BookingFlow = () => {
  const [currentStep, setCurrentStep] = useState("booking");
  const [bookingData, setBookingData] = useState({
    date: "",
    timeSlot: "",
    needsPlayer: null,
    selectedPlayers: [],
  });

  const steps = [
    { id: "booking", label: "Booking" },
    { id: "player", label: "Player" },
    { id: "confirm", label: "Confirm" },
  ];

  const handleBookingSubmit = (data) => {
    setBookingData({ ...bookingData, ...data });
    if (data.needsPlayer === true) {
      setCurrentStep("player");
    } else if (data.needsPlayer === false) {
      setCurrentStep("confirm");
    }
  };

  const handlePlayerSelect = (players) => {
    setBookingData({ ...bookingData, selectedPlayers: players });
    setCurrentStep("confirm");
  };

  const handleConfirm = () => {
    console.log("Final booking data:", bookingData);
    alert("Booking confirmed successfully!");
    // Reset or redirect
    setCurrentStep("booking");
    setBookingData({
      date: "",
      timeSlot: "",
      needsPlayer: null,
      selectedPlayers: [],
    });
  };

  const renderStep = () => {
    switch (currentStep) {
      case "booking":
        return (
          <BookingStep
            onSubmit={handleBookingSubmit}
            initialData={bookingData}
          />
        );
      case "player":
        return (
          <PlayerSelection
            onSelect={handlePlayerSelect}
            bookingData={bookingData}
          />
        );
      case "confirm":
        return (
          <Confirmation
            bookingData={bookingData}
            onConfirm={handleConfirm}
            onBack={() => setCurrentStep("player")}
          />
        );
      default:
        return <BookingStep onSubmit={handleBookingSubmit} />;
    }
  };

  return (
    <div className="booking-flow">
      {/* Header */}
      <div className="text-center mb-5">
        <h1 className="display-4 text-primary fw-bold">
          Futsal Booking and Recommendation
        </h1>
      </div>

      {/* Progress Steps */}
      <div className="row justify-content-center mb-5">
        <div className="col-md-8">
          <div className="d-flex justify-content-between align-items-center position-relative">
            <div
              className="progress position-absolute w-100"
              style={{ height: "4px", top: "15px", zIndex: 0 }}
            >
              <div
                className="progress-bar bg-primary"
                style={{
                  width:
                    currentStep === "booking"
                      ? "0%"
                      : currentStep === "player"
                      ? "50%"
                      : "100%",
                }}
              ></div>
            </div>

            {steps.map((step, index) => (
              <div
                key={step.id}
                className="text-center position-relative"
                style={{ zIndex: 1 }}
              >
                <div
                  className={`rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2 
                    ${
                      currentStep === step.id
                        ? "bg-primary text-white"
                        : steps.findIndex((s) => s.id === currentStep) > index
                        ? "bg-success text-white"
                        : "bg-light text-muted"
                    }`}
                  style={{ width: "40px", height: "40px" }}
                >
                  {steps.findIndex((s) => s.id === currentStep) > index ? (
                    <i className="bi bi-check-lg"></i>
                  ) : (
                    <span className="fw-bold">{index + 1}</span>
                  )}
                </div>
                <span
                  className={`fw-bold ${
                    currentStep === step.id ? "text-primary" : "text-muted"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Current Step Content */}
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card shadow-lg border-0">
            <div className="card-body p-4 p-md-5">{renderStep()}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingFlow;
