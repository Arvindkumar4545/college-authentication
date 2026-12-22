
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";

function Dashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [organizerAssignments, setOrganizerAssignments] = useState({});

  const [stats, setStats] = useState({
    totalEvents: 0,
    totalRegistrations: 0,
    totalSeats: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchDashboard = async () => {
    try {
      setError("");

      // Fetch organizer's own events (admin gets all events)
      const response = await API.get("/events/my");
      const allEvents = response.data.events || [];

      setEvents(allEvents);
      setOrganizerAssignments(Object.fromEntries(
        allEvents.map((event) => [
          event._id,
          (event.authorizedOrganizers || []).map((organizer) =>
            typeof organizer === "string" ? organizer : organizer._id
          )
        ])
      ));

      // Fetch registrations for each event
      const registrationResponses = await Promise.all(
        allEvents.map((event) =>
          API.get(`/events/${event._id}/registrations`)
        )
      );

      const totalRegistrations = registrationResponses.reduce(
        (total, item) =>
          total + (item.data.totalRegistrations || 0),
        0
      );

      const totalSeats = registrationResponses.reduce(
        (total, item) =>
          total + (item.data.availableSeats || 0),
        0
      );

      setStats({
        totalEvents: allEvents.length,
        totalRegistrations,
        totalSeats
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== "admin") return;

    API.get("/auth/users")
      .then(({ data }) => setUsers(data.users || []))
      .catch((err) => {
        setError(err.response?.data?.message || "Unable to load user accounts.");
      });
  }, [user?.role]);

  const handleRoleChange = async (userId, role) => {
    setError("");
    setNotice("");

    try {
      await API.patch(`/auth/users/${userId}/role`, { role });
      setNotice("User role updated.");
      const { data } = await API.get("/auth/users");
      setUsers(data.users || []);
      await fetchDashboard();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update user role.");
    }
  };

  const handleOrganizerSelection = (eventId, selectedOptions) => {
    setOrganizerAssignments((current) => ({
      ...current,
      [eventId]: Array.from(selectedOptions, (option) => option.value)
    }));
  };

  const handleSaveOrganizers = async (eventId) => {
    setError("");
    setNotice("");

    try {
      const { data } = await API.put(`/events/${eventId}/organizers`, {
        organizerIds: organizerAssignments[eventId] || []
      });
      setNotice("Event organizer access updated.");
      setEvents((current) => current.map((event) =>
        event._id === eventId ? data.event : event
      ));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update event access.");
    }
  };

  // Cancel Event
  const handleCancelEvent = async (eventId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this event?"
    );

    if (!confirmed) return;

    try {
      await API.patch(`/events/${eventId}/cancel`);

      // Refresh dashboard after cancellation
      await fetchDashboard();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to cancel event."
      );
    }
  };

  if (loading) {
    return (
      <p className="page-message">
        Loading dashboard...
      </p>
    );
  }

  return (
    <div className="dashboard-page">

      {/* Dashboard Header */}
      <div className="dashboard-header">
        <div>
          <h1>{user?.role === "admin" ? "Administrator Dashboard" : "Organizer Dashboard"}</h1>
          <p>Manage your college events and registrations.</p>
        </div>

        <Link
          to="/create-event"
          className="create-event-btn"
        >
          + Create Event
        </Link>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}
      {notice && <div className="success-message">{notice}</div>}

      {/* Dashboard Statistics */}
      <div className="dashboard-stats">

        <div className="stat-card">
          <h3>Total Events</h3>
          <h2>{stats.totalEvents}</h2>
        </div>

        <div className="stat-card">
          <h3>Total Registrations</h3>
          <h2>{stats.totalRegistrations}</h2>
        </div>

        <div className="stat-card">
          <h3>Available Seats</h3>
          <h2>{stats.totalSeats}</h2>
        </div>

      </div>

      {/* Manage Events */}
      <section className="dashboard-events">

        <h2>Manage Events</h2>

        {events.length === 0 ? (
          <p>
            No events available. Create your first event!
          </p>
        ) : (

          <div className="dashboard-event-list">

            {events.map((event) => (

              <div
                className="dashboard-event-card"
                key={event._id}
              >

                <div>
                  <span
                    className={`dashboard-status ${event.status}`}
                  >
                    {event.status}
                  </span>

                  <h3>{event.title}</h3>

                  <p>📍 {event.venue}</p>

                  <p>
                    📅{" "}
                    {new Date(event.date).toLocaleDateString("en-IN")}
                  </p>

                  {user?.role === "admin" && (
                    <details className="admin-event-access">
                      <summary>Authorized organizers</summary>
                      <select
                        multiple
                        aria-label={`Organizers authorized for ${event.title}`}
                        value={organizerAssignments[event._id] || []}
                        onChange={(e) =>
                          handleOrganizerSelection(event._id, e.target.selectedOptions)
                        }
                      >
                        {users.filter((account) => account.role === "organizer").map((organizer) => (
                          <option key={organizer._id} value={organizer._id}>
                            {organizer.name} ({organizer.email})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleSaveOrganizers(event._id)}
                      >
                        Save access
                      </button>
                    </details>
                  )}
                </div>

                <div className="dashboard-actions">

                  <Link to={`/events/${event._id}`}>
                    View
                  </Link>

                  {event.status !== "cancelled" && (
                    <Link to={`/events/${event._id}/edit`}>
                      Edit
                    </Link>
                  )}

                  <Link
                    to={`/events/${event._id}/registrations`}
                  >
                    Students
                  </Link>

                  {event.status !== "cancelled" && (
                    <button
                      onClick={() =>
                        handleCancelEvent(event._id)
                      }
                    >
                      Cancel
                    </button>
                  )}

                </div>

              </div>

            ))}

          </div>

        )}

      </section>

      {user?.role === "admin" && (
        <section className="dashboard-events admin-users-section">
          <h2>Manage User Roles</h2>
          <div className="dashboard-actions admin-create-account-links">
            <Link to="/register/organizer">Create Organizer Account</Link>
            <Link to="/register/admin">Create Administrator Account</Link>
          </div>
          {users.length === 0 ? (
            <p>No registered accounts.</p>
          ) : (
            <div className="dashboard-event-list">
              {users.map((account) => (
                <div className="dashboard-event-card" key={account._id}>
                  <div>
                    <h3>{account.name}</h3>
                    <p>{account.email}</p>
                  </div>
                  <select
                    aria-label={`Role for ${account.name}`}
                    value={account.role}
                    disabled={account._id === user.id}
                    onChange={(e) => handleRoleChange(account._id, e.target.value)}
                  >
                    <option value="student">Student</option>
                    <option value="organizer">Organizer</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

    </div>
  );
}

export default Dashboard;
