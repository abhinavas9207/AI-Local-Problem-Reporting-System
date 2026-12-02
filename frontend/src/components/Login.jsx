import React, { useState, useEffect } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import "../style/Register.css";
import {
    Building2,
    CheckCircle2,
    UserCheck,
    ShieldCheck,
    Check,
    Eye,
    EyeOff,
    Mail,
    Phone,
    MapPin,
    Lock
} from "lucide-react";

const API_URL = "/api/login/";

function validate(v) {
    const e = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) {
        e.email = "Enter a valid email address.";
    }
    if (!v.password) {
        e.password = "Enter your password.";
    }
    return e;
}

function Login({ defaultRole = "citizen" }) {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const queryRole = searchParams.get("role");
    const initialRole = queryRole === "admin" || defaultRole === "admin" ? "admin" : "citizen";

    const [role, setRole] = useState(initialRole);
    const [values, setValues] = useState({
        email: "",
        password: "",
        remember: false,
    });
    const [errors, setErrors] = useState({});
    const [showPw, setShowPw] = useState(false);
    const [showForgot, setShowForgot] = useState(false);
    const [loading, setLoading] = useState(false);
    const [serverError, setServerError] = useState("");

    useEffect(() => {
        if (queryRole === "admin" || queryRole === "citizen") {
            setRole(queryRole);
        } else if (defaultRole === "admin") {
            setRole("admin");
        }
    }, [queryRole, defaultRole]);

    const handleRoleSelect = (selectedRole) => {
        setRole(selectedRole);
        setServerError("");
        setErrors({});
        setShowForgot(false);
    };

    const onChange = (e) => {
        const { name, type, value, checked } = e.target;
        setValues((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: undefined }));
        }
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setServerError("");

        const found = validate(values);
        setErrors(found);

        if (Object.keys(found).length > 0) {
            document.getElementById(Object.keys(found)[0])?.focus();
            return;
        }

        setLoading(true);

        try {
            const res = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: values.email.trim(),
                    password: values.password,
                    role,
                }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                throw new Error(
                    data.detail || data.error || "Login failed. Please check your credentials."
                );
            }

            const verifiedRole = data.role || data.user?.role;

            if (verifiedRole === "admin") {
                // Clear any citizen session and store verified admin session
                localStorage.removeItem("civic_user");
                localStorage.removeItem("token");
                localStorage.setItem("admin_token", data.token);
                localStorage.setItem(
                    "admin_user",
                    JSON.stringify(data.user || { email: values.email.trim(), role: "admin" })
                );
                localStorage.setItem("user_role", "admin");
                navigate("/admin/dashboard", { replace: true });
            } else {
                // Clear any admin session and store verified citizen session
                localStorage.removeItem("admin_token");
                localStorage.removeItem("admin_user");
                if (data.user) {
                    localStorage.setItem("civic_user", JSON.stringify(data.user));
                }
                if (data.token) {
                    localStorage.setItem("token", data.token);
                }
                localStorage.setItem("user_role", "citizen");
                navigate("/dashboard", { replace: true });
            }
        } catch (err) {
            setServerError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const isAdmin = role === "admin";

    return (
        <div className="register-page">
            {/* Top Navigation Bar */}
            <header className="reg-topbar">
                <Link to="/" className="reg-brand">
                    <span className="reg-brand-icon">
                        <Building2 size={20} />
                    </span>
                    <span>
                        <strong>FixMyStreet Local</strong>
                        <small>{isAdmin ? "Administrator Portal" : "AI Civic Reporting"}</small>
                    </span>
                </Link>

                <nav className="reg-nav">
                    <Link to="/">Home</Link>
                    <Link to="/register">Register</Link>
                    <Link to="/login" className="nav-solid">
                        Login
                    </Link>
                </nav>
            </header>

            <main className="reg-main">
                {/* Dynamic Intro Side */}
                <section className="reg-intro">
                    <span className="hero-tag">
                        {isAdmin ? "ADMINISTRATOR PORTAL" : "CITIZEN PORTAL"}
                    </span>

                    <h1>
                        {isAdmin ? "Municipal" : "Welcome back,"}
                        <span>{isAdmin ? "Command & Control." : "citizen."}</span>
                    </h1>

                    <p>
                        {isAdmin
                            ? "Verify incoming public complaints, monitor AI classification and priority routing, assign departments, and track resolution metrics."
                            : "Log in to report local problems with GPS & live photos, chat with our AI civic assistant, and track every issue until it is resolved."}
                    </p>

                    <ul className="facts">
                        {isAdmin ? (
                            <>
                                <li>
                                    <CheckCircle2 size={20} />
                                    Real-time AI triage &amp; discrepancy alerts
                                </li>
                                <li>
                                    <CheckCircle2 size={20} />
                                    Manage status: Pending → In Progress → Resolved
                                </li>
                                <li>
                                    <CheckCircle2 size={20} />
                                    Full citizen &amp; department analytics
                                </li>
                            </>
                        ) : (
                            <>
                                <li>
                                    <CheckCircle2 size={20} />
                                    Report issues with GPS &amp; live camera proof
                                </li>
                                <li>
                                    <CheckCircle2 size={20} />
                                    AI auto-classifies &amp; prioritizes your complaint
                                </li>
                                <li>
                                    <CheckCircle2 size={20} />
                                    Track real-time status &amp; official notes
                                </li>
                            </>
                        )}
                    </ul>
                </section>

                {/* Unified Login Card */}
                <section className="reg-card">
                    <h2>Sign in to FixMyStreet</h2>
                    <p className="sub">
                        Choose your role below to continue.{" "}
                        {!isAdmin && (
                            <>
                                New citizen? <Link to="/register">Create an account</Link>
                            </>
                        )}
                    </p>

                    {/* Role Selection Cards */}
                    <div className="role-selector" role="radiogroup" aria-label="Select login role">
                        <button
                            type="button"
                            role="radio"
                            aria-checked={role === "citizen"}
                            className={`role-card ${role === "citizen" ? "active" : ""}`}
                            onClick={() => handleRoleSelect("citizen")}
                        >
                            <div className="role-card-top">
                                <span className="role-card-icon">
                                    <UserCheck size={20} />
                                </span>
                                <span className="role-card-check">
                                    {role === "citizen" && <Check size={12} strokeWidth={3} />}
                                </span>
                            </div>
                            <h3 className="role-card-title">Citizen</h3>
                            <p className="role-card-desc">
                                Report local problems and track your complaints.
                            </p>
                        </button>

                        <button
                            type="button"
                            role="radio"
                            aria-checked={role === "admin"}
                            className={`role-card ${role === "admin" ? "active" : ""}`}
                            onClick={() => handleRoleSelect("admin")}
                        >
                            <div className="role-card-top">
                                <span className="role-card-icon">
                                    <ShieldCheck size={20} />
                                </span>
                                <span className="role-card-check">
                                    {role === "admin" && <Check size={12} strokeWidth={3} />}
                                </span>
                            </div>
                            <h3 className="role-card-title">Admin</h3>
                            <p className="role-card-desc">
                                Manage complaints, departments, and status updates.
                            </p>
                        </button>
                    </div>

                    <form onSubmit={onSubmit} noValidate>
                        <div className="field">
                            <label htmlFor="email">
                                {isAdmin ? "Official Admin Email" : "Email Address"}
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                placeholder={isAdmin ? "admin123@gmail.com" : "you@example.com"}
                                value={values.email}
                                onChange={onChange}
                                aria-invalid={errors.email ? "true" : "false"}
                            />
                            {errors.email && (
                                <p className="err" role="alert">{errors.email}</p>
                            )}
                        </div>

                        <div className="field">
                            <label htmlFor="password">
                                {isAdmin ? "Administrative Password" : "Password"}
                            </label>
                            <div className="pw">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPw ? "text" : "password"}
                                    autoComplete="current-password"
                                    placeholder={isAdmin ? "Enter admin password" : "Enter your password"}
                                    value={values.password}
                                    onChange={onChange}
                                    aria-invalid={errors.password ? "true" : "false"}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPw((s) => !s)}
                                    aria-label={showPw ? "Hide password" : "Show password"}
                                    style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
                                >
                                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                                    {showPw ? "Hide" : "Show"}
                                </button>
                            </div>
                            {errors.password && (
                                <p className="err" role="alert">{errors.password}</p>
                            )}
                        </div>

                        <div className="options">
                            <label className="check" htmlFor="remember">
                                <input
                                    id="remember"
                                    name="remember"
                                    type="checkbox"
                                    checked={values.remember}
                                    onChange={onChange}
                                />
                                <span>Remember me</span>
                            </label>

                            <button
                                type="button"
                                className="forgot-btn"
                                onClick={() => setShowForgot((prev) => !prev)}
                            >
                                Forgot Password?
                            </button>
                        </div>

                        {showForgot && (
                            <div className="forgot-box" role="status">
                                <Lock size={14} style={{ verticalAlign: "middle", marginRight: "6px" }} />
                                {isAdmin
                                    ? "Municipal staff password resets are handled by your IT Administrator. Contact support@fixmystreet.local."
                                    : "Need to reset your password? Contact municipal support at support@fixmystreet.local with your registered email address."}
                            </div>
                        )}

                        {serverError && (
                            <p className="err server-err" role="alert">{serverError}</p>
                        )}

                        <button
                            className="go"
                            type="submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Signing in..."
                                : isAdmin
                                    ? "Login as Admin"
                                    : "Login as Citizen"}
                        </button>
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
                            <li><Link to="/login?role=citizen">Citizen Login</Link></li>
                            <li><Link to="/login?role=admin">Admin Login</Link></li>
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
                            <li>Electricity</li>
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

export default Login;
