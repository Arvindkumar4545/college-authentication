import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="main-footer">

      <div className="footer-container">

        {/* BRAND */}
        <div className="footer-brand">

          <Link to="/" className="footer-logo">
            <span className="footer-logo-icon">C</span>
            <span>Campus<span className="footer-red">Events</span></span>
          </Link>

          <p>
            Making college events easier to discover and manage.
            Connect, participate and create unforgettable
            campus memories.
          </p>

        </div>

        {/* QUICK LINKS */}
        <div className="footer-column">
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <Link to="/events">Explore Events</Link>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </div>

        {/* EXPLORE */}
        <div className="footer-column">
          <h3>Explore</h3>
          <Link to="/events">Upcoming Events</Link>
          <Link to="/my-registrations">My Registrations</Link>
          <Link to="/dashboard">Dashboard</Link>
        </div>

        {/* SUPPORT */}
        <div className="footer-column">
          <h3>Support</h3>
          <p>Need help with an event?</p>
          <p>We are here to help you.</p>
          <Link to="/login" className="footer-contact">
            Get Support →
          </Link>
        </div>

      </div>

      {/* COPYRIGHT */}
      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} CampusEvents. All rights reserved.
        </p>

        <p>
          Made for Campus Communities <span>♥</span>
        </p>
      </div>

    </footer>
  );
}

export default Footer;