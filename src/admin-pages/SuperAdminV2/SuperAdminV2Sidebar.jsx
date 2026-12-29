import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Search, Shield } from 'lucide-react';
import { SUPERADMIN_V2_GROUPS } from './sidebarConfig';

/**
 * 13-Category Collapsible Main Name -> Sub Name Sidebar for SuperAdminV2.
 */
export default function SuperAdminV2Sidebar({ activeMain, activeSub, onSelect, user }) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(() => ({
    [activeMain || 'command-center']: true,
    'departments-hr': true,
    'ads-brand-media': true,
  }));

  useEffect(() => {
    if (activeMain) {
      setExpanded((prev) => ({ ...prev, [activeMain]: true }));
    }
  }, [activeMain]);

  const toggleGroup = (groupId) => {
    setExpanded((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const query = search.trim().toLowerCase();

  const visibleGroups = SUPERADMIN_V2_GROUPS.map((group) => {
    if (!query) return group;
    const titleMatches = group.title.toLowerCase().includes(query);
    const matchedItems = titleMatches
      ? group.items
      : group.items.filter((it) => it.label.toLowerCase().includes(query));
    if (matchedItems.length === 0) return null;
    return { ...group, items: matchedItems };
  }).filter(Boolean);

  return (
    <aside className="sa2-sidebar" aria-label="Super Admin Navigation">
      <div className="sa2-sidebar-header">
        <div className="sa2-brand-row">
          <span className="sa2-brand-badge">
            <Shield size={16} />
            SART Super Admin
          </span>
          <span className="sa2-role-pill">CONSOLE</span>
        </div>
        {user?.email && (
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 5, wordBreak: 'break-all' }}>
            {user.name || 'Super Admin'} · {user.email}
          </div>
        )}
        <div className="sa2-search-box">
          <Search size={13} className="sa2-search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter 13 modules..."
            className="sa2-search-input"
          />
        </div>
      </div>

      <nav className="sa2-nav-scroll">
        {visibleGroups.map((group) => {
          const Icon = group.icon;
          const isGroupActive = activeMain === group.id;
          const isOpen = query ? true : !!expanded[group.id];

          return (
            <div key={group.id} className="sa2-group">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className={`sa2-group-btn ${isGroupActive ? 'active-group' : ''}`}
              >
                <span className="sa2-group-left">
                  <Icon size={15} />
                  <span className="sa2-group-title">
                    {group.number}. {group.title}
                  </span>
                </span>
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>

              {isOpen && (
                <div className="sa2-sublist">
                  {group.items.map((item) => {
                    const isSubActive = isGroupActive && activeSub === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelect(group.id, item.id)}
                        className={`sa2-sub-btn ${isSubActive ? 'active-sub' : ''}`}
                      >
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {visibleGroups.length === 0 && (
          <div style={{ padding: '18px 10px', fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>
            No matching modules found.
          </div>
        )}
      </nav>
    </aside>
  );
}
