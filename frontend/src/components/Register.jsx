import React, { useState } from "react";
import { Link } from "react-router-dom";
import "../style/Register.css";
import {
    Building2,
    CheckCircle2,
    ArrowRight,
    UserPlus,
    Camera,
    ClipboardList,
    Mail,
    Phone,
    MapPin
} from "lucide-react";

const API_URL = "/api/register/";

const initial = {
    name: "",
    email: "",
    phone: "",
    area: "",
    password: "",
    confirm: "",
    terms: false,
};

function strength(v) {
    let s = 0;
    if (v.length >= 8) s++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
    if (/\d/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v)) s++;
    return s;
}

function validate(v) {
    const e = {};

    if (v.name.trim().length < 2)
        e.name = "Enter your full name.";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
        e.email = "Enter a valid email address.";

    if (v.phone.trim() && !/^[+()\-\s\d]{7,15}$/.test(v.phone.trim()))
        e.phone = "Enter a valid phone number.";

    if (v.area.trim().length < 2)
        e.area = "Enter your ward or locality.";

    if (v.password.length < 8 || strength(v.password) < 3)
        e.password = "Use 8+ characters, uppercase, lowercase and a number.";

    if (!v.confirm || v.confirm !== v.password)
        e.confirm = "Passwords don't match.";

    return e;
}

const METER_COLORS = [
    "#dc2626",
    "#dc2626",
    "#d97706",
    "#65a30d",
    "#16a34a"
];

const STRENGTH_LABELS = ["", "Weak", "Fair", "Good", "Strong"];

const STEPS = [
    {
        icon: UserPlus,
        title: "Create your account",
        text: "Register with your email and your ward or locality so reports reach the right office."
    },
    {
        icon: Camera,
        title: "Report with photo & GPS",
        text: "Describe the problem, pin the exact spot and attach a photo. Our AI sorts it by type and urgency."
    },
    {
        icon: ClipboardList,
        title: "Track until it's fixed",
        text: "Follow every status change from submission to resolution and read the authority's notes."
    }
];

function Register() {
    const [values, setValues] = useState(initial);
    const [errors, setErrors] = useState({});
    const [showPw, setShowPw] = useState(false);
    const [loading, setLoading] = useState(false);
    const [serverError, setServerError] = useState("");
    const [done, setDone] = useState(false);

    const score = strength(values.password);

    const onChange = (e) => {
        const { name, type, value, checked } = e.target;

        setValues((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value
        }));

        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: undefined
            }));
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
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: values.name.trim(),
                    email: values.email.trim(),
                    phone: values.phone.trim(),
                    area: values.area.trim(),
                    password: values.password
                })
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(
                    data.detail || data.error || "Registration failed. Try again."
                );
            }

            // Registration successful — redirect to login
            window.location.href = "/login";
        } catch (err) {
            setServerError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const field = (id, label, props = {}, hint) => (
        <div className="field">
            <label htmlFor={id}>
                {label} {hint && <span className="hint">{hint}</span>}
            </label>

            <input
                id={id}
                name={id}
                value={values[id]}
                onChange={onChange}
                aria-invalid={errors[id] ? "true" : "false"}
                {...props}
            />

            {errors[id] && (
                <p className="err" role="alert">{errors[id]}</p>
            )}
        </div>
    );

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
                        <small>AI Civic Reporting</small>
                    </span>
                </Link>

                <nav className="reg-nav">
                    <Link to="/">Home</Link>
                    <Link to="/register" className="active-link">Register</Link>
                    <Link to="/login" className="nav-pill">Citizen Login</Link>
                    <Link to="/admin/login" className="nav-solid">
                        Admin Portal <ArrowRight size={14} />
                    </Link>
                </nav>
            </header>

            <main className="reg-main">
                {/* Intro side */}
                <section className="reg-intro">
                    <span className="hero-tag">JOIN YOUR COMMUNITY</span>

                    <h1>
                        See a problem?
                        <span>Report it.</span>
                    </h1>

                    <p>
                        Broken streetlights, blocked drains, potholes and
                        uncollected waste. Tell your local office once and
                        follow it until it's fixed.
                    </p>

                    <ul className="facts">
                        <li>
                            <CheckCircle2 size={20} />
                            Pin the exact spot and add a photo
                        </li>
                        <li>
                            <CheckCircle2 size={20} />
                            Reports are sorted by type and urgency
                        </li>
                        <li>
                            <CheckCircle2 size={20} />
                            Get updates when the status changes
                        </li>
                    </ul>
                </section>

                {/* Form card */}
                <section className="reg-card">
                    {done ? (
                        <div role="status">
                            <h2 className="ok">Account created!</h2>

                            <p className="sub">
                                Welcome, {values.name.trim().split(" ")[0]}.
                                Your account has been registered with{" "}
                                {values.email.trim()}.
                            </p>

                            <button
                                className="go"
                                type="button"
                                onClick={() => {
                                    setValues(initial);
                                    setErrors({});
                                    setDone(false);
                                }}
                            >
                                Register another account
                            </button>
                        </div>
                    ) : (
                        <>
                            <h2>Create your account</h2>

                            <p className="sub">
                                Already registered? <Link to="/login">Log in</Link>
                            </p>

                            <form onSubmit={onSubmit} noValidate>
                                {field("name", "Full name", {
                                    type: "text",
                                    autoComplete: "name"
                                })}

                                <div className="row">
                                    {field("email", "Email", {
                                        type: "email",
                                        autoComplete: "email"
                                    })}

                                    {field("phone", "Phone", {
                                        type: "tel",
                                        autoComplete: "tel"
                                    }, "(optional)")}
                                </div>

                                {field("area", "Your area", {
                                    type: "text",
                                    autoComplete: "address-level2"
                                }, "(ward or locality)")}

                                <div className="field">
                                    <label htmlFor="password">Password</label>

                                    <div className="pw">
                                        <input
                                            id="password"
                                            name="password"
                                            type={showPw ? "text" : "password"}
                                            autoComplete="new-password"
                                            value={values.password}
                                            onChange={onChange}
                                            aria-invalid={
                                                errors.password ? "true" : "false"
                                            }
                                        />

                                        <button
                                            type="button"
                                            onClick={() => setShowPw((s) => !s)}
                                        >
                                            {showPw ? "Hide" : "Show"}
                                        </button>
                                    </div>

                                    <div className="bar" aria-hidden="true">
                                        <i
                                            style={{
                                                width: values.password
                                                    ? `${Math.max(score, 1) * 25}%`
                                                    : "0%",
                                                background: METER_COLORS[score]
                                            }}
                                        />
                                    </div>

                                    {values.password && (
                                        <small className="strength-label">
                                            Strength: {STRENGTH_LABELS[Math.max(score, 1)]}
                                        </small>
                                    )}

                                    {errors.password && (
                                        <p className="err" role="alert">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                {field("confirm", "Confirm password", {
                                    type: showPw ? "text" : "password",
                                    autoComplete: "new-password"
                                })}

                                {serverError && (
                                    <p className="err server-err" role="alert">
                                        {serverError}
                                    </p>
                                )}

                                <button
                                    className="go"
                                    type="submit"
                                    disabled={loading}
                                >
                                    {loading
                                        ? "Creating account..."
                                        : "Create account"}
                                </button>
                            </form>
                        </>
                    )}
                </section>
            </main>

            {/* How it works */}
            <section className="reg-steps">
                <div className="section-heading">
                    <h2>How It Works</h2>
                    <p>From sign-up to a fixed street in three simple steps.</p>
                </div>

                <div className="steps-grid">
                    {STEPS.map(({ icon: Icon, title, text }, index) => (
                        <div className="step-card" key={title}>
                            <span className="step-number">{index + 1}</span>
                            <div className="step-icon">
                                <Icon size={26} />
                            </div>
                            <h3>{title}</h3>
                            <p>{text}</p>
                        </div>
                    ))}
                </div>
            </section>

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

export default Register;