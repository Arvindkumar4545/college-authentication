
import { Link } from "react-router-dom";

function EventCard({ event }) {
  return (
    <div className="event-card">
      <div className="event-card-content">
        <span className="event-category">
          {event.category || "General"}
        </span>

        <h3>{event.title}</h3>

        <p>
          {event.description?.length > 100
            ? event.description.substring(0, 100) + "..."
            : event.description}
        </p>

        <div className="event-info">
          <p>📍 {event.venue}</p>
          <p>
            📅 {new Date(event.date).toLocaleDateString("en-IN")}
          </p>
          <p>👥 Capacity: {event.maxCapacity}</p>
        </div>

        <Link to={`/events/${event._id}`} className="event-btn">
          View Details
        </Link>
      </div>
    </div>
  );
}

export default EventCard;
