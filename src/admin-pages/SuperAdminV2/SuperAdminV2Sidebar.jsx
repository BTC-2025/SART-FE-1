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
    <aside className="sa2-sidebar w-[400px] shrink-0 bg-white border-r border-slate-200 flex flex-col" aria-label="Super Admin Navigation">
      <div className="sa2-sidebar-header px-3 py-3 border-b border-slate-100">
        <div className="sa2-brand-row flex items-center justify-between gap-2">
          <span className="sa2-brand-badge inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2a1373]">
            <Shield size={16} />
            SART Super Admin
          </span>
          <span className="sa2-role-pill text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-violet-100 text-violet-900">CONSOLE</span>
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

      <nav className="sa2-nav-scroll flex-1 overflow-y-auto px-2 py-2 flex flex-col">
        {visibleGroups.map((group) => {
          const Icon = group.icon;
          const isGroupActive = activeMain === group.id;
          const isOpen = query ? true : !!expanded[group.id];

          return (
            <div key={group.id} className="sa2-group mb-1 flex flex-col">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className={`sa2-group-btn w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left text-xs font-bold ${isGroupActive ? 'active-group bg-indigo-50 text-[#2a1373]' : 'text-slate-700'}`}
              >
                <span className="sa2-group-left flex items-center gap-1.5 min-w-0">
                  <Icon size={15} className="shrink-0" />
                  <span className="sa2-group-title">
                    {group.number}. {group.title}
                  </span>
                </span>
                {isOpen ? <ChevronDown size={14} className="shrink-0" /> : <ChevronRight size={14} className="shrink-0" />}
              </button>

              {isOpen && (
                <div className="sa2-sublist ml-2 pl-2 border-l border-slate-200 flex flex-col gap-0.5 my-1">
                  {group.items.map((item) => {
                    const isSubActive = isGroupActive && activeSub === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelect(group.id, item.id)}
                        className={`sa2-sub-btn w-full flex items-center text-left px-2 py-1.5 rounded-md text-[11px] font-medium ${isSubActive ? 'active-sub bg-[#2a1373] text-white font-semibold' : 'text-slate-600'}`}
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
