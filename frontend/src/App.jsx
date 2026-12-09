
import { useEffect, useState } from "react";
import {
  LayoutDashboard, CalendarDays, Search, ClipboardList,
  Settings, LogOut, Menu, X, Plus, Check, XCircle,
  Clock, Users, Package, TrendingUp, MapPin,
  CalendarCheck, Filter, ArrowUpRight, Building2,
  ChevronDown, RefreshCw, ShieldCheck
} from "lucide-react";

import {
  ResponsiveContainer, BarChart, Bar, XAxis,
  YAxis, CartesianGrid, Tooltip
} from "recharts";

import API from "./api";
import "./App.css";

const money = (value) => value || 0;

function App() {
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [page, setPage] = useState("dashboard");
  const [loginMode, setLoginMode] = useState(true);
  const [selectedRole, setSelectedRole] = useState("user");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [resources, setResources] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [showBooking, setShowBooking] = useState(false);
  const [selectedResource, setSelectedResource] = useState(null);

  const [bookingForm, setBookingForm] = useState({
    date: "",
    startTime: "",
    endTime: "",
    purpose: ""
  });

  const [notice, setNotice] = useState("");

  const isAdmin = user?.role === "admin";

  const notify = (message) => {
    setNotice(message);
    setTimeout(() => setNotice(""), 3500);
  };

  const loadData = async () => {
    if (!user) return;

    try {
      const [resourceRes, bookingRes] = await Promise.all([
        API.get("/resources"),
        API.get("/bookings")
      ]);

      setResources(resourceRes.data);
      setBookings(bookingRes.data);
    } catch (error) {
      notify(error.response?.data?.message || "Unable to load data");
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Authentication
  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = loginMode ? "/auth/login" : "/auth/register";

      const payload = loginMode
        ? { email: form.email, password: form.password }
        : form;

      const { data } = await API.post(endpoint, payload);

      if (loginMode) {
        // The selected role is only a login check.
        // The backend/MongoDB role remains the source of truth.
        if (data.user?.role !== selectedRole) {
          notify(
            selectedRole === "admin"
              ? "This account does not have administrator access."
              : "This account is not registered as a user."
          );
          return;
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        setUser(data.user);
        notify("Welcome back!");
      } else {
        notify("Account created! Please log in.");
        setLoginMode(true);
        setForm({ name: "", email: form.email, password: "" });
      }
    } catch (error) {
      notify(error.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setBookings([]);
    setResources([]);
    setPage("dashboard");
  };

  // Resource management
  const addResource = async () => {
    const name = prompt("Enter resource name:");
    if (!name?.trim()) return;

    const category = prompt("Enter category (Room, Equipment, Hall):");
    if (!category?.trim()) return;

    const location = prompt("Enter location:");
    if (!location?.trim()) return;

    try {
      await API.post("/resources", {
        name,
        category,
        location,
        description: "Available for booking"
      });

      notify("Resource added successfully");
      loadData();
    } catch (error) {
      notify(error.response?.data?.message || "Could not add resource");
    }
  };

  const openBooking = (resource) => {
    setSelectedResource(resource);
    setBookingForm({
      date: "",
      startTime: "",
      endTime: "",
      purpose: ""
    });
    setShowBooking(true);
  };

  // Check available slots
  const checkAvailability = async () => {
    if (!selectedResource || !bookingForm.date) {
      notify("Select a date first");
      return;
    }

    try {
      const { data } = await API.get("/bookings/availability", {
        params: {
          resourceId: selectedResource._id,
          date: bookingForm.date
        }
      });

      const occupied = data.bookings
        .map((b) => `${b.startTime} - ${b.endTime} (${b.status})`)
        .join("\n");

      alert(
        occupied
          ? `Occupied time slots:\n${occupied}`
          : "No existing reservations. This resource has no bookings on this date."
      );
    } catch (error) {
      notify(error.response?.data?.message || "Availability check failed");
    }
  };

  // Create booking
  const submitBooking = async (e) => {
    e.preventDefault();

    try {
      await API.post("/bookings", {
        resourceId: selectedResource._id,
        ...bookingForm
      });

      notify("Booking request submitted!");
      setShowBooking(false);
      loadData();
    } catch (error) {
      notify(error.response?.data?.message || "Booking failed");
    }
  };

  // Approve / Reject booking
  const updateBooking = async (id, status) => {
    try {
      await API.patch(`/bookings/${id}/status`, { status });

      notify(`Booking ${status.toLowerCase()} successfully`);
      loadData();
    } catch (error) {
      notify(error.response?.data?.message || "Action failed");
    }
  };

  const cancelBooking = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;

    try {
      await API.patch(`/bookings/${id}/cancel`);
      notify("Booking cancelled");
      loadData();
    } catch (error) {
      notify(error.response?.data?.message || "Cancellation failed");
    }
  };

  const filteredResources = resources.filter((resource) => {
    const matchesSearch =
      `${resource.name} ${resource.location}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || resource.category === category;

    return matchesSearch && matchesCategory;
  });

  const stats = [
    {
      label: "Total Bookings",
      value: bookings.length,
      icon: CalendarCheck,
      color: "blue"
    },
    {
      label: "Approved",
      value: bookings.filter((b) => b.status === "Approved").length,
      icon: Check,
      color: "green"
    },
    {
      label: "Pending",
      value: bookings.filter((b) => b.status === "Pending").length,
      icon: Clock,
      color: "orange"
    },
    {
      label: "Resources",
      value: resources.length,
      icon: Package,
      color: "purple"
    }
  ];

  const chartData = [
    {
      name: "Pending",
      total: bookings.filter((b) => b.status === "Pending").length
    },
    {
      name: "Approved",
      total: bookings.filter((b) => b.status === "Approved").length
    },
    {
      name: "Rejected",
      total: bookings.filter((b) => b.status === "Rejected").length
    },
    {
      name: "Cancelled",
      total: bookings.filter((b) => b.status === "Cancelled").length
    }
  ];

  const categories = [
    "All",
    ...new Set(resources.map((r) => r.category))
  ];

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "resources", label: "Find Resources", icon: Search },
    { id: "bookings", label: "My Bookings", icon: CalendarDays },
    ...(isAdmin
      ? [{ id: "approvals", label: "Approvals", icon: ClipboardList }]
      : []),
    ...(isAdmin
      ? [{ id: "analytics", label: "Analytics", icon: TrendingUp }]
      : [])
  ];

  // Login and Registration screen
  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-decoration">
          <div className="auth-brand">
            <div className="brand-icon"><Building2 size={27} /></div>
            <span>ResourceFlow</span>
          </div>

          <div className="auth-hero">
            <span className="eyebrow">SMART RESOURCE MANAGEMENT</span>
            <h1>Make every resource count.</h1>
            <p>
              A smarter way to discover, manage and book shared
              resources in one place.
            </p>

            <div className="auth-feature">
              <ShieldCheck /> Smart booking management
            </div>
            <div className="auth-feature">
              <CalendarCheck /> Real-time slot availability
            </div>
            <div className="auth-feature">
              <TrendingUp /> Intelligent booking insights
            </div>
          </div>

          <div className="auth-bottom">
            Smart Resource Booking System · 2026
          </div>
        </div>

        <div className="auth-form-side">
          <form className="auth-card" onSubmit={handleAuth}>
            <span className="eyebrow">WELCOME TO RESOURCEFLOW</span>
            <h2>{loginMode ? "Welcome back" : "Create your account"}</h2>
            <p className="muted">
              {loginMode
                ? "Sign in to manage your resources and bookings."
                : "Register to start booking shared resources."}
            </p>

            {loginMode && (
              <div className="field role-selection">
                <label>Continue as</label>
                <div className="role-options">
                  <button
                    type="button"
                    className={`role-option ${selectedRole === "user" ? "active" : ""}`}
                    onClick={() => setSelectedRole("user")}
                    aria-pressed={selectedRole === "user"}
                  >
                    <Users size={17} />
                    User
                  </button>

                  <button
                    type="button"
                    className={`role-option ${selectedRole === "admin" ? "active" : ""}`}
                    onClick={() => setSelectedRole("admin")}
                    aria-pressed={selectedRole === "admin"}
                  >
                    <ShieldCheck size={17} />
                    Admin
                  </button>
                </div>
              </div>
            )}

            {!loginMode && (
              <div className="field">
                <label>Full Name</label>
                <input
                  required
                  placeholder="Enter your name"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </div>
            )}

            <div className="field">
              <label>Email Address</label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
              />
            </div>

            <div className="field">
              <label>Password</label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />
            </div>

            <button className="primary-btn full-btn" disabled={loading}>
              {loading
                ? "Please wait..."
                : loginMode ? "Sign In" : "Create Account"}
            </button>

            <p className="auth-switch">
              {loginMode ? "Don't have an account?" : "Already registered?"}
              <button type="button" onClick={() => setLoginMode(!loginMode)}>
                {loginMode ? "Create account" : "Sign in"}
              </button>
            </p>
          </form>
        </div>

        {notice && <div className="toast">{notice}</div>}
      </div>
    );
  }

  // Main dashboard layout
  return (
    <div className="app-layout">
      {menuOpen && (
        <div className="mobile-overlay" onClick={() => setMenuOpen(false)} />
      )}

      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Building2 size={24} /></div>
          <span>ResourceFlow</span>
          <button className="mobile-close" onClick={() => setMenuOpen(false)}>
            <X />
          </button>
        </div>

        <div className="workspace">
          <span className="workspace-label">WORKSPACE</span>
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={`nav-item ${page === item.id ? "active" : ""}`}
                onClick={() => {
                  setPage(item.id);
                  setMenuOpen(false);
                }}
              >
                <Icon size={19} />
                {item.label}
                {item.id === "approvals" &&
                  bookings.filter((b) => b.status === "Pending").length > 0 && (
                    <span className="nav-count">
                      {bookings.filter((b) => b.status === "Pending").length}
                    </span>
                  )}
              </button>
            );
          })}
        </div>

        <div className="sidebar-bottom">
          <div className="profile-card">
            <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
            <div className="profile-info">
              <strong>{user.name}</strong>
              <span>{user.role}</span>
            </div>
            <button title="Logout" onClick={logout}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu" onClick={() => setMenuOpen(true)}>
              <Menu />
            </button>
            <div>
              <div className="breadcrumb">Workspace / {page}</div>
              <h3>
                {page === "dashboard" ? "Dashboard"
                  : page === "resources" ? "Explore Resources"
                  : page === "bookings" ? "My Bookings"
                  : page === "approvals" ? "Booking Approvals"
                  : "Analytics"}
              </h3>
            </div>
          </div>

          <div className="topbar-right">
            <span className="role-tag">
              {isAdmin ? "Administrator" : "User"}
            </span>
            <div className="top-avatar">{user.name?.charAt(0).toUpperCase()}</div>
          </div>
        </header>

        <div className="page-content">
          {/* DASHBOARD */}
          {page === "dashboard" && (
            <>
              <div className="welcome-row">
                <div>
                  <h1>Hello, {user.name} 👋</h1>
                  <p className="muted">
                    Here's what's happening with your resources today.
                  </p>
                </div>
                <button className="outline-btn" onClick={loadData}>
                  <RefreshCw size={16} /> Refresh
                </button>
              </div>

              <div className="stats-grid">
                {stats.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div className="stat-card" key={stat.label}>
                      <div className={`stat-icon ${stat.color}`}>
                        <Icon size={22} />
                      </div>
                      <p>{stat.label}</p>
                      <h2>{stat.value}</h2>
                      <span className="stat-note">Current records</span>
                    </div>
                  );
                })}
              </div>

              <div className="dashboard-grid">
                <section className="panel chart-panel">
                  <div className="section-heading">
                    <div>
                      <h3>Booking Overview</h3>
                      <p className="muted">Reservation status breakdown</p>
                    </div>
                    <TrendingUp size={20} className="heading-icon" />
                  </div>

                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="total" fill="#5276d9" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="panel">
                  <div className="section-heading">
                    <div>
                      <h3>Recent Bookings</h3>
                      <p className="muted">Latest reservation activity</p>
                    </div>
                    <button className="text-btn" onClick={() => setPage("bookings")}>
                      View all <ArrowUpRight size={15} />
                    </button>
                  </div>

                  <div className="recent-list">
                    {bookings.slice(0, 5).map((booking) => (
                      <div className="recent-item" key={booking._id}>
                        <div className="recent-icon">
                          <CalendarDays size={19} />
                        </div>
                        <div className="recent-details">
                          <strong>{booking.resourceId?.name || "Resource"}</strong>
                          <span>{booking.date} · {booking.startTime}</span>
                        </div>
                        <Status status={booking.status} />
                      </div>
                    ))}
                    {bookings.length === 0 && <Empty text="No bookings yet" />}
                  </div>
                </section>
              </div>

              <section className="panel quick-panel">
                <div>
                  <h3>Find your next resource</h3>
                  <p className="muted">
                    Discover available resources and submit a booking request.
                  </p>
                </div>
                <button className="primary-btn" onClick={() => setPage("resources")}>
                  Explore Resources <ArrowUpRight size={17} />
                </button>
              </section>
            </>
          )}

          {/* RESOURCE SEARCH */}
          {page === "resources" && (
            <>
              <div className="welcome-row">
                <div>
                  <h1>Explore Resources</h1>
                  <p className="muted">
                    Discover and reserve the resources you need.
                  </p>
                </div>
                {isAdmin && (
                  <button className="primary-btn" onClick={addResource}>
                    <Plus size={17} /> Add Resource
                  </button>
                )}
              </div>

              <div className="search-toolbar">
                <div className="search-box">
                  <Search size={19} />
                  <input
                    placeholder="Search by name or location..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <div className="filter-box">
                  <Filter size={18} />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="results-label">
                {filteredResources.length} resources found
              </div>

              <div className="resource-grid">
                {filteredResources.map((resource) => (
                  <div className="resource-card" key={resource._id}>
                    <div className="resource-cover">
                      <Building2 size={36} />
                      <span>{resource.category}</span>
                    </div>
                    <div className="resource-body">
                      <h3>{resource.name}</h3>
                      <p><MapPin size={15} /> {resource.location}</p>
                      <p className="resource-description">
                        {resource.description || "Available for booking."}
                      </p>
                      <button
                        className="primary-btn full-btn"
                        onClick={() => openBooking(resource)}
                      >
                        Book Resource <ArrowUpRight size={16} />
                      </button>
                    </div>
                  </div>
                ))}
                {filteredResources.length === 0 && (
                  <Empty text="No matching resources found" />
                )}
              </div>
            </>
          )}

          {/* MY BOOKINGS */}
          {page === "bookings" && (
            <>
              <div className="welcome-row">
                <div>
                  <h1>My Bookings</h1>
                  <p className="muted">
                    Track and manage your reservations.
                  </p>
                </div>
                <button className="outline-btn" onClick={loadData}>
                  <RefreshCw size={16} /> Refresh
                </button>
              </div>

              <div className="panel table-panel">
                <BookingTable
                  bookings={bookings}
                  isAdmin={isAdmin}
                  onCancel={cancelBooking}
                />
              </div>
            </>
          )}

          {/* ADMIN APPROVALS */}
          {page === "approvals" && isAdmin && (
            <>
              <div className="welcome-row">
                <div>
                  <h1>Booking Approvals</h1>
                  <p className="muted">
                    Review and manage incoming booking requests.
                  </p>
                </div>
                <span className="role-tag">
                  {bookings.filter((b) => b.status === "Pending").length} Pending
                </span>
              </div>

              <div className="panel table-panel">
                <BookingTable
                  bookings={bookings}
                  isAdmin={true}
                  onApprove={(id) => updateBooking(id, "Approved")}
                  onReject={(id) => updateBooking(id, "Rejected")}
                />
              </div>
            </>
          )}

          {/* ANALYTICS */}
          {page === "analytics" && isAdmin && (
            <>
              <div className="welcome-row">
                <div>
                  <h1>Booking Analytics</h1>
                  <p className="muted">
                    Understand booking trends and resource usage.
                  </p>
                </div>
                <button className="outline-btn" onClick={loadData}>
                  <RefreshCw size={16} /> Refresh
                </button>
              </div>

              <div className="stats-grid">
                {stats.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div className="stat-card" key={stat.label}>
                      <div className={`stat-icon ${stat.color}`}>
                        <Icon size={22} />
                      </div>
                      <p>{stat.label}</p>
                      <h2>{stat.value}</h2>
                    </div>
                  );
                })}
              </div>

              <section className="panel chart-panel analytics-panel">
                <h3>Booking Status Statistics</h3>
                <p className="muted">Total reservations by status</p>
                <div className="chart-container large-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="total" fill="#5276d9" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </>
          )}
        </div>
      </main>

      {/* BOOKING MODAL */}
      {showBooking && selectedResource && (
        <div className="modal-overlay" onClick={() => setShowBooking(false)}>
          <div className="booking-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">NEW RESERVATION</span>
                <h2>Book a Resource</h2>
              </div>
              <button className="icon-btn" onClick={() => setShowBooking(false)}>
                <X />
              </button>
            </div>

            <div className="selected-resource">
              <Building2 size={23} />
              <div>
                <strong>{selectedResource.name}</strong>
                <span>{selectedResource.category} · {selectedResource.location}</span>
              </div>
            </div>

            <form onSubmit={submitBooking}>
              <div className="field">
                <label>Booking Date</label>
                <input
                  type="date"
                  required
                  min={new Date().toLocaleDateString("en-CA")}
                  value={bookingForm.date}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, date: e.target.value })
                  }
                />
              </div>

              <button
                type="button"
                className="outline-btn availability-btn"
                onClick={checkAvailability}
              >
                <Clock size={17} /> Check Availability
              </button>

              <div className="time-grid">
                <div className="field">
                  <label>Start Time</label>
                  <input
                    type="time"
                    required
                    value={bookingForm.startTime}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, startTime: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>End Time</label>
                  <input
                    type="time"
                    required
                    value={bookingForm.endTime}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, endTime: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="field">
                <label>Purpose of Booking</label>
                <textarea
                  required
                  rows="3"
                  placeholder="Why do you need this resource?"
                  value={bookingForm.purpose}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, purpose: e.target.value })
                  }
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="outline-btn"
                  onClick={() => setShowBooking(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-btn">
                  Submit Request <ArrowUpRight size={16} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {notice && <div className="toast">{notice}</div>}
    </div>
  );
}

// Booking status badge
function Status({ status }) {
  const styles = {
    Pending: "pending",
    Approved: "approved",
    Rejected: "rejected",
    Cancelled: "cancelled"
  };

  return (
    <span className={`status-badge ${styles[status] || ""}`}>
      {status}
    </span>
  );
}

// Reusable bookings table
function BookingTable({ bookings, isAdmin, onCancel, onApprove, onReject }) {
  const visibleBookings = isAdmin
    ? bookings.filter((b) => b.status === "Pending")
    : bookings;

  if (visibleBookings.length === 0) {
    return <Empty text="No bookings to display" />;
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Resource</th>
            {isAdmin && <th>Booked By</th>}
            <th>Date</th>
            <th>Time</th>
            <th>Purpose</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {visibleBookings.map((booking) => (
            <tr key={booking._id}>
              <td>
                <strong>{booking.resourceId?.name || "Resource"}</strong>
              </td>
              {isAdmin && (
                <td>{booking.userId?.name || "User"}</td>
              )}
              <td>{booking.date}</td>
              <td>{booking.startTime} - {booking.endTime}</td>
              <td>{booking.purpose}</td>
              <td><Status status={booking.status} /></td>
              <td>
                <div className="table-actions">
                  {isAdmin && booking.status === "Pending" ? (
                    <>
                      <button
                        className="action-approve"
                        title="Approve"
                        onClick={() => onApprove(booking._id)}
                      >
                        <Check size={17} />
                      </button>
                      <button
                        className="action-reject"
                        title="Reject"
                        onClick={() => onReject(booking._id)}
                      >
                        <XCircle size={17} />
                      </button>
                    </>
                  ) : !isAdmin &&
                    ["Pending", "Approved"].includes(booking.status) ? (
                    <button
                      className="action-reject"
                      onClick={() => onCancel(booking._id)}
                    >
                      Cancel
                    </button>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Empty({ text }) {
  return (
    <div className="empty-state">
      <Package size={32} />
      <p>{text}</p>
    </div>
  );
}

export default App;
