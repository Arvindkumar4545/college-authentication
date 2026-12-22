import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import MyRegistrations from "./pages/MyRegistrations";
import Dashboard from "./pages/Dashboard";
import CreateEvent from "./pages/CreateEvent";
import EventRegistrations from "./pages/EventRegistrations";

function MainLayout() {
  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>

          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/login/:role" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register/student" element={<Register />} />

          <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
            <Route path="/events" element={<Events />} />
            <Route path="/my-registrations" element={<MyRegistrations />} />
          </Route>

          <Route path="/events/:id" element={<EventDetails />} />

          <Route element={
            <ProtectedRoute allowedRoles={["organizer", "admin"]} />
          }>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/create-event" element={<CreateEvent />} />
            <Route path="/events/:id/edit" element={<CreateEvent />} />
            <Route
              path="/events/:id/registrations"
              element={<EventRegistrations />}
            />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/register/organizer" element={<Register />} />
            <Route path="/register/admin" element={<Register />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;