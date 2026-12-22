
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import API from "../services/api";

function EventRegistrations() {
  const { id } = useParams();

  const [students, setStudents] = useState([]);
  const [event, setEvent] = useState(null);
  const [total, setTotal] = useState(0);
  const [availableSeats, setAvailableSeats] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchRegistrations = async () => {
      try {
        const response = await API.get(`/events/${id}/registrations`);

        const data = response.data;

        setStudents(data.registrations || []);
        setEvent(data.event || null);
        setTotal(data.totalRegistrations || 0);
        setAvailableSeats(data.availableSeats || 0);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load student registrations."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRegistrations();
  }, [id]);

  const filteredStudents = students.filter((registration) => {
    const student = registration.student || {};

    return (
      student.name?.toLowerCase().includes(search.toLowerCase()) ||
      student.email?.toLowerCase().includes(search.toLowerCase())
    );
  });

  if (loading) {
    return <p className="page-message">Loading registrations...</p>;
  }

  return (
    <div className="registrations-page">
      <div className="registrations-header">
        <div>
          <h1>Event Registrations</h1>
          <p>{event?.title || "Student registration details"}</p>
        </div>

        <Link to="/dashboard" className="back-dashboard-btn">
          Back to Dashboard
        </Link>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="registration-stats">
        <div className="stat-card">
          <h3>Total Registered</h3>
          <h2>{total}</h2>
        </div>

        <div className="stat-card">
          <h3>Available Seats</h3>
          <h2>{availableSeats}</h2>
        </div>
      </div>

      <div className="student-list-container">
        <div className="student-list-header">
          <h2>Registered Students</h2>

          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {filteredStudents.length === 0 ? (
          <p className="empty-message">
            No registered students found.
          </p>
        ) : (
          <div className="student-table-wrapper">
            <table className="student-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student Name</th>
                  <th>Email Address</th>
                  <th>Registration Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((registration, index) => (
                  <tr key={registration._id}>
                    <td>{index + 1}</td>
                    <td>{registration.student?.name || "Unknown"}</td>
                    <td>{registration.student?.email || "N/A"}</td>
                    <td>
                      <span className="registered-badge">
                        {registration.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default EventRegistrations;
