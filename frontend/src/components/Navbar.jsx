import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="main-navbar">
      <div className="navbar-inner">

        <Link to="/" className="brand">
          <span className="brand-icon">C</span>
          <span>Campus<span className="brand-highlight">Events</span></span>
        </Link>

        <nav className="nav-menu">
          <NavLink to="/" end className="nav-link">Home</NavLink>

          {user?.role === "student" && (
            <>
              <NavLink to="/events" className="nav-link">
                Explore Events
              </NavLink>

              <NavLink to="/my-registrations" className="nav-link">
                My Registrations
              </NavLink>
            </>
          )}

          {(user?.role === "organizer" || user?.role === "admin") && (
            <>
              <NavLink to="/dashboard" className="nav-link">
                Dashboard
              </NavLink>

              <NavLink to="/create-event" className="nav-link">
                Create Event
              </NavLink>
            </>
          )}
        </nav>

        <div className="navbar-actions">
          {user ? (
            <>
              <span className="user-name">
                Welcome, {user.name}
              </span>

              <button className="navbar-logout" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-login">Login</Link>
              <Link to="/register" className="nav-signup">
                Get Started
              </Link>
            </>
          )}
        </div>

      </div>
    </header>
  );
}

export default Navbar;