
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const roleLabels = {
  student: "Student",
  organizer: "Organizer",
  admin: "Administrator"
};

function Login() {
  const navigate = useNavigate();
  const { role } = useParams();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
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
      const response = await login({ ...formData, role });
      const actualRole = response.user.role;

      if (actualRole === "organizer" || actualRole === "admin") {
        navigate("/dashboard");
      } else {
        navigate("/events");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (role && !roleLabels[role]) {
    return <Navigate to="/login" replace />;
  }

  if (!role) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>Choose Account Type</h2>
          <p>Sign in to your account portal.</p>
          <div className="auth-role-options">
            {Object.entries(roleLabels).map(([roleKey, label]) => (
              <Link
                className="auth-role-option"
                key={roleKey}
                to={`/login/${roleKey}`}
              >
                {label} Login
              </Link>
            ))}
          </div>
          <p className="auth-footer">
            New student? <Link to="/register/student">Create an account</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>{roleLabels[role]} Login</h2>
        <p>Sign in to your {roleLabels[role].toLowerCase()} account.</p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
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
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {role === "student" ? (
          <p className="auth-footer">
            Don't have an account? <Link to="/register/student">Register as a student</Link>
          </p>
        ) : (
          <p className="auth-footer">
            Organizer and administrator accounts are created by an administrator.
          </p>
        )}
        <p className="auth-footer">
          <Link to="/login">Switch account type</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
