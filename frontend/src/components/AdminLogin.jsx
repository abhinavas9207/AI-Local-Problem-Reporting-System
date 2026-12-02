import React, { useState } from "react";
import { Link } from "react-router-dom";
import "../style/Register.css"; // same stylesheet as the Register and Login pages
import {
    Building2,
    CheckCircle2,
    ArrowRight,
    ArrowLeft,
    Mail,
    Phone,
    MapPin
} from "lucide-react";

const API_URL = "/api/admin/login/";

function AdminLogin() {
    const [email, setEmail] = useState("admin123@gmail.com");
    const [password, setPassword] = useState("");
    const [showPw, setShowPw] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!email.trim() || !password) {
            setError("Both admin email and password are required.");
            return;
        }

        setLoading(true);

        try {
            const res = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim(), password })
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                throw new Error(data.detail || data.error || "Invalid administrator credentials.");
            }

            localStorage.setItem("admin_token", data.token || "admin-token");
            localStorage.setItem("admin_user", JSON.stringify({ email, role: "admin" }));
            window.location.href = "/admin/dashboard";
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="register-page">
            {/* Top Navigation Bar */}
            <header className="reg-topbar">
                <Link to="/" className="reg-brand">
                    <span className="reg-brand-icon">
                        <Building2 size={20} />
                    </span>
                    <span>
                        <strong>FixMyStreet Authority</strong>
                        <small>Administrator Portal</small>
                    </span>
                </Link>

                <nav className="reg-nav">
                    <Link to="/">Home</Link>
                    <Link to="/register">Register</Link>
                    <Link to="/login" className="nav-pill">Citizen Login</Link>
                    <Link to="/admin/login" className="nav-solid">
                        Admin Portal <ArrowRight size={14} />
                    </Link>
                </nav>
            </header>

            <main className="reg-main">
                {/* Intro side */}
                <section className="reg-intro">
                    <span className="hero-tag">ADMINISTRATOR PORTAL</span>

                    <h1>
                        Municipal
                        <span>Command &amp; Control</span>
                    </h1>

                    <p>
                        Verify incoming public complaints, monitor AI classification and
                        priority routing, assign tasks to local municipal departments, and
                        track resolution metrics.
                    </p>

                    <ul className="facts">
                        <li>
                            <CheckCircle2 size={20} />
                            Real-time AI triage &amp; priority validation
                        </li>
                        <li>
                            <CheckCircle2 size={20} />
                            Status workflow: Pending → In Progress → Resolved
                        </li>
                        <li>
                            <CheckCircle2 size={20} />
                            Comprehensive citizen &amp; issue directory
                        </li>
                    </ul>
                </section>

                {/* Form card */}
                <section className="reg-card">
                    <h2>Municipal Officer Login</h2>

                    <p className="sub">
                        Authorized staff only. Are you a citizen?{" "}
                        <Link to="/login">Citizen Login</Link>
                    </p>

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="field">
                            <label htmlFor="admin-email">Official Admin Email</label>
                            <input
                                id="admin-email"
                                type="email"
                                autoComplete="username"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="admin123@gmail.com"
                                required
                            />
                        </div>

                        <div className="field">
                            <label htmlFor="admin-password">Administrative Password</label>
                            <div className="pw">
                                <input
                                    id="admin-password"
                                    type={showPw ? "text" : "password"}
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter admin password"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPw(!showPw)}
                                >
                                    {showPw ? "Hide" : "Show"}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <p className="err server-err" role="alert">{error}</p>
                        )}

                        <button
                            className="go"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? "Authenticating..." : "Access Admin Console"}
                        </button>

                        <div style={{ textAlign: "center", marginTop: "20px" }}>
                            <Link to="/" className="admin-link">
                                <ArrowLeft size={14} /> Back to Home
                            </Link>
                        </div>
                    </form>
                </section>
            </main>

            {/* Footer */}
            <footer className="site-footer">
                <div className="site-footer-grid">
                    <div className="footer-col footer-about">
                        <div className="footer-brand">
                            <span className="footer-brand-icon">
                                <Building2 size={20} />
                            </span>
                            <span>
                                <strong>FixMyStreet Local</strong>
                                <small>AI Civic Reporting</small>
                            </span>
                        </div>
                        <p>
                            An AI-based local problem reporting system that connects citizens
                            with municipal departments, so every issue is classified,
                            prioritised and followed until it is fixed.
                        </p>
                    </div>

                    <div className="footer-col">
                        <h4>Quick Links</h4>
                        <ul>
                            <li><Link to="/">Home</Link></li>
                            <li><Link to="/register">Register</Link></li>
                            <li><Link to="/login">Citizen Login</Link></li>
                            <li><Link to="/admin/login">Admin Portal</Link></li>
                        </ul>
                    </div>

                    <div className="footer-col">
                        <h4>What You Can Report</h4>
                        <ul>
                            <li>Garbage &amp; Waste</li>
                            <li>Damaged Roads</li>
                            <li>Streetlights</li>
                            <li>Water Leakage</li>
                            <li>Drainage</li>
                        </ul>
                    </div>

                    <div className="footer-col">
                        <h4>Contact</h4>
                        <ul className="footer-contact">
                            <li><Mail size={16} /><span>support@fixmystreet.local</span></li>
                            <li><Phone size={16} /><span>+91 00000 00000</span></li>
                            <li><MapPin size={16} /><span>Municipal Office, Your City</span></li>
                        </ul>
                    </div>
                </div>

                <div className="site-footer-bottom">
                    <p>© 2026 FixMyStreet Local. All rights reserved.</p>
                    <div className="footer-legal">
                        <a href="#privacy">Privacy Policy</a>
                        <a href="#terms">Terms of Service</a>
                        <a href="#help">Help Centre</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}

export default AdminLogin;