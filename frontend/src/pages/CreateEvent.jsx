
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../services/api";

function CreateEvent() {
  const navigate = useNavigate();
  const { id } = useParams();
  const editing = Boolean(id);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    venue: "",
    date: "",
    registrationDeadline: "",
    maxCapacity: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    const toLocalInputValue = (value) => {
      const date = new Date(value);
      date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
      return date.toISOString().slice(0, 16);
    };

    API.get(`/events/${id}`)
      .then(({ data }) => {
        const event = data.event;
        setFormData({
          title: event.title,
          description: event.description,
          category: event.category,
          venue: event.venue,
          date: toLocalInputValue(event.date),
          registrationDeadline: toLocalInputValue(event.registrationDeadline),
          maxCapacity: String(event.maxCapacity)
        });
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Unable to load event.");
      });
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (new Date(formData.date) <= new Date()) {
      setError("Event date must be in the future.");
      return;
    }

    if (new Date(formData.registrationDeadline) <= new Date()) {
      setError("Registration deadline must be in the future.");
      return;
    }

    if (new Date(formData.registrationDeadline) >= new Date(formData.date)) {
      setError("Registration deadline must be before the event date.");
      return;
    }

    if (!Number.isInteger(Number(formData.maxCapacity)) ||
      Number(formData.maxCapacity) <= 0) {
      setError("Maximum capacity must be a positive whole number.");
      return;
    }

    try {
      setLoading(true);

      const eventData = {
        ...formData,
        maxCapacity: Number(formData.maxCapacity)
      };

      if (editing) {
        await API.put(`/events/${id}`, eventData);
      } else {
        await API.post("/events", eventData);
      }

      alert(editing ? "Event updated successfully!" : "Event created successfully!");
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create event."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-event-page">
      <div className="create-event-container">
        <h1>{editing ? "Update Event" : "Create New Event"}</h1>
        <p className="form-subtitle">
          Fill in the details to publish a college event.
        </p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Event Title</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter event title"
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe your event"
              rows="4"
              required
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <input
              type="text"
              name="category"
              value={formData.category}
              onChange={handleChange}
              placeholder="Technical, Cultural, Sports..."
              required
            />
          </div>

          <div className="form-group">
            <label>Venue</label>
            <input
              type="text"
              name="venue"
              value={formData.venue}
              onChange={handleChange}
              placeholder="Enter event venue"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Event Date & Time</label>
              <input
                type="datetime-local"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Registration Deadline</label>
              <input
                type="datetime-local"
                name="registrationDeadline"
                value={formData.registrationDeadline}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Maximum Capacity</label>
            <input
              type="number"
              name="maxCapacity"
              value={formData.maxCapacity}
              onChange={handleChange}
              placeholder="Enter maximum seats"
              min="1"
              required
            />
          </div>

          <button
            type="submit"
            className="submit-event-btn"
            disabled={loading}
          >
            {loading
              ? editing ? "Updating Event..." : "Creating Event..."
              : editing ? "Update Event" : "Create Event"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateEvent;
