import React, { useMemo, useState, useEffect, useRef } from "react";
import "../style/Dashboard.css";
import {
    Building2,
    LayoutDashboard,
    PlusCircle,
    FileText,
    Compass,
    Bell,
    User,
    LogOut,
    Layers,
    CheckCircle2,
    Clock,
    AlertTriangle,
    Calendar,
    Plus,
    ArrowRight,
    ArrowLeft,
    MapPin,
    ExternalLink,
    UploadCloud,
    Camera,
    RotateCcw,
    X,
    Sparkles,
    Trash2,
    Construction,
    Lightbulb,
    Droplets,
    Waves,
    Zap,
    HelpCircle,
    Search,
    Menu
} from "lucide-react";
import ChatWidget from "./ChatWidget";

const CATEGORIES = [
    "Garbage",
    "Damaged Roads",
    "Streetlights",
    "Water Leakage",
    "Drainage",
    "Electricity",
    "Other"
];

function getCategoryIcon(cat, size = 18) {
    switch (cat) {
        case "Garbage": return <Trash2 size={size} />;
        case "Damaged Roads": return <Construction size={size} />;
        case "Streetlights": return <Lightbulb size={size} />;
        case "Water Leakage": return <Droplets size={size} />;
        case "Drainage": return <Waves size={size} />;
        case "Electricity": return <Zap size={size} />;
        default: return <HelpCircle size={size} />;
    }
}

function clientAiGuess(title, desc) {
    const text = (title + " " + desc).toLowerCase();
    let cat = "Other";
    if (text.match(/garbage|trash|waste|dump|rubbish|stench|litter|refuse/)) cat = "Garbage";
    else if (text.match(/electricity|electric|power cut|power outage|power failure|no power|blackout|transformer/)) cat = "Electricity";
    else if (text.match(/drain|drainage|sewage|gutter|overflow|blocked drain|clogged drain/)) cat = "Drainage";
    else if (text.match(/water leak|pipe leak|pipe burst|burst pipe|water pipe|no water supply/)) cat = "Water Leakage";
    else if (text.match(/pothole|pavement|asphalt|broken road|road damage|road crack/)) cat = "Damaged Roads";
    else if (text.match(/streetlight|street light|lamp post|lamp|dark street|no light/)) cat = "Streetlights";
    else if (text.match(/water|leak|pipe|burst|flood/)) cat = "Water Leakage";
    else if (text.match(/pothole|road|pavement|crack/)) cat = "Damaged Roads";
    else if (text.match(/light|dark|pole|bulb/)) cat = "Streetlights";

    let pri = "Medium";
    if (text.match(/urgent|emergency|life threatening|dangerous|accident|fire|burst pipe|pipe burst|gas leak|collapse|collapsed|electric shock/)) pri = "Critical";
    else if (text.match(/severe|major|flooding|overflowing|overflow|no water supply|no electricity|power outage|power failure|weeks|long time|entire area|whole area|health hazard|disease/)) pri = "High";
    else if (text.match(/minor|small|slight|little|tiny|not urgent|occasionally/)) pri = "Low";

    return { cat, pri };
}

const PAGE_SUBTITLES = {
    "Report Problem": "Describe the issue and our AI will route it to the right department.",
    "My Reports": "Every complaint you have submitted, in one place.",
    "Track Reports": "Follow each complaint from submission to resolution.",
    "Notifications": "Latest updates regarding problems you reported.",
    "Profile": "Your verified account details."
};

function Dashboard() {
    const [user, setUser] = useState(null);
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [activePage, setActivePage] = useState("Dashboard");
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");
    const [showForm, setShowForm] = useState(false);
    const [selectedReport, setSelectedReport] = useState(null);
    const [message, setMessage] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);

    // Form state
    const [form, setForm] = useState({
        title: "",
        category: "Garbage",
        location: "",
        description: "",
    });

    // Image Upload & Live Camera state
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [uploadMode, setUploadMode] = useState("file");
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState("");
    const videoRef = useRef(null);
    const mediaStreamRef = useRef(null);
    const fileInputRef = useRef(null);

    // GPS Location state
    const [gpsLoading, setGpsLoading] = useState(false);
    const [gpsCoords, setGpsCoords] = useState(null);
    const [gpsError, setGpsError] = useState("");

    // Load logged in user and reports
    useEffect(() => {
        const storedUser = localStorage.getItem("civic_user");
        if (!storedUser) {
            window.location.href = "/login";
            return;
        }

        try {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            fetchUserReports(parsedUser.id);
        } catch {
            localStorage.removeItem("civic_user");
            window.location.href = "/login";
        }
    }, []);

    // Cleanup camera stream on unmount
    useEffect(() => {
        return () => {
            if (mediaStreamRef.current) {
                mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            }
        };
    }, []);

    // Attach stream to video element when camera becomes active
    useEffect(() => {
        if (isCameraActive && videoRef.current && mediaStreamRef.current) {
            videoRef.current.srcObject = mediaStreamRef.current;
        }
    }, [isCameraActive]);

    const fetchUserReports = async (userId) => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token") || "";
            const res = await fetch(`/api/complaints/?user_id=${userId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            if (res.status === 401 || res.status === 403) {
                localStorage.removeItem("civic_user");
                localStorage.removeItem("token");
                localStorage.removeItem("user_role");
                window.location.href = "/login";
                return;
            }
            if (res.ok) {
                const data = await res.json();
                setReports(data);
            }
        } catch (err) {
            console.error("Failed to load user complaints:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        stopCamera();
        localStorage.removeItem("civic_user");
        localStorage.removeItem("token");
        localStorage.removeItem("user_role");
        window.location.href = "/login";
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        } else {
            setImageFile(null);
            setImagePreview(null);
        }
    };

    // GPS Geolocation Handler
    const handleGetGpsLocation = () => {
        if (!navigator.geolocation) {
            setGpsError("Geolocation is not supported by your browser.");
            return;
        }

        setGpsLoading(true);
        setGpsError("");

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const lat = position.coords.latitude.toFixed(6);
                const lng = position.coords.longitude.toFixed(6);
                setGpsCoords({ lat, lng });

                try {
                    const controller = new AbortController();
                    const timeoutId = setTimeout(() => controller.abort(), 6000);
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
                        { signal: controller.signal }
                    );
                    clearTimeout(timeoutId);

                    if (res.ok) {
                        const data = await res.json();
                        const addr = data.address || {};
                        const parts = [
                            addr.road || addr.street,
                            addr.suburb || addr.neighbourhood || addr.residential,
                            addr.city || addr.town || addr.village || addr.county,
                            addr.state
                        ].filter(Boolean);

                        const formattedLoc = parts.length > 0
                            ? `${parts.join(", ")} (GPS: ${lat}, ${lng})`
                            : `${data.display_name?.split(",").slice(0, 3).join(",") || "Current Location"} (GPS: ${lat}, ${lng})`;

                        setForm((prev) => ({ ...prev, location: formattedLoc }));
                    } else {
                        setForm((prev) => ({ ...prev, location: `GPS: ${lat}, ${lng} (Near ${user.area})` }));
                    }
                } catch {
                    setForm((prev) => ({ ...prev, location: `GPS: ${lat}, ${lng} (Near ${user.area})` }));
                } finally {
                    setGpsLoading(false);
                }
            },
            (error) => {
                setGpsLoading(false);
                let msg = "Unable to retrieve your location.";
                if (error.code === 1) {
                    msg = "Location permission denied. Please allow GPS access in your browser settings.";
                } else if (error.code === 2) {
                    msg = "GPS position unavailable. Please type manually.";
                } else if (error.code === 3) {
                    msg = "Location request timed out. Please try again or type manually.";
                }
                setGpsError(msg);
            },
            { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
        );
    };

    // Live Camera Handlers
    const startCamera = async () => {
        setCameraError("");
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error("Live camera is not supported on this browser or requires HTTPS.");
            }

            if (mediaStreamRef.current) {
                mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            }

            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: "environment" },
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            });

            mediaStreamRef.current = stream;
            setIsCameraActive(true);

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            let msg = "Could not access device camera.";
            if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
                msg = "Camera permission was denied. Please allow camera permissions in your browser.";
            } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
                msg = "No camera found on this device.";
            } else {
                msg = err.message || msg;
            }
            setCameraError(msg);
            setIsCameraActive(false);
        }
    };

    const stopCamera = () => {
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            mediaStreamRef.current = null;
        }
        setIsCameraActive(false);
    };

    const capturePhoto = () => {
        if (!videoRef.current) return;
        const video = videoRef.current;
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
            if (blob) {
                const fileName = `camera_capture_${Date.now()}.jpg`;
                const file = new File([blob], fileName, { type: "image/jpeg" });
                setImageFile(file);
                setImagePreview(URL.createObjectURL(blob));
                stopCamera();
            }
        }, "image/jpeg", 0.9);
    };

    const stats = useMemo(() => [
        { label: "Total Reports", value: reports.length, icon: Layers, color: "blue", filter: "All" },
        { label: "Resolved", value: reports.filter((r) => r.status === "Resolved").length, icon: CheckCircle2, color: "green", filter: "Resolved" },
        { label: "In Progress", value: reports.filter((r) => r.status === "In Progress").length, icon: Clock, color: "orange", filter: "In Progress" },
        { label: "Pending", value: reports.filter((r) => r.status === "Pending").length, icon: AlertTriangle, color: "red", filter: "Pending" },
    ], [reports]);

    const filteredReports = useMemo(() => {
        return reports.filter((report) => {
            const matchesSearch = [
                report.id,
                report.title,
                report.category,
                report.location,
                report.description,
            ]
                .join(" ")
                .toLowerCase()
                .includes(search.toLowerCase());

            const matchesStatus = filter === "All" || report.status === filter;

            return matchesSearch && matchesStatus;
        });
    }, [reports, search, filter]);

    function openReportForm() {
        setMessage("");
        setShowForm(true);
        setActivePage("Report Problem");
        setSelectedReport(null);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!user) return;

        setSubmitting(true);
        setMessage("");

        try {
            const formData = new FormData();
            formData.append("user_id", user.id);
            formData.append("title", form.title.trim());
            formData.append("category", form.category);
            formData.append("location", form.location.trim() || user.area);
            formData.append("description", form.description.trim());
            if (imageFile) {
                formData.append("image", imageFile);
            }

            const token = localStorage.getItem("token") || "";
            const res = await fetch("/api/complaints/", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.error || "Failed to submit complaint.");
            }

            const newComplaint = await res.json();
            setReports((prev) => [newComplaint, ...prev]);

            setForm({ title: "", category: "Garbage", location: "", description: "" });
            setImageFile(null);
            setImagePreview(null);
            setGpsCoords(null);
            setGpsError("");
            stopCamera();
            setShowForm(false);
            setActivePage("My Reports");
            setFilter("All");
            setSearch("");
            setMessage(`Complaint #${newComplaint.id} submitted! AI classified as "${newComplaint.ai_category}" with "${newComplaint.ai_priority}" priority.`);
        } catch (err) {
            setMessage(`Error: ${err.message}`);
        } finally {
            setSubmitting(false);
        }
    }

    function navigateTo(page) {
        stopCamera();
        setMenuOpen(false);
        setActivePage(page);
        setSelectedReport(null);
        setShowForm(false);
        setFilter("All");
        setSearch("");

        if (page === "Report Problem") {
            openReportForm();
        }
    }

    // Called by ChatWidget when user clicks "Continue to Report Problem"
    // draft: { title, category, location, description }
    function handleChatRedirect(draft) {
        stopCamera();
        setMenuOpen(false);
        setSelectedReport(null);
        setSearch("");
        setFilter("All");
        setMessage("");

        // Pre-fill the form with chatbot-collected data
        setForm({
            title: draft.title || "",
            category: draft.category || "Other",
            location: draft.location || "",
            description: draft.description || "",
        });
        setImageFile(null);
        setImagePreview(null);
        setGpsCoords(null);
        setGpsError("");

        setShowForm(true);
        setActivePage("Report Problem");
    }

    function statusClass(status) {
        return (status || "pending").toLowerCase().replace(" ", "-");
    }

    const aiPreview = clientAiGuess(form.title, form.description);

    const navigation = [
        { label: "Dashboard", icon: LayoutDashboard },
        { label: "Report Problem", icon: PlusCircle },
        { label: "My Reports", icon: FileText },
        { label: "Track Reports", icon: Compass },
        { label: "Notifications", icon: Bell },
        { label: "Profile", icon: User },
    ];

    const mainNav = navigation.filter(
        (item) => item.label !== "Notifications" && item.label !== "Profile"
    );

    if (!user) {
        return null;
    }

    const todayLabel = new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
    const showSummary = !showForm && !selectedReport && activePage !== "Notifications" && activePage !== "Profile";

    return (
        <div className="dashboard-app">
            {/* Top Navigation Bar */}
            <header className="topbar">
                <div className="topbar-inner">
                    <div className="brand" onClick={() => navigateTo("Dashboard")}>
                        <span className="brand-icon">
                            <Building2 size={20} />
                        </span>
                        <span>
                            <strong>FixMyStreet Local</strong>
                            <small>Citizen Portal</small>
                        </span>
                    </div>

                    <nav className={`topnav ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
                        {mainNav.map((item) => (
                            <button
                                key={item.label}
                                className={`nav-item ${activePage === item.label ? "active" : ""}`}
                                onClick={() => navigateTo(item.label)}
                            >
                                {item.label}
                            </button>
                        ))}
                        <button className="nav-item mobile-only" onClick={() => navigateTo("Notifications")}>
                            Notifications
                        </button>
                        <button className="nav-item mobile-only" onClick={() => navigateTo("Profile")}>
                            Profile
                        </button>
                        <button className="nav-item mobile-only signout-link" onClick={handleLogout}>
                            Sign Out
                        </button>
                    </nav>

                    <div className="topbar-actions">
                        <button
                            className={`icon-btn ${activePage === "Notifications" ? "active" : ""}`}
                            onClick={() => navigateTo("Notifications")}
                            aria-label="Notifications"
                            title="Notifications"
                        >
                            <Bell size={18} />
                            {reports.length > 0 && (
                                <span className="notification-count">{reports.length}</span>
                            )}
                        </button>

                        <button
                            className={`user-chip ${activePage === "Profile" ? "active" : ""}`}
                            onClick={() => navigateTo("Profile")}
                            title="View profile"
                        >
                            <span className="avatar">
                                {(user.name || "U").charAt(0).toUpperCase()}
                            </span>
                            <span className="user-chip-name">{user.name}</span>
                        </button>

                        <button className="signout-button" onClick={handleLogout}>
                            <LogOut size={15} /> Sign Out
                        </button>

                        <button
                            className="menu-toggle"
                            onClick={() => setMenuOpen((open) => !open)}
                            aria-label="Toggle menu"
                            aria-expanded={menuOpen}
                        >
                            {menuOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                    </div>
                </div>
            </header>

            <main className="dashboard-main">
                {/* Hero (Dashboard) or page banner (other pages) */}
                {activePage === "Dashboard" ? (
                    <section className="hero">
                        <div className="hero-content">
                            <span className="hero-tag">CITIZEN CIVIC PORTAL</span>
                            <h1>
                                Welcome back, {user.name}
                                <span>Let's keep {user.area} clean and safe</span>
                            </h1>
                            <p>
                                Report problems, follow their progress and see what authorities are doing
                                about the issues you raised.
                            </p>
                            <div className="hero-buttons">
                                <button className="btn-primary" onClick={openReportForm}>
                                    Report a Problem
                                </button>
                                <button className="btn-secondary" onClick={() => navigateTo("Track Reports")}>
                                    Track Complaints
                                </button>
                            </div>
                        </div>

                        <div className="hero-image">
                            <div className="image-icon">
                                <Calendar size={40} />
                            </div>
                            <h3>{todayLabel}</h3>
                            <p>{user.area}</p>
                            <p>{user.email}</p>
                        </div>
                    </section>
                ) : (
                    <section className="page-banner">
                        <h1>{activePage}</h1>
                        <p>{PAGE_SUBTITLES[activePage]}</p>
                    </section>
                )}

                {message && (
                    <div className="notice-wrap">
                        <div className="notice" role="status">
                            <span>{message}</span>
                            <button onClick={() => setMessage("")} aria-label="Dismiss">
                                <X size={16} />
                            </button>
                        </div>
                    </div>
                )}

                {/* Complaint summary */}
                {showSummary && (
                    <section className="dash-section">
                        <div className="section-heading">
                            <h2>Your Complaint Summary</h2>
                            <p>Select a card to see those complaints.</p>
                        </div>

                        <div className="stats-grid">
                            {stats.map((stat) => {
                                const StatIcon = stat.icon;
                                return (
                                    <button
                                        key={stat.label}
                                        className="stat-card"
                                        onClick={() => {
                                            setFilter(stat.filter);
                                            setActivePage("My Reports");
                                        }}
                                    >
                                        <span className={`stat-icon ${stat.color}`}>
                                            <StatIcon size={26} />
                                        </span>
                                        <strong>{stat.value}</strong>
                                        <small>{stat.label}</small>
                                        <span className="stat-link">
                                            View details <ArrowRight size={13} />
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* Dashboard: map + recent submissions */}
                {showSummary && activePage === "Dashboard" && (
                    <section className="dash-section dash-band">
                        <div className="section-heading">
                            <h2>Your Area at a Glance</h2>
                            <p>Recent activity around {user.area}.</p>
                        </div>

                        <div className="content-grid">
                            <div className="panel map-panel">
                                <div className="panel-heading">
                                    <h2>
                                        <MapPin size={20} className="inline-icon" />
                                        Your Area: {user.area}
                                    </h2>
                                    <button onClick={() => navigateTo("Track Reports")}>
                                        Track complaints <ArrowRight size={14} />
                                    </button>
                                </div>
                                <div className="map-placeholder">
                                    <span className="map-road road-one" />
                                    <span className="map-road road-two" />
                                    <span className="map-water" />
                                    <span className="map-label">{user.area?.toUpperCase() || "ZONE"}</span>
                                    <span className="map-pin pin-one">!</span>
                                    <span className="map-pin pin-two">✓</span>
                                    <div className="map-caption">
                                        <strong>Area Civic Grid</strong>
                                        <small>Active monitoring in {user.area}</small>
                                    </div>
                                </div>
                                <div className="map-legend">
                                    <span>🔴 Critical</span>
                                    <span>🟠 High</span>
                                    <span>🟡 Medium</span>
                                    <span>🟢 Resolved</span>
                                </div>
                            </div>

                            <div className="panel reports-panel">
                                <div className="panel-heading">
                                    <h2>Recent Submissions</h2>
                                    <button onClick={() => navigateTo("My Reports")}>
                                        View all ({reports.length}) <ArrowRight size={14} />
                                    </button>
                                </div>

                                {reports.length === 0 ? (
                                    <div className="empty-block">
                                        <p>You haven't reported any problems yet.</p>
                                        <button className="primary-button compact" onClick={openReportForm}>
                                            <Plus size={15} /> Report Your First Problem
                                        </button>
                                    </div>
                                ) : (
                                    reports.slice(0, 5).map((report) => (
                                        <button
                                            className="report-row"
                                            key={report.id}
                                            onClick={() => setSelectedReport(report)}
                                        >
                                            <span className="report-thumb">
                                                {report.image ? (
                                                    <img
                                                        src={report.image}
                                                        alt=""
                                                        style={{ width: "32px", height: "32px", borderRadius: "6px", objectFit: "cover" }}
                                                    />
                                                ) : (
                                                    getCategoryIcon(report.category, 20)
                                                )}
                                            </span>
                                            <span className="report-info">
                                                <strong>{report.title}</strong>
                                                <small>{report.location}</small>
                                                <small>#{report.id} · {new Date(report.created_at).toLocaleDateString()}</small>
                                            </span>
                                            <span className={`status ${statusClass(report.status)}`}>
                                                {report.status}
                                            </span>
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {/* Call to action (Dashboard only) */}
                {showSummary && activePage === "Dashboard" && (
                    <section className="home-cta">
                        <h2>Spotted a Problem in Your Area?</h2>
                        <p>Report it with GPS and a photo, and we will route it to the right team.</p>
                        <button className="btn-cta" onClick={openReportForm}>
                            Report a Problem <ArrowRight size={16} />
                        </button>
                    </section>
                )}

                {/* Notifications */}
                {activePage === "Notifications" && (
                    <section className="dash-section">
                        <div className="panel notification-panel">
                            <h2>Complaint Activity &amp; Notifications</h2>
                            {reports.length === 0 ? (
                                <p className="muted-text">No notifications yet. Once you submit complaints, authority updates will appear here.</p>
                            ) : (
                                reports.map((report) => (
                                    <div className="notification-row" key={report.id}>
                                        <span className="notification-dot" />
                                        <div>
                                            <strong>{report.title}</strong>
                                            <p>
                                                Complaint #{report.id} · Status: <strong>{report.status}</strong> · {new Date(report.created_at).toLocaleDateString()}
                                            </p>
                                            {report.admin_notes && (
                                                <p style={{ color: "#1d6fe8", marginTop: "4px" }}>
                                                    Authority note: <em>"{report.admin_notes}"</em>
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                )}

                {/* Profile */}
                {activePage === "Profile" && (
                    <section className="dash-section">
                        <div className="panel profile-panel">
                            <div className="avatar large">
                                {(user.name || "U").charAt(0).toUpperCase()}
                            </div>
                            <h2>Citizen Profile</h2>
                            <p>Your verified account details in FixMyStreet Local.</p>
                            <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "15px" }}>
                                <label>
                                    Full Name
                                    <input value={user.name} readOnly style={{ background: "#f8fafc" }} />
                                </label>
                                <label>
                                    Registered Email
                                    <input value={user.email} readOnly style={{ background: "#f8fafc" }} />
                                </label>
                                <label>
                                    Phone Number
                                    <input value={user.phone || "Not provided"} readOnly style={{ background: "#f8fafc" }} />
                                </label>
                                <label>
                                    Locality / Ward Area
                                    <input value={user.area} readOnly style={{ background: "#f8fafc" }} />
                                </label>
                                <label>
                                    Total Issues Reported
                                    <input value={`${reports.length} complaints submitted`} readOnly style={{ background: "#f8fafc" }} />
                                </label>
                            </div>
                        </div>
                    </section>
                )}

                {/* Report Problem Form with GPS & Live Camera */}
                {showForm && activePage !== "Notifications" && activePage !== "Profile" && (
                    <section className="dash-section">
                        <div className="panel form-panel">
                            <div className="panel-heading">
                                <h2>Report a Local Problem</h2>
                                <button
                                    onClick={() => { stopCamera(); setShowForm(false); setActivePage("Dashboard"); }}
                                >
                                    Cancel <X size={15} />
                                </button>
                            </div>
                            <p>Provide details of the civic issue. Our AI engine will analyze and prioritize it for authorities.</p>

                            <form onSubmit={handleSubmit} className="problem-form">
                                <label>
                                    Problem Title *
                                    <input
                                        value={form.title}
                                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                                        placeholder="e.g. Broken streetlight causing darkness at junction"
                                        required
                                    />
                                </label>

                                <label>
                                    Category *
                                    <select
                                        value={form.category}
                                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                                    >
                                        {CATEGORIES.map((cat) => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </label>

                                {/* Location Input with Auto-Detect GPS Button */}
                                <div>
                                    <label style={{ display: "block", marginBottom: "6px" }}>
                                        Location / Landmark *
                                    </label>
                                    <div className="location-input-group">
                                        <input
                                            value={form.location}
                                            onChange={(e) => setForm({ ...form, location: e.target.value })}
                                            placeholder={`Specific street or landmark (default: ${user.area})`}
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="gps-btn"
                                            onClick={handleGetGpsLocation}
                                            disabled={gpsLoading}
                                            title="Auto-detect current GPS location"
                                        >
                                            <MapPin size={15} />
                                            {gpsLoading ? "Acquiring GPS..." : "Use GPS"}
                                        </button>
                                    </div>

                                    {gpsCoords && (
                                        <div className="gps-badge">
                                            <CheckCircle2 size={14} color="#15803d" />
                                            <span>GPS Locked: {gpsCoords.lat}, {gpsCoords.lng}</span>
                                            <a
                                                href={`https://www.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                style={{ display: "inline-flex", alignItems: "center", gap: "2px" }}
                                            >
                                                View on Map <ExternalLink size={12} />
                                            </a>
                                        </div>
                                    )}

                                    {gpsError && (
                                        <small style={{ color: "#dc2626", display: "block", marginTop: "4px" }}>
                                            ⚠ {gpsError}
                                        </small>
                                    )}
                                </div>

                                <label>
                                    Problem Description *
                                    <textarea
                                        value={form.description}
                                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                                        placeholder="Explain what is wrong, how long it has been there, and any hazards..."
                                        rows="4"
                                        required
                                    />
                                </label>

                                {/* Image Upload & Live Camera Feature */}
                                <div>
                                    <label style={{ display: "block", marginBottom: "8px" }}>
                                        Upload Photo / Proof of Problem (optional)
                                    </label>

                                    {/* Hidden file input triggered by the upload button */}
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        style={{ display: "none" }}
                                    />

                                    {!imagePreview && !isCameraActive && (
                                        <div style={{
                                            border: "2px dashed #cbd5e1",
                                            borderRadius: "12px",
                                            background: "#f8fafc",
                                            padding: "24px 16px",
                                            textAlign: "center",
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            gap: "14px"
                                        }}>
                                            <UploadCloud size={36} style={{ color: "#94a3b8" }} />
                                            <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
                                                Add a photo of the problem to help us resolve it faster
                                            </p>
                                            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center" }}>
                                                <button
                                                    type="button"
                                                    className="gps-btn"
                                                    onClick={() => fileInputRef.current && fileInputRef.current.click()}
                                                >
                                                    <UploadCloud size={15} /> Upload from Device
                                                </button>
                                                <button
                                                    type="button"
                                                    className="gps-btn"
                                                    style={{ background: "#1e40af" }}
                                                    onClick={() => { setUploadMode("camera"); startCamera(); }}
                                                >
                                                    <Camera size={15} /> Use Live Camera
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {uploadMode === "camera" && !imagePreview && isCameraActive && (
                                        <div>
                                            <div className="camera-box">
                                                <video
                                                    ref={videoRef}
                                                    autoPlay
                                                    playsInline
                                                    muted
                                                    className="camera-video"
                                                />
                                                <div className="camera-viewfinder" />
                                                <div className="camera-controls">
                                                    <button type="button" className="camera-snap-btn" onClick={capturePhoto}>
                                                        <Camera size={17} /> Snap Photo
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="camera-close-btn"
                                                        onClick={stopCamera}
                                                        style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
                                                    >
                                                        Cancel <X size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                            {cameraError && (
                                                <small style={{ color: "#dc2626", display: "block", marginTop: "6px" }}>
                                                    ⚠ {cameraError}
                                                </small>
                                            )}
                                        </div>
                                    )}

                                    {imagePreview && (
                                        <div style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "14px",
                                            padding: "12px",
                                            background: "#f1f5f9",
                                            borderRadius: "8px",
                                            marginTop: "6px",
                                            border: "1px solid #cbd5e1"
                                        }}>
                                            <img
                                                src={imagePreview}
                                                alt="Preview"
                                                style={{
                                                    width: "80px",
                                                    height: "80px",
                                                    objectFit: "cover",
                                                    borderRadius: "6px",
                                                    border: "1px solid #cbd5e1"
                                                }}
                                            />
                                            <div>
                                                <strong style={{ display: "block", color: "#0a2a5e" }}>
                                                    {uploadMode === "camera" ? "📷 Camera Photo Captured" : "📁 File Selected:"}
                                                </strong>
                                                <small style={{ color: "#64748b" }}>{imageFile?.name || "photo.jpg"}</small>
                                                <div style={{ display: "flex", gap: "12px", marginTop: "6px" }}>
                                                    {uploadMode === "camera" ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setImageFile(null);
                                                                setImagePreview(null);
                                                                startCamera();
                                                            }}
                                                            style={{
                                                                background: "none",
                                                                border: "none",
                                                                color: "#1d6fe8",
                                                                fontSize: "12px",
                                                                cursor: "pointer",
                                                                padding: 0,
                                                                fontWeight: "700",
                                                                display: "inline-flex",
                                                                alignItems: "center",
                                                                gap: "4px"
                                                            }}
                                                        >
                                                            <RotateCcw size={13} /> Retake Photo
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => fileInputRef.current && fileInputRef.current.click()}
                                                            style={{
                                                                background: "none",
                                                                border: "none",
                                                                color: "#1d6fe8",
                                                                fontSize: "12px",
                                                                cursor: "pointer",
                                                                padding: 0,
                                                                fontWeight: "700",
                                                                display: "inline-flex",
                                                                alignItems: "center",
                                                                gap: "4px"
                                                            }}
                                                        >
                                                            <RotateCcw size={13} /> Change File
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setImageFile(null);
                                                            setImagePreview(null);
                                                        }}
                                                        style={{
                                                            background: "none",
                                                            border: "none",
                                                            color: "#dc2626",
                                                            fontSize: "12px",
                                                            cursor: "pointer",
                                                            padding: 0,
                                                            fontWeight: "700",
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "4px"
                                                        }}
                                                    >
                                                        <X size={13} /> Remove Photo
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* AI Live Auto-Triage Indicator */}
                                <div style={{
                                    background: "linear-gradient(135deg, #eff6ff 0%, #e0f2fe 100%)",
                                    border: "1px solid #bfdbfe",
                                    borderRadius: "10px",
                                    padding: "14px 18px",
                                    margin: "12px 0",
                                    fontSize: "14px"
                                }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "700", color: "#1d4ed8" }}>
                                        <Sparkles size={18} />
                                        <span>AI Live Classification Preview</span>
                                    </div>
                                    <div style={{ marginTop: "6px", color: "#334155" }}>
                                        Suggested Category: <strong>{aiPreview.cat}</strong> |
                                        Predicted Urgency: <strong style={{ color: aiPreview.pri === "Critical" ? "#dc2626" : "#ea580c" }}>{aiPreview.pri}</strong>
                                    </div>
                                    <small style={{ color: "#64748b" }}>
                                        The backend AI will calculate confidence scores and forward this to the appropriate municipal team.
                                    </small>
                                </div>

                                <button type="submit" className="primary-button" disabled={submitting}>
                                    {submitting ? "Uploading & Submitting..." : "Submit Complaint with AI"}
                                </button>
                            </form>
                        </div>
                    </section>
                )}

                {/* Complaint Details View */}
                {selectedReport && !showForm && (
                    <section className="dash-section">
                        <div className="panel detail-panel">
                            <div className="panel-heading">
                                <h2>Complaint #{selectedReport.id} Details</h2>
                                <button onClick={() => setSelectedReport(null)}>
                                    <ArrowLeft size={15} /> Back to List
                                </button>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "10px" }}>
                                <p><strong>Title:</strong> {selectedReport.title}</p>
                                <div>
                                    <strong>Location:</strong>
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", marginLeft: "6px" }}>
                                        <MapPin size={15} color="#2563eb" /> {selectedReport.location}
                                    </span>
                                    {(() => {
                                        const match = selectedReport.location?.match(/GPS:\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
                                        if (match) {
                                            return (
                                                <a
                                                    href={`https://www.google.com/maps?q=${match[1]},${match[2]}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    style={{
                                                        fontSize: "12px",
                                                        color: "#1d6fe8",
                                                        fontWeight: "700",
                                                        marginLeft: "8px",
                                                        textDecoration: "underline",
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: "3px"
                                                    }}
                                                >
                                                    View on Google Maps <ExternalLink size={12} />
                                                </a>
                                            );
                                        }
                                        return null;
                                    })()}
                                </div>
                                <p>
                                    <strong>Category:</strong>
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", marginLeft: "6px" }}>
                                        {getCategoryIcon(selectedReport.category, 16)} {selectedReport.category}
                                    </span>
                                </p>
                                <p><strong>Submitted Date:</strong> {new Date(selectedReport.created_at).toLocaleString()}</p>
                                <p><strong>Full Description:</strong></p>
                                <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                                    {selectedReport.description}
                                </div>

                                {selectedReport.image && (
                                    <div>
                                        <strong style={{ display: "block", marginBottom: "8px" }}>Attached Photo Evidence:</strong>
                                        <div style={{
                                            border: "1px solid #e2e8f0",
                                            borderRadius: "10px",
                                            overflow: "hidden",
                                            maxWidth: "480px",
                                            background: "#000"
                                        }}>
                                            <img
                                                src={selectedReport.image}
                                                alt="Complaint photo"
                                                style={{ width: "100%", maxHeight: "340px", objectFit: "contain", display: "block" }}
                                            />
                                        </div>
                                    </div>
                                )}

                                <div style={{
                                    background: "#eff6ff",
                                    padding: "14px",
                                    borderRadius: "10px",
                                    border: "1px solid #bfdbfe",
                                    display: "grid",
                                    gridTemplateColumns: "1fr 1fr",
                                    gap: "10px"
                                }}>
                                    <div>
                                        <strong>Reported Category:</strong>
                                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "3px", fontWeight: "600", color: "#1e293b" }}>
                                            {getCategoryIcon(selectedReport.category)} {selectedReport.category}
                                        </div>
                                    </div>
                                    <div>
                                        <strong>AI Detected Category:</strong>
                                        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "3px", color: "#1d4ed8", fontWeight: "700" }}>
                                            <Sparkles size={16} color="#1d6fe8" /> {selectedReport.ai_category || selectedReport.category}
                                        </div>
                                    </div>
                                    <div style={{ gridColumn: "1 / -1", borderTop: "1px solid #dbeafe", paddingTop: "8px", display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                                        <span>AI Priority: <strong style={{ color: selectedReport.ai_priority === "Critical" ? "#dc2626" : selectedReport.ai_priority === "High" ? "#ea580c" : "#1d4ed8" }}>{selectedReport.ai_priority || selectedReport.priority}</strong></span>
                                        <span style={{ color: "#059669", fontWeight: "600" }}>{selectedReport.ai_confidence > 0 ? `AI Confidence: ${Math.round(selectedReport.ai_confidence * 100)}%` : ""}</span>
                                    </div>
                                </div>

                                <p>
                                    <strong>Current Status:</strong>{" "}
                                    <span className={`status ${statusClass(selectedReport.status)}`}>
                                        {selectedReport.status}
                                    </span>
                                </p>

                                {selectedReport.admin_notes && (
                                    <div style={{
                                        background: "#fffbeb",
                                        border: "1px solid #fde68a",
                                        padding: "12px",
                                        borderRadius: "8px",
                                        color: "#92400e"
                                    }}>
                                        <strong>Official Authority Response:</strong>
                                        <p style={{ margin: "4px 0 0 0" }}>{selectedReport.admin_notes}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {/* All / Track Reports Table */}
                {showSummary && activePage !== "Dashboard" && (
                    <section className="dash-section dash-band">
                        <div className="panel all-reports-panel">
                            <div className="panel-heading">
                                <h2>
                                    {activePage === "Track Reports" ? "Track Your Complaints" : "My Complaint History"}
                                </h2>
                                <button className="primary-button compact" onClick={openReportForm}>
                                    <Plus size={15} /> Report Problem
                                </button>
                            </div>

                            <div className="report-controls">
                                <div className="search-box">
                                    <Search size={16} className="search-icon" />
                                    <input
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Search by title, category, location or ID..."
                                    />
                                </div>
                                <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                                    {["All", "Pending", "In Progress", "Resolved", "Rejected"].map((status) => (
                                        <option key={status} value={status}>{status}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Complaint ID</th>
                                            <th>Problem</th>
                                            <th>Location</th>
                                            <th>Photo</th>
                                            <th>Submitted</th>
                                            <th>AI Triage</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredReports.map((report) => (
                                            <tr key={report.id}>
                                                <td><strong>#{report.id}</strong></td>
                                                <td>
                                                    <strong>{report.title}</strong>
                                                    <small className="table-category" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                                        {getCategoryIcon(report.category, 13)} {report.category}
                                                    </small>
                                                </td>
                                                <td>
                                                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                                        <MapPin size={13} color="#2563eb" /> {report.location}
                                                    </div>
                                                </td>
                                                <td>
                                                    {report.image ? (
                                                        <img
                                                            src={report.image}
                                                            alt="proof"
                                                            style={{
                                                                width: "36px",
                                                                height: "36px",
                                                                borderRadius: "6px",
                                                                objectFit: "cover",
                                                                border: "1px solid #cbd5e1"
                                                            }}
                                                        />
                                                    ) : (
                                                        <span style={{ color: "#94a3b8", fontSize: "12px" }}>None</span>
                                                    )}
                                                </td>
                                                <td>{new Date(report.created_at).toLocaleDateString()}</td>
                                                <td>
                                                    <span style={{
                                                        fontSize: "12px",
                                                        background: "#eff6ff",
                                                        color: "#1d6fe8",
                                                        padding: "3px 8px",
                                                        borderRadius: "6px",
                                                        fontWeight: "600",
                                                        display: "inline-flex",
                                                        alignItems: "center",
                                                        gap: "4px"
                                                    }}>
                                                        <Sparkles size={11} /> {report.ai_priority || report.priority}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`status ${statusClass(report.status)}`}>
                                                        {report.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button className="text-button" onClick={() => setSelectedReport(report)} style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                                        Track <ArrowRight size={13} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {filteredReports.length === 0 && (
                                            <tr>
                                                <td colSpan="8" className="empty-state">
                                                    {loading ? "Loading complaints from database..." : "No matching complaints found."}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>
                )}
            </main>

            {/* Footer */}
            <footer className="home-footer">
                <h3>FixMyStreet Local</h3>
                <p>AI-Based Local Problem Reporting System</p>
                <p>© 2026 FixMyStreet Local. All rights reserved.</p>
            </footer>

            {/* AI Civic Assistant -- floating chatbot */}
            <ChatWidget user={user} onRedirectToReport={handleChatRedirect} />
        </div>
    );
}

export default Dashboard;