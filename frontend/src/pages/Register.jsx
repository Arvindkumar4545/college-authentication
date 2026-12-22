
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";

const roleLabels = {
  student: "Student",
  organizer: "Organizer",
  admin: "Administrator"
};

function Register() {
  const navigate = useNavigate();
  const { role: routeRole } = useParams();
  const role = routeRole || "student";
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (role === "student") {
        await register(formData);
        navigate("/events");
      } else {
        await API.post("/auth/users", { ...formData, role });
        navigate("/dashboard");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!roleLabels[role]) {
    return <Navigate to="/register/student" replace />;
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Create {roleLabels[role]} Account</h2>
        <p>
          {role === "student"
            ? "Join the College Event Management System."
            : `An administrator is creating this ${roleLabels[role].toLowerCase()} account.`}
        </p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              name="name"
              placeholder="Enter your name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              placeholder="Minimum 6 characters"
              minLength={6}
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading
              ? "Creating Account..."
              : role === "student"
                ? "Register as Student"
                : `Create ${roleLabels[role]} Account`}
          </button>
        </form>

        {role === "student" ? (
          <p className="auth-footer">
            Already have an account? <Link to="/login/student">Student Login</Link>
          </p>
        ) : (
          <p className="auth-footer">
            <Link to="/dashboard">Back to Administrator Dashboard</Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default Register;
