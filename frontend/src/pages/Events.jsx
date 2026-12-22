
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";

function Events() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");
  const [type, setType] = useState("upcoming");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const response = await API.get("/events", {
          params: { search, date: date || undefined, type: type || undefined }
        });
        if (active) setEvents(response.data.events || []);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Unable to load events.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [date, search, type]);

  return (
    <div className="events-page">
      <header className="events-header">
        <h1>Explore College Events</h1>
        <p>Discover exciting events happening on your campus.</p>

        <div className="events-filter-row">
          <input
            type="search"
            placeholder="Search events by title or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="upcoming">Upcoming events</option>
            <option value="past">Past events</option>
            <option value="">All events</option>
          </select>
          <input
            type="date"
            aria-label="Filter events by date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </header>

      <section className="events-container">
        <h2>{type === "past" ? "Past Events" : type === "" ? "All Events" : "Upcoming Events"}</h2>

        {loading && <p>Loading events...</p>}

        {error && <p className="error-message">{error}</p>}

        {!loading && !error && events.length === 0 && (
          <p className="empty-message">No events found.</p>
        )}

        <div className="events-grid">
          {events.map((event) => (
            <div className="event-card" key={event._id}>
              <span className="event-category">
                {event.category}
              </span>

              <h3>{event.title}</h3>

              <p>{event.description}</p>

              <div className="event-info">
                <span>📍 {event.venue}</span>

                <span>
                  📅 {new Date(event.date).toLocaleDateString("en-IN")}
                </span>

                <span>👥 Capacity: {event.maxCapacity}</span>
              </div>

              <Link
                to={`/events/${event._id}`}
                className="event-btn"
              >
                View Details
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Events;
