path = r'D:\Ai Local Probelm Reporting\frontend\src\components\AdminDashboard.jsx'
with open(path, 'r', encoding='utf-8') as f:
    src = f.read()
src = src.replace('\r\n', '\n')

# Find the AI tab block boundaries
START = '                {/* AI ANALYTICS TAB */}\n                {activeTab === "ai" && ('
END_MARKER = '                )}\n\n                {/* COMPLAINT DETAIL MODAL */'

start_idx = src.find(START)
end_idx = src.find(END_MARKER)

if start_idx == -1 or end_idx == -1:
    print(f"ERROR: start={start_idx}, end={end_idx}")
    exit(1)

end_idx += len('                )}\n')  # include the closing )}

NEW_TAB = '''                {/* AI ANALYTICS TAB */}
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
                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#15803d', marginBottom: '6px', textTransform: 'uppercase' }}>AI\u2013Human Agreement</div>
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

'''

src = src[:start_idx] + NEW_TAB + src[end_idx:]

with open(path, 'w', encoding='utf-8') as f:
    f.write(src)
print("AI Analytics tab replaced OK")
