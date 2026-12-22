
import { useEffect, useState } from "react";
import API from "../services/api";

function MyRegistrations() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchRegistrations = async () => {
    try {
      const response = await API.get("/registrations/my");
      setRegistrations(response.data.registrations || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load registrations."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const handleCancel = async (registrationId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this registration?"
    );

    if (!confirmed) return;

    try {
      const response = await API.delete(
        `/registrations/${registrationId}`
      );

      setMessage(response.data.message || "Registration cancelled.");
      await fetchRegistrations();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to cancel registration."
      );
    }
  };

  if (loading) {
    return <p className="page-message">Loading registrations...</p>;
  }

  return (
    <div className="my-registrations-page">
      <div className="registrations-header">
        <h1>My Registrations</h1>
        <p>Manage all your college event registrations.</p>
      </div>

      <div className="registrations-container">
        {message && <div className="success-message">{message}</div>}
        {error && <div className="error-message">{error}</div>}

        {registrations.length === 0 ? (
          <div className="empty-registrations">
            <h2>No registrations yet</h2>
            <p>You have not registered for any events.</p>
          </div>
        ) : (
          <div className="registrations-grid">
            {registrations.map((registration) => {
              const event = registration.event;

              if (!event) return null;

              return (
                <div className="registration-card" key={registration._id}>
                  <span className={`registration-status ${registration.status}`}>
                    {registration.status}
                  </span>

                  <h3>{event.title}</h3>

                  <p>{event.description}</p>

                  <div className="registration-info">
                    <span>📍 {event.venue}</span>
                    <span>
                      📅 {new Date(event.date).toLocaleDateString("en-IN")}
                    </span>
                  </div>

                  {registration.status === "registered" &&
                    new Date(event.date) > new Date() && (
                    <button
                      className="cancel-registration-btn"
                      onClick={() => handleCancel(registration._id)}
                    >
                      Cancel Registration
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyRegistrations;
