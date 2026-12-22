import { Link } from "react-router-dom";

function Home() {
  return (
    <div className="home-page">

      {/* Hero Section */}
      <section className="hero">

        <div className="hero-content">
          <h1>
            Welcome to <span>CampusEvents</span>
          </h1>

          <p>
            Discover college events, participate in activities
            and create unforgettable memories.
          </p>

          <Link to="/events" className="primary-btn">
            Explore Events →
          </Link>
        </div>

      </section>

      {/* Features Section */}
      <section className="home-features">

        <h2>Why CampusEvents?</h2>

        <div className="feature-grid">

          <div className="feature-item">
            <h3>Discover Events</h3>
            <p>Explore exciting college events and activities.</p>
          </div>

          <div className="feature-item">
            <h3>Easy Registration</h3>
            <p>Register for your favourite events easily.</p>
          </div>

          <div className="feature-item">
            <h3>Manage Events</h3>
            <p>Keep track of your event registrations.</p>
          </div>

        </div>

      </section>

    </div>
  );
}

export default Home;