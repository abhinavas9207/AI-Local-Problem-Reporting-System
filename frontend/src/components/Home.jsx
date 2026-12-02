import React from "react";
import { Link } from "react-router-dom";
import "../style/Home.css";
import {
    Building2,
    Bot,
    MapPin,
    ClipboardList,
    Building,
    Trash2,
    Construction,
    Lightbulb,
    Droplets,
    Waves,
    HelpCircle,
    ArrowRight
} from "lucide-react";

function Home() {
    return (
        <div className="home-page">
            {/* Top Navigation Bar */}
            <header style={{
                position: "sticky",
                top: 0,
                zIndex: 1000,
                background: "#0a2a5e",
                color: "white",
                padding: "16px 8%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                boxShadow: "0 4px 15px rgba(10, 42, 94, 0.15)"
            }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "8px",
                        background: "#1d6fe8",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "white"
                    }}>
                        <Building2 size={20} />
                    </div>
                    <div>
                        <strong style={{ fontSize: "18px", letterSpacing: "-0.3px", display: "block" }}>
                            FixMyStreet Local
                        </strong>
                        <small style={{ color: "#93c5fd", fontSize: "11px", fontWeight: "600" }}>
                            AI CIVIC REPORTING
                        </small>
                    </div>
                </div>

                <nav style={{ display: "flex", alignItems: "center", gap: "22px" }}>
                    <Link to="/" style={{ color: "white", textDecoration: "none", fontWeight: "600", fontSize: "14px" }}>
                        Home
                    </Link>
                    <Link to="/register" style={{ color: "#dbeafe", textDecoration: "none", fontWeight: "600", fontSize: "14px" }}>
                        Register
                    </Link>
                    <Link to="/login" style={{
                        background: "#1d6fe8",
                        color: "white",
                        textDecoration: "none",
                        fontWeight: "700",
                        fontSize: "14px",
                        padding: "8px 18px",
                        borderRadius: "8px",
                        boxShadow: "0 2px 8px rgba(29, 111, 232, 0.4)",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px"
                    }}>
                        Login <ArrowRight size={14} />
                    </Link>
                </nav>
            </header>

            {/* Hero Section */}
            <section className="hero">
                <div className="hero-content">
                    <span className="hero-tag">
                        AI-POWERED CIVIC REPORTING
                    </span>

                    <h1>
                        Make Your Community
                        <span> Better Together</span>
                    </h1>

                    <p>
                        Report local problems, track complaints, and help
                        authorities create a cleaner and safer community.
                        Our AI system automatically identifies issues and prioritizes
                        complaints efficiently.
                    </p>

                    <div className="hero-buttons">
                        <Link to="/register" className="btn-primary">
                            Report a Problem
                        </Link>

                        <Link to="/login" className="btn-secondary">
                            Track Complaint
                        </Link>
                    </div>
                </div>

                <div className="hero-image">
                    <div className="image-icon" style={{ display: "flex", justifyContent: "center", marginBottom: "15px" }}>
                        <Building2 size={64} color="#bfdbfe" />
                    </div>
                    <h3>Better Streets, Better Living</h3>
                    <p>Every report helps build a cleaner, safer community.</p>
                </div>
            </section>

            {/* Features Section */}
            <section className="features">
                <div className="section-heading">
                    <h2>How Our System Helps</h2>
                    <p>
                        Simple reporting with intelligent complaint management.
                    </p>
                </div>

                <div className="feature-container">
                    <div className="feature-card">
                        <div className="feature-icon" style={{ color: "#1d6fe8" }}>
                            <Bot size={34} />
                        </div>
                        <h3>AI Classification</h3>
                        <p>
                            Automatically identify complaint categories
                            and predict priority using natural language AI.
                        </p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon" style={{ color: "#2563eb" }}>
                            <MapPin size={34} />
                        </div>
                        <h3>Location Tracking</h3>
                        <p>
                            Provide ward and street details to help municipal authorities
                            reach problem spots quickly.
                        </p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon" style={{ color: "#0284c7" }}>
                            <ClipboardList size={34} />
                        </div>
                        <h3>Complaint Tracking</h3>
                        <p>
                            Monitor complaint status in real-time from submission
                            to verification and final resolution.
                        </p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon" style={{ color: "#0a2a5e" }}>
                            <Building size={34} />
                        </div>
                        <h3>Department Assignment</h3>
                        <p>
                            Automated routing to sanitation, roads, electricity, or water
                            departments for action.
                        </p>
                    </div>
                </div>
            </section>

            {/* Complaint Categories */}
            <section className="categories">
                <div className="section-heading">
                    <h2>What Can You Report?</h2>
                    <p>Select a problem affecting your local area.</p>
                </div>

                <div className="category-container">
                    <div className="category-card">
                        <span style={{ color: "#1d6fe8", display: "flex", alignItems: "center" }}>
                            <Trash2 size={28} />
                        </span>
                        <h3>Garbage</h3>
                    </div>

                    <div className="category-card">
                        <span style={{ color: "#d97706", display: "flex", alignItems: "center" }}>
                            <Construction size={28} />
                        </span>
                        <h3>Damaged Roads</h3>
                    </div>

                    <div className="category-card">
                        <span style={{ color: "#eab308", display: "flex", alignItems: "center" }}>
                            <Lightbulb size={28} />
                        </span>
                        <h3>Streetlights</h3>
                    </div>

                    <div className="category-card">
                        <span style={{ color: "#0284c7", display: "flex", alignItems: "center" }}>
                            <Droplets size={28} />
                        </span>
                        <h3>Water Leakage</h3>
                    </div>

                    <div className="category-card">
                        <span style={{ color: "#059669", display: "flex", alignItems: "center" }}>
                            <Waves size={28} />
                        </span>
                        <h3>Drainage</h3>
                    </div>

                    <div className="category-card">
                        <span style={{ color: "#64748b", display: "flex", alignItems: "center" }}>
                            <HelpCircle size={28} />
                        </span>
                        <h3>Other Issues</h3>
                    </div>
                </div>
            </section>

            {/* Call to Action */}
            <section className="home-cta">
                <h2>Have a Problem in Your Area?</h2>
                <p>
                    Report it today and help make your neighbourhood better.
                </p>

                <Link to="/register" className="btn-cta" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    Get Started <ArrowRight size={16} />
                </Link>
            </section>

            {/* Footer */}
            <footer className="home-footer">
                <h3>FixMyStreet Local</h3>
                <p>
                    AI-Based Local Problem Reporting System
                </p>
                <p>© 2026 FixMyStreet Local. All rights reserved.</p>
            </footer>
        </div>
    );
}

export default Home;
