
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";

function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [hasRegistration, setHasRegistration] = useState(false);
  const [availableSeats, setAvailableSeats] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const response = await API.get(`/events/${id}`);
        setEvent(response.data.event || response.data);
        setAvailableSeats(response.data.availableSeats ?? null);
        if (user?.role === "student") {
          const registrationsResponse = await API.get("/registrations/my");
          setHasRegistration(
            (registrationsResponse.data.registrations || []).some(
              (registration) =>
                registration.event?._id === id && registration.status === "registered"
            )
          );
        }
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load event details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id, user?.role]);

  const handleRegister = async () => {
    setRegistering(true);
    setMessage("");
    setError("");

    try {
      const response = await API.post(`/events/${id}/register`);
      setMessage(
        response.data.message || "Registration successful!"
      );
      setHasRegistration(true);
      setAvailableSeats((seats) => seats === null ? seats : Math.max(0, seats - 1));
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed."
      );
    } finally {
      setRegistering(false);
    }
  };

  if (loading) return <p className="page-message">Loading event...</p>;

  if (!event) {
    return (
      <div className="page-message">
        <h2>Event not found</h2>
        {error && <p>{error}</p>}
        <button onClick={() => navigate("/events")}>
          Back to Events
        </button>
      </div>
    );
  }

  return (
    <div className="event-details-page">
      <div className="event-details-card">
        <span className="event-category">{event.category}</span>

        <h1>{event.title}</h1>

        <p className="event-description">{event.description}</p>

        <div className="details-list">
          <p><strong>Venue:</strong> {event.venue}</p>

          <p>
            <strong>Event Date:</strong>{" "}
            {new Date(event.date).toLocaleString("en-IN")}
          </p>

          <p>
            <strong>Registration Deadline:</strong>{" "}
            {new Date(event.registrationDeadline).toLocaleString("en-IN")}
          </p>

          <p><strong>Maximum Capacity:</strong> {event.maxCapacity}</p>
          {availableSeats !== null && (
            <p><strong>Available Seats:</strong> {availableSeats}</p>
          )}

          <p><strong>Status:</strong> {event.status}</p>
        </div>

        {message && <div className="success-message">{message}</div>}
        {error && <div className="error-message">{error}</div>}

        {user?.role === "student" && <button
          className="register-btn"
          onClick={handleRegister}
          disabled={
            registering ||
            hasRegistration ||
            event.status === "cancelled" ||
            availableSeats === 0 ||
            new Date(event.date) <= new Date() ||
            new Date(event.registrationDeadline) <= new Date()
          }
        >
          {registering
            ? "Registering..."
            : hasRegistration
              ? "Already Registered"
              : availableSeats === 0
                ? "Event Full"
                : "Register for Event"}
        </button>}

        <button
          className="back-btn"
          onClick={() => navigate("/events")}
        >
          Back to Events
        </button>
      </div>
    </div>
  );
}

export default EventDetails;
