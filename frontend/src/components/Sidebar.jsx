
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Sidebar() {
  const { user } = useAuth();

  return (
    <aside className="sidebar">
      <h3>Menu</h3>

      <nav className="sidebar-links">
        <Link to="/">Home</Link>

        {user?.role === "student" && (
          <>
            <Link to="/events">Explore Events</Link>
            <Link to="/my-registrations">My Registrations</Link>
          </>
        )}

        {(user?.role === "organizer" || user?.role === "admin") && (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/create-event">Create Event</Link>
          </>
        )}
      </nav>
    </aside>
  );
}

export default Sidebar;
