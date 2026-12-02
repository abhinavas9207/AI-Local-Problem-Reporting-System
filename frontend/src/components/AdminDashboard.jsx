import React, { useState, useEffect, useMemo } from 'react';
import "../style/AdminDashboard.css";
import {
    Landmark,
    ShieldCheck,
    LogOut,
    BarChart3,
    ClipboardList,
    Users,
    Bot,
    Sparkles,
    Layers,
    Clock,
    Wrench,
    CheckCircle2,
    XCircle,
    MapPin,
    Trash2,
    Save,
    ExternalLink,
    X,
    Search,
    ArrowRight,
    Check,
    HelpCircle,
    Droplets,
    Waves,
    Lightbulb,
    Construction,
    Zap
} from 'lucide-react';

function getCategoryIcon(cat) {
    switch (cat) {
        case "Garbage": return <Trash2 size={16} />;
        case "Damaged Roads": return <Construction size={16} />;
        case "Streetlights": return <Lightbulb size={16} />;
        case "Water Leakage": return <Droplets size={16} />;
        case "Drainage": return <Waves size={16} />;
        case "Electricity": return <Zap size={16} />;
        default: return <HelpCircle size={16} />;
    }
}

function AdminDashboard() {
    const [activeTab, setActiveTab] = useState("overview");
    const [stats, setStats] = useState(null);
    const [complaints, setComplaints] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Filters
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [priorityFilter, setPriorityFilter] = useState("All");

    // Modal
    const [selectedComplaint, setSelectedComplaint] = useState(null);

    // Editable draft states for complaints in the table
    const [editStates, setEditStates] = useState({});

    // Check admin auth
    useEffect(() => {
        const token = localStorage.getItem("admin_token");
        const rawAdmin = localStorage.getItem("admin_user");
        let isAdmin = false;
        try {
            isAdmin = Boolean(token && rawAdmin && JSON.parse(rawAdmin)?.role === "admin");
        } catch {
            isAdmin = false;
        }
        if (!isAdmin) {
            window.location.href = "/login?role=admin";
            return;
        }
        fetchData();
    }, []);

    const getAdminHeaders = (extra = {}) => ({
        Authorization: `Bearer ${localStorage.getItem("admin_token") || ""}`,
        ...extra,
    });

    const fetchData = async () => {
        setLoading(true);
        setError("");
        try {
            const headers = getAdminHeaders();
            const [statsRes, complaintsRes, usersRes] = await Promise.all([
                fetch("/api/stats/", { headers }),
                fetch("/api/complaints/", { headers }),
                fetch("/api/users/", { headers })
            ]);

            if (statsRes.status === 401 || statsRes.status === 403 || complaintsRes.status === 401 || complaintsRes.status === 403) {
                localStorage.removeItem("admin_token");
                localStorage.removeItem("admin_user");
                localStorage.removeItem("user_role");
                window.location.href = "/login?role=admin";
                return;
            }

            if (!statsRes.ok || !complaintsRes.ok || !usersRes.ok) {
                throw new Error("Failed to load admin records from server.");
            }

            const statsData = await statsRes.json();
            const complaintsData = await complaintsRes.json();
            const usersData = await usersRes.json();

            setStats(statsData);
            setComplaints(complaintsData);
            setUsers(usersData);

            // Initialize edit states
            const drafts = {};
            complaintsData.forEach(c => {
                drafts[c.id] = {
                    status: c.status,
                    priority: c.priority,
                    admin_notes: c.admin_notes || ""
                };
            });
            setEditStates(drafts);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("admin_token");
        localStorage.removeItem("admin_user");
        localStorage.removeItem("user_role");
        window.location.href = "/login?role=admin";
    };

    const handleDraftChange = (id, field, value) => {
        setEditStates(prev => ({
            ...prev,
            [id]: {
                ...prev[id],
                [field]: value
            }
        }));
    };

    const handleSaveComplaint = async (id) => {
        const draft = editStates[id];
        if (!draft) return;

        try {
            const res = await fetch(`/api/complaints/${id}/update/`, {
                method: "PUT",
                headers: getAdminHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify(draft)
            });

            if (!res.ok) {
                throw new Error("Failed to update complaint.");
            }

            const updated = await res.json();
            setComplaints(prev => prev.map(c => c.id === id ? updated : c));
            setSuccessMsg(`Complaint #${id} updated successfully.`);
            setTimeout(() => setSuccessMsg(""), 4000);

            // Refresh stats in background
            const sRes = await fetch("/api/stats/", { headers: getAdminHeaders() });
            if (sRes.ok) setStats(await sRes.json());
        } catch (err) {
            alert(err.message);
        }
    };

    const handleDeleteComplaint = async (id) => {
        if (!window.confirm(`Are you sure you want to delete Complaint #${id}?`)) {
            return;
        }

        try {
            const res = await fetch(`/api/complaints/${id}/delete/`, {
                method: "DELETE",
                headers: getAdminHeaders(),
            });

            if (!res.ok) {
                throw new Error("Failed to delete complaint.");
            }

            setComplaints(prev => prev.filter(c => c.id !== id));
            setSuccessMsg(`Complaint #${id} deleted.`);
            setTimeout(() => setSuccessMsg(""), 4000);

            // Refresh stats in background
            const sRes = await fetch("/api/stats/", { headers: getAdminHeaders() });
            if (sRes.ok) setStats(await sRes.json());
        } catch (err) {
            alert(err.message);
        }
    };

    const filteredComplaints = useMemo(() => {
        return complaints.filter(c => {
            const matchesSearch = [
                c.id,
                c.title,
                c.description,
                c.location,
                c.user_name,
                c.user_email,
                c.category,
                c.ai_category
            ].some(field => String(field || '').toLowerCase().includes(search.toLowerCase()));

            const matchesStatus = statusFilter === "All" || c.status === statusFilter;
            const matchesCategory = categoryFilter === "All" || c.category === categoryFilter;
            const matchesPriority = priorityFilter === "All" || c.priority === priorityFilter;

            return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
        });
    }, [complaints, search, statusFilter, categoryFilter, priorityFilter]);

    return (
        <div className="admin-app">
            {/* Topbar */}
            <header className="admin-topbar">
                <div className="admin-brand">
                    <div className="admin-brand-icon">
                        <Landmark size={22} />
                    </div>
                    <div className="admin-brand-text">
                        <h2>FixMyStreet Local</h2>
                        <span>Municipal Administration Console</span>
                    </div>
                </div>

                <div className="admin-topbar-right">
                    <div className="admin-badge">
                        <ShieldCheck size={14} /> Official Admin Access
                    </div>
                    <button className="admin-logout-btn" onClick={handleLogout} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <LogOut size={15} /> Sign Out
                    </button>
                </div>
            </header>

            {/* Sidebar */}
            <aside className="admin-sidebar">
                <div className="admin-menu">
                    <button
                        className={`admin-nav-item ${activeTab === "overview" ? "active" : ""}`}
                        onClick={() => setActiveTab("overview")}
                    >
                        <span className="admin-nav-icon"><BarChart3 size={18} /></span>
                        Overview & Stats
                    </button>

                    <button
                        className={`admin-nav-item ${activeTab === "complaints" ? "active" : ""}`}
                        onClick={() => setActiveTab("complaints")}
                    >
                        <span className="admin-nav-icon"><ClipboardList size={18} /></span>
                        All Complaints ({complaints.length})
                    </button>

                    <button
                        className={`admin-nav-item ${activeTab === "citizens" ? "active" : ""}`}
                        onClick={() => setActiveTab("citizens")}
                    >
                        <span className="admin-nav-icon"><Users size={18} /></span>
                        Citizens Directory ({users.length})
                    </button>

                    <button
                        className={`admin-nav-item ${activeTab === "ai" ? "active" : ""}`}
                        onClick={() => setActiveTab("ai")}
                    >
                        <span className="admin-nav-icon"><Bot size={18} /></span>
                        AI Analytics & Routing
                    </button>
                </div>


            </aside>

            {/* Main Content */}
            <main className="admin-main">
                {successMsg && (
                    <div style={{
                        background: '#ecfdf5',
                        border: '1px solid #6ee7b7',
                        color: '#065f46',
                        padding: '12px 18px',
                        borderRadius: '10px',
                        marginBottom: '20px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}>
                        <Check size={16} /> {successMsg}
                    </div>
                )}

                {error && (
                    <div style={{
                        background: '#fef2f2',
                        border: '1px solid #fca5a5',
                        color: '#991b1b',
                        padding: '12px 18px',
                        borderRadius: '10px',
                        marginBottom: '20px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}>
                        <X size={16} /> {error}
                    </div>
                )}

                {/* OVERVIEW TAB */}
                {activeTab === "overview" && (
                    <div>
                        <div className="admin-header">
                            <h1>Executive Overview</h1>
                            <p>Real-time civic status and issue resolution monitor.</p>
                        </div>

                        <div className="admin-stats-grid">
                            <div className="admin-stat-card">
                                <div className="admin-stat-icon total">
                                    <Layers size={24} />
                                </div>
                                <div className="admin-stat-info">
                                    <h3>{stats?.total_complaints ?? complaints.length}</h3>
                                    <span>Total Complaints</span>
                                </div>
                            </div>

                            <div className="admin-stat-card">
                                <div className="admin-stat-icon pending">
                                    <Clock size={24} />
                                </div>
                                <div className="admin-stat-info">
                                    <h3>{stats?.pending ?? 0}</h3>
                                    <span>Pending Verification</span>
                                </div>
                            </div>

                            <div className="admin-stat-card">
                                <div className="admin-stat-icon progress">
                                    <Wrench size={24} />
                                </div>
                                <div className="admin-stat-info">
                                    <h3>{stats?.in_progress ?? 0}</h3>
                                    <span>In Progress</span>
                                </div>
                            </div>

                            <div className="admin-stat-card">
                                <div className="admin-stat-icon resolved">
                                    <CheckCircle2 size={24} />
                                </div>
                                <div className="admin-stat-info">
                                    <h3>{stats?.resolved ?? 0}</h3>
                                    <span>Resolved</span>
                                </div>
                            </div>

                            <div className="admin-stat-card">
                                <div className="admin-stat-icon rejected">
                                    <XCircle size={24} />
                                </div>
                                <div className="admin-stat-info">
                                    <h3>{stats?.rejected ?? 0}</h3>
                                    <span>Rejected</span>
                                </div>
                            </div>

                            <div className="admin-stat-card">
                                <div className="admin-stat-icon users">
                                    <Users size={24} />
                                </div>
                                <div className="admin-stat-info">
                                    <h3>{stats?.total_users ?? users.length}</h3>
                                    <span>Registered Citizens</span>
                                </div>
                            </div>
                        </div>

                        {/* Recent Complaints Preview */}
                        <div className="admin-panel">
                            <div className="admin-panel-top">
                                <h2>Recent Influx of Complaints</h2>
                                <button
                                    className="btn-save-sm"
                                    onClick={() => setActiveTab("complaints")}
                                >
                                    Manage All ({complaints.length}) <ArrowRight size={14} />
                                </button>
                            </div>

                            <div className="admin-table-wrap">
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Title</th>
                                            <th>Citizen</th>
                                            <th>User Category</th>
                                            <th>AI Predicted Category</th>
                                            <th>Priority</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {complaints.slice(0, 6).map(c => (
                                            <tr key={c.id}>
                                                <td><strong>#{c.id}</strong></td>
                                                <td>
                                                    <strong>{c.title}</strong>
                                                    <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                                        <MapPin size={12} /> {c.location}
                                                    </div>
                                                </td>
                                                <td>
                                                    {c.user_name}
                                                    <div style={{ fontSize: '12px', color: '#64748b' }}>{c.user_email}</div>
                                                </td>
                                                <td>
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '600', color: '#1e293b' }}>
                                                        {getCategoryIcon(c.category)} {c.category}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                                        <span className="ai-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', width: 'fit-content' }}>
                                                            <Sparkles size={12} /> {c.ai_category || "Unclassified"}
                                                        </span>
                                                        {c.ai_confidence > 0 && (
                                                            <span style={{ fontSize: '11px', color: '#059669', fontWeight: '600' }}>
                                                                {Math.round(c.ai_confidence * 100)}% confidence
                                                            </span>
                                                        )}
                                                        {c.ai_category && c.ai_category !== c.category && (
                                                            <span style={{ fontSize: '10px', color: '#c2410c', background: '#fff7ed', padding: '1px 5px', borderRadius: '4px', border: '1px solid #fed7aa', width: 'fit-content', fontWeight: '600' }}>
                                                                ≠ User ({c.category})
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className={`badge-priority priority-${(c.priority || 'medium').toLowerCase()}`}>
                                                        {c.priority}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`badge-status badge-${(c.status || 'pending').toLowerCase().replace(' ', '-')}`}>
                                                        {c.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                        {complaints.length === 0 && (
                                            <tr>
                                                <td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                                                    No complaints in the system yet.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* ALL COMPLAINTS TAB */}
                {activeTab === "complaints" && (
                    <div className="admin-panel">
                        <div className="admin-panel-top">
                            <div>
                                <h2>Complaints Management & Action Console</h2>
                                <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '14px' }}>
                                    Inspect citizen submissions, view uploaded photos, modify status/priority, and write dispatch notes.
                                </p>
                            </div>

                            <div className="admin-filters">
                                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                                    <Search size={15} style={{ position: 'absolute', left: '10px', color: '#94a3b8', pointerEvents: 'none' }} />
                                    <input
                                        type="text"
                                        className="admin-search-input"
                                        style={{ paddingLeft: '32px' }}
                                        placeholder="Search title, citizen, location, ID..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>

                                <select
                                    className="admin-select"
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                >
                                    <option value="All">All Statuses</option>
                                    <option value="Pending">Pending</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Resolved">Resolved</option>
                                    <option value="Rejected">Rejected</option>
                                </select>

                                <select
                                    className="admin-select"
                                    value={categoryFilter}
                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                >
                                    <option value="All">All Categories</option>
                                    <option value="Garbage">Garbage</option>
                                    <option value="Damaged Roads">Damaged Roads</option>
                                    <option value="Streetlights">Streetlights</option>
                                    <option value="Water Leakage">Water Leakage</option>
                                    <option value="Drainage">Drainage</option>
                                    <option value="Other">Other</option>
                                </select>

                                <select
                                    className="admin-select"
                                    value={priorityFilter}
                                    onChange={(e) => setPriorityFilter(e.target.value)}
                                >
                                    <option value="All">All Priorities</option>
                                    <option value="Critical">Critical</option>
                                    <option value="High">High</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Low">Low</option>
                                </select>
                            </div>
                        </div>

                        <div className="admin-table-wrap">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Citizen Details</th>
                                        <th>Complaint & Location</th>
                                        <th>Photo</th>
                                        <th>User Category</th>
                                        <th>AI Predicted Category</th>
                                        <th>Status (Edit)</th>
                                        <th>Priority (Edit)</th>
                                        <th>Admin Notes</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredComplaints.map(c => {
                                        const draft = editStates[c.id] || {
                                            status: c.status,
                                            priority: c.priority,
                                            admin_notes: c.admin_notes || ""
                                        };

                                        return (
                                            <tr key={c.id}>
                                                <td>
                                                    <strong>#{c.id}</strong>
                                                    <div style={{ fontSize: '11px', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                                                        {new Date(c.created_at).toLocaleDateString()}
                                                    </div>
                                                </td>

                                                <td>
                                                    <strong>{c.user_name}</strong>
                                                    <div style={{ fontSize: '12px', color: '#64748b' }}>{c.user_email}</div>
                                                </td>

                                                <td style={{ maxWidth: '240px' }}>
                                                    <strong>{c.title}</strong>
                                                    <div style={{ fontSize: '12px', color: '#2563eb', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                                        <MapPin size={12} /> {c.location}
                                                    </div>
                                                    <div style={{ fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {c.description}
                                                    </div>
                                                    <button
                                                        onClick={() => setSelectedComplaint(c)}
                                                        style={{
                                                            background: 'none',
                                                            border: 'none',
                                                            color: '#1d6fe8',
                                                            padding: 0,
                                                            fontSize: '11px',
                                                            cursor: 'pointer',
                                                            textDecoration: 'underline',
                                                            fontWeight: '600'
                                                        }}
                                                    >
                                                        Read Full Details
                                                    </button>
                                                </td>

                                                <td>
                                                    {c.image ? (
                                                        <img
                                                            src={c.image}
                                                            alt="Proof"
                                                            onClick={() => setSelectedComplaint(c)}
                                                            style={{
                                                                width: '38px',
                                                                height: '38px',
                                                                borderRadius: '6px',
                                                                objectFit: 'cover',
                                                                cursor: 'pointer',
                                                                border: '1px solid #cbd5e1'
                                                            }}
                                                            title="Click to view full photo"
                                                        />
                                                    ) : (
                                                        <span style={{ color: '#94a3b8', fontSize: '12px' }}>None</span>
                                                    )}
                                                </td>

                                                <td>
                                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '600', color: '#1e293b' }}>
                                                        {getCategoryIcon(c.category)} {c.category}
                                                    </div>
                                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>Citizen Selected</div>
                                                </td>

                                                <td>
                                                    <div className="ai-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                                        <Sparkles size={12} /> {c.ai_category || "Unclassified"}
                                                    </div>
                                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>
                                                        AI Priority: <strong>{c.ai_priority || c.priority}</strong>
                                                    </div>
                                                    <div style={{ fontSize: '11px', color: '#059669', fontWeight: '600' }}>
                                                        Confidence: {c.ai_confidence > 0 ? Math.round(c.ai_confidence * 100) + "%" : "N/A"}
                                                    </div>
                                                    {c.ai_category && c.ai_category !== c.category && (
                                                        <div style={{ fontSize: '10px', color: '#c2410c', background: '#fff7ed', padding: '2px 6px', borderRadius: '4px', border: '1px solid #fed7aa', display: 'inline-block', marginTop: '4px', fontWeight: '600' }}>
                                                            ⚠ Differs from user ({c.category})
                                                        </div>
                                                    )}
                                                </td>

                                                <td>
                                                    <select
                                                        className="admin-select"
                                                        style={{ padding: '6px 10px', fontSize: '13px' }}
                                                        value={draft.status}
                                                        onChange={(e) => handleDraftChange(c.id, 'status', e.target.value)}
                                                    >
                                                        <option value="Pending">Pending</option>
                                                        <option value="In Progress">In Progress</option>
                                                        <option value="Resolved">Resolved</option>
                                                        <option value="Rejected">Rejected</option>
                                                    </select>
                                                </td>

                                                <td>
                                                    <select
                                                        className="admin-select"
                                                        style={{ padding: '6px 10px', fontSize: '13px' }}
                                                        value={draft.priority}
                                                        onChange={(e) => handleDraftChange(c.id, 'priority', e.target.value)}
                                                    >
                                                        <option value="Low">Low</option>
                                                        <option value="Medium">Medium</option>
                                                        <option value="High">High</option>
                                                        <option value="Critical">Critical</option>
                                                    </select>
                                                </td>

                                                <td>
                                                    <input
                                                        type="text"
                                                        value={draft.admin_notes}
                                                        placeholder="Add authority note / assignment..."
                                                        onChange={(e) => handleDraftChange(c.id, 'admin_notes', e.target.value)}
                                                        style={{
                                                            padding: '6px 10px',
                                                            borderRadius: '6px',
                                                            border: '1px solid #cbd5e1',
                                                            fontSize: '13px',
                                                            width: '180px'
                                                        }}
                                                    />
                                                </td>

                                                <td style={{ whiteSpace: 'nowrap' }}>
                                                    <button
                                                        className="btn-save-sm"
                                                        onClick={() => handleSaveComplaint(c.id)}
                                                        title="Save Status & Notes"
                                                    >
                                                        <Save size={13} /> Save
                                                    </button>

                                                    <button
                                                        className="btn-del-sm"
                                                        onClick={() => handleDeleteComplaint(c.id)}
                                                        title="Delete Complaint"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}

                                    {filteredComplaints.length === 0 && (
                                        <tr>
                                            <td colSpan="9" style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                                                No complaints match the selected filters.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* CITIZENS DIRECTORY TAB */}
                {activeTab === "citizens" && (
                    <div className="admin-panel">
                        <div className="admin-panel-top">
                            <div>
                                <h2>Registered Citizens Directory</h2>
                                <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '14px' }}>
                                    All citizens with registered accounts in the local reporting portal.
                                </p>
                            </div>
                        </div>

                        <div className="admin-table-wrap">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>Citizen ID</th>
                                        <th>Full Name</th>
                                        <th>Email Address</th>
                                        <th>Phone Number</th>
                                        <th>Registered Ward / Area</th>
                                        <th>Account Created</th>
                                        <th>Complaints Filed</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map(u => (
                                        <tr key={u.id}>
                                            <td><strong>#{u.id}</strong></td>
                                            <td>
                                                <strong style={{ color: '#0a2a5e' }}>{u.name}</strong>
                                            </td>
                                            <td>{u.email}</td>
                                            <td>{u.phone || "—"}</td>
                                            <td>
                                                <span style={{
                                                    background: '#eff6ff',
                                                    color: '#1d6fe8',
                                                    padding: '4px 10px',
                                                    borderRadius: '6px',
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px'
                                                }}>
                                                    <MapPin size={12} /> {u.area}
                                                </span>
                                            </td>
                                            <td>{new Date(u.created_at).toLocaleDateString()}</td>
                                            <td>
                                                <strong>{u.complaint_count ?? 0}</strong> complaints
                                            </td>
                                        </tr>
                                    ))}
                                    {users.length === 0 && (
                                        <tr>
                                            <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                                                No registered citizens found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* AI ANALYTICS TAB */}
                {activeTab === "ai" && (
                    <div>
                        <div className="admin-header">
                            <h1>AI Classification &amp; Automated Triage</h1>
                            <p>Live AI prediction accuracy, category distribution, and per-complaint intelligence.</p>
                        </div>

                        {/* AI Summary Cards */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                            <div style={{ background: 'linear-gradient(135deg,#eff6ff,#e0f2fe)', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '18px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#1d4ed8', marginBottom: '6px', textTransform: 'uppercase' }}>Avg. AI Confidence</div>
                                <div style={{ fontSize: '28px', fontWeight: '800', color: '#0a2a5e' }}>{stats?.avg_confidence ? Math.round(stats.avg_confidence * 100) + '%' : 'N/A'}</div>
                                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>across all classified complaints</div>
                            </div>
                            <div style={{ background: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '18px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#15803d', marginBottom: '6px', textTransform: 'uppercase' }}>AI–Human Agreement</div>
                                <div style={{ fontSize: '28px', fontWeight: '800', color: '#0a2a5e' }}>{stats?.ai_match_rate !== undefined ? stats.ai_match_rate + '%' : 'N/A'}</div>
                                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>AI category matches user category</div>
                            </div>
                            <div style={{ background: 'linear-gradient(135deg,#fefce8,#fef9c3)', border: '1px solid #fde68a', borderRadius: '12px', padding: '18px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#a16207', marginBottom: '6px', textTransform: 'uppercase' }}>Total Classified</div>
                                <div style={{ fontSize: '28px', fontWeight: '800', color: '#0a2a5e' }}>{complaints.filter(c => c.ai_confidence > 0).length}</div>
                                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>of {complaints.length} total complaints</div>
                            </div>
                            <div style={{ background: 'linear-gradient(135deg,#fdf4ff,#fae8ff)', border: '1px solid #e9d5ff', borderRadius: '12px', padding: '18px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#7c3aed', marginBottom: '6px', textTransform: 'uppercase' }}>Critical Flagged</div>
                                <div style={{ fontSize: '28px', fontWeight: '800', color: '#dc2626' }}>{complaints.filter(c => c.ai_priority === 'Critical').length}</div>
                                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>AI-predicted critical priority</div>
                            </div>
                        </div>

                        <div className="analytics-grid">
                            {/* AI Category Breakdown */}
                            <div className="analytics-card">
                                <h3><Sparkles size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />AI-Predicted Categories</h3>
                                {stats?.ai_by_category && Object.entries(stats.ai_by_category)
                                    .filter(([, count]) => count > 0)
                                    .sort((a, b) => b[1] - a[1])
                                    .map(([cat, count]) => {
                                        const total = stats.total_complaints || 1;
                                        const pct = Math.round((count / total) * 100);
                                        return (
                                            <div key={cat} className="analytics-row">
                                                <span style={{ width: '155px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    {getCategoryIcon(cat)} {cat}
                                                </span>
                                                <div className="analytics-bar-bg">
                                                    <div className="analytics-bar-fill" style={{ width: `${pct}%`, background: '#2563eb' }}></div>
                                                </div>
                                                <span style={{ fontWeight: '700', width: '60px', textAlign: 'right' }}>
                                                    {count} ({pct}%)
                                                </span>
                                            </div>
                                        );
                                    })}
                                {stats?.ai_by_category && Object.values(stats.ai_by_category).every(v => v === 0) && (
                                    <p style={{ color: '#94a3b8', textAlign: 'center', marginTop: '16px' }}>No AI-classified complaints yet.</p>
                                )}
                            </div>

                            {/* AI Priority Breakdown */}
                            <div className="analytics-card">
                                <h3><Bot size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />AI-Predicted Priority</h3>
                                {stats?.ai_by_priority && Object.entries(stats.ai_by_priority)
                                    .filter(([, count]) => count > 0)
                                    .map(([pri, count]) => {
                                        const total = stats.total_complaints || 1;
                                        const pct = Math.round((count / total) * 100);
                                        const color = pri === 'Critical' ? '#dc2626' : pri === 'High' ? '#ea580c' : pri === 'Medium' ? '#f59e0b' : '#10b981';
                                        return (
                                            <div key={pri} className="analytics-row">
                                                <span style={{ width: '130px', fontWeight: '600', color }}>{pri}</span>
                                                <div className="analytics-bar-bg">
                                                    <div className="analytics-bar-fill" style={{ width: `${pct}%`, background: color }}></div>
                                                </div>
                                                <span style={{ fontWeight: '700', width: '60px', textAlign: 'right' }}>
                                                    {count} ({pct}%)
                                                </span>
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>

                        {/* Per-complaint AI prediction table */}
                        <div className="analytics-card" style={{ marginTop: '20px' }}>
                            <h3><Sparkles size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />Per-Complaint AI Predictions</h3>
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                                    <thead>
                                        <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                                            <th style={{ padding: '10px 12px', fontWeight: '700', color: '#475569' }}>#</th>
                                            <th style={{ padding: '10px 12px', fontWeight: '700', color: '#475569' }}>Title</th>
                                            <th style={{ padding: '10px 12px', fontWeight: '700', color: '#475569' }}>User Category</th>
                                            <th style={{ padding: '10px 12px', fontWeight: '700', color: '#1d4ed8' }}>AI Category</th>
                                            <th style={{ padding: '10px 12px', fontWeight: '700', color: '#475569' }}>User Priority</th>
                                            <th style={{ padding: '10px 12px', fontWeight: '700', color: '#1d4ed8' }}>AI Priority</th>
                                            <th style={{ padding: '10px 12px', fontWeight: '700', color: '#059669' }}>Confidence</th>
                                            <th style={{ padding: '10px 12px', fontWeight: '700', color: '#475569' }}>Match</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {complaints.slice().reverse().map((c, i) => {
                                            const catMatch = c.ai_category && c.ai_category === c.category;
                                            const priMatch = c.ai_priority && c.ai_priority === c.priority;
                                            return (
                                                <tr key={c.id} style={{ background: i % 2 === 0 ? '#fff' : '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                                    <td style={{ padding: '10px 12px', color: '#94a3b8', fontWeight: '600' }}>#{c.id}</td>
                                                    <td style={{ padding: '10px 12px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: '600', color: '#0a2a5e' }}>{c.title}</td>
                                                    <td style={{ padding: '10px 12px', color: '#334155' }}>{c.category}</td>
                                                    <td style={{ padding: '10px 12px' }}>
                                                        {c.ai_category ? (
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#eff6ff', color: '#1d4ed8', padding: '3px 8px', borderRadius: '20px', fontWeight: '600', fontSize: '12px' }}>
                                                                <Sparkles size={11} /> {c.ai_category}
                                                            </span>
                                                        ) : <span style={{ color: '#94a3b8' }}>—</span>}
                                                    </td>
                                                    <td style={{ padding: '10px 12px', color: '#334155' }}>{c.priority}</td>
                                                    <td style={{ padding: '10px 12px' }}>
                                                        {c.ai_priority ? (
                                                            <span style={{ fontWeight: '700', fontSize: '12px', color: c.ai_priority === 'Critical' ? '#dc2626' : c.ai_priority === 'High' ? '#ea580c' : c.ai_priority === 'Medium' ? '#d97706' : '#059669' }}>
                                                                {c.ai_priority}
                                                            </span>
                                                        ) : <span style={{ color: '#94a3b8' }}>—</span>}
                                                    </td>
                                                    <td style={{ padding: '10px 12px', color: '#059669', fontWeight: '700' }}>
                                                        {c.ai_confidence > 0 ? Math.round(c.ai_confidence * 100) + '%' : '—'}
                                                    </td>
                                                    <td style={{ padding: '10px 12px' }}>
                                                        {c.ai_category ? (
                                                            catMatch && priMatch
                                                                ? <span style={{ color: '#059669', fontWeight: '700' }}>✓ Full</span>
                                                                : catMatch
                                                                    ? <span style={{ color: '#f59e0b', fontWeight: '600', fontSize: '12px' }}>~Cat</span>
                                                                    : priMatch
                                                                        ? <span style={{ color: '#f59e0b', fontWeight: '600', fontSize: '12px' }}>~Pri</span>
                                                                        : <span style={{ color: '#dc2626', fontWeight: '600', fontSize: '12px' }}>✗ Diff</span>
                                                        ) : <span style={{ color: '#94a3b8' }}>—</span>}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                {complaints.length === 0 && (
                                    <p style={{ textAlign: 'center', color: '#94a3b8', padding: '24px' }}>No complaints yet.</p>
                                )}
                            </div>
                        </div>

                    </div>
                )}


                {/* COMPLAINT DETAIL MODAL */}
                {selectedComplaint && (
                    <div className="modal-overlay" onClick={() => setSelectedComplaint(null)}>
                        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                <h2 style={{ margin: 0, color: '#0a2a5e' }}>Complaint Details #{selectedComplaint.id}</h2>
                                <button
                                    onClick={() => setSelectedComplaint(null)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                                >
                                    <X size={22} />
                                </button>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '15px' }}>
                                <div>
                                    <strong style={{ color: '#475569', display: 'block', fontSize: '13px' }}>TITLE</strong>
                                    <div style={{ fontSize: '17px', fontWeight: '700', color: '#0a2a5e' }}>{selectedComplaint.title}</div>
                                </div>

                                <div>
                                    <strong style={{ color: '#475569', display: 'block', fontSize: '13px' }}>LOCATION</strong>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <MapPin size={15} color="#2563eb" /> {selectedComplaint.location}
                                        </span>
                                        {(() => {
                                            const match = selectedComplaint.location?.match(/GPS:\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
                                            if (match) {
                                                return (
                                                    <a
                                                        href={`https://www.google.com/maps?q=${match[1]},${match[2]}`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        style={{
                                                            fontSize: '12px',
                                                            color: '#1d6fe8',
                                                            fontWeight: '700',
                                                            textDecoration: 'underline',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '3px'
                                                        }}
                                                    >
                                                        Open in Google Maps <ExternalLink size={12} />
                                                    </a>
                                                );
                                            }
                                            return null;
                                        })()}
                                    </div>
                                </div>

                                <div>
                                    <strong style={{ color: '#475569', display: 'block', fontSize: '13px' }}>DESCRIPTION</strong>
                                    <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', color: '#334155', lineHeight: '1.6' }}>
                                        {selectedComplaint.description}
                                    </div>
                                </div>

                                {selectedComplaint.image && (
                                    <div>
                                        <strong style={{ color: '#475569', display: 'block', fontSize: '13px', marginBottom: '6px' }}>UPLOADED PHOTO EVIDENCE</strong>
                                        <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#000', maxHeight: '360px', textAlign: 'center' }}>
                                            <img
                                                src={selectedComplaint.image}
                                                alt="Complaint proof"
                                                style={{ maxWidth: '100%', maxHeight: '360px', objectFit: 'contain', display: 'inline-block' }}
                                            />
                                        </div>
                                    </div>
                                )}

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                    <div>
                                        <strong style={{ color: '#475569', display: 'block', fontSize: '13px' }}>CITIZEN</strong>
                                        <div>{selectedComplaint.user_name} ({selectedComplaint.user_email})</div>
                                    </div>
                                    <div>
                                        <strong style={{ color: '#475569', display: 'block', fontSize: '13px' }}>SUBMISSION DATE</strong>
                                        <div>{new Date(selectedComplaint.created_at).toLocaleString()}</div>
                                    </div>
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr',
                                    gap: '14px',
                                    background: '#f8fafc',
                                    padding: '14px',
                                    borderRadius: '10px',
                                    border: '1px solid #e2e8f0'
                                }}>
                                    <div style={{ background: '#fff', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                                        <strong style={{ color: '#475569', display: 'block', fontSize: '12px', letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '6px' }}>
                                            User Selected Category
                                        </strong>
                                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            {getCategoryIcon(selectedComplaint.category)} {selectedComplaint.category}
                                        </div>
                                        <small style={{ color: '#64748b', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                                            Category manually picked by citizen on form
                                        </small>
                                    </div>

                                    <div style={{ background: '#eff6ff', padding: '12px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                                        <strong style={{ color: '#1d4ed8', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '6px' }}>
                                            <Sparkles size={13} /> AI Predicted Category
                                        </strong>
                                        <div style={{ fontSize: '16px', fontWeight: '800', color: '#1e40af', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <Bot size={18} /> {selectedComplaint.ai_category || "Unclassified"}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#059669', fontWeight: '600', marginTop: '4px' }}>
                                            Prediction Confidence: {selectedComplaint.ai_confidence > 0 ? Math.round(selectedComplaint.ai_confidence * 100) + '%' : 'N/A'}
                                        </div>
                                        {selectedComplaint.ai_category && selectedComplaint.ai_category !== selectedComplaint.category && (
                                            <div style={{ fontSize: '11px', color: '#c2410c', background: '#fff7ed', padding: '4px 8px', borderRadius: '4px', border: '1px solid #fed7aa', marginTop: '6px', fontWeight: '600' }}>
                                                ⚠ Discrepancy Alert: Citizen selected "{selectedComplaint.category}", but AI model predicted "{selectedComplaint.ai_category}".
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', background: '#f8fafc', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                    <div>
                                        <strong style={{ color: '#475569', display: 'block', fontSize: '12px', marginBottom: '4px' }}>USER PRIORITY</strong>
                                        <span className={`badge-priority priority-${(selectedComplaint.priority || 'medium').toLowerCase()}`}>
                                            {selectedComplaint.priority}
                                        </span>
                                    </div>
                                    <div>
                                        <strong style={{ color: '#1d4ed8', display: 'block', fontSize: '12px', marginBottom: '4px' }}>AI PREDICTED PRIORITY</strong>
                                        <span style={{ fontWeight: '700', fontSize: '13px', color: selectedComplaint.ai_priority === 'Critical' ? '#dc2626' : selectedComplaint.ai_priority === 'High' ? '#ea580c' : selectedComplaint.ai_priority === 'Medium' ? '#d97706' : '#059669' }}>
                                            {selectedComplaint.ai_priority || selectedComplaint.priority}
                                        </span>
                                    </div>
                                </div>

                                {selectedComplaint.admin_notes && (
                                    <div>
                                        <strong style={{ color: '#475569', display: 'block', fontSize: '13px' }}>ADMINISTRATIVE NOTES</strong>
                                        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', padding: '10px', borderRadius: '8px' }}>
                                            {selectedComplaint.admin_notes}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div style={{ marginTop: '24px', textAlign: 'right' }}>
                                <button className="btn-save-sm" onClick={() => setSelectedComplaint(null)}>
                                    Close Window
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

export default AdminDashboard;
