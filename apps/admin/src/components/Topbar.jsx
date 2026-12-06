import React, { useState } from 'react';
import { Bell, Command, Menu, Moon, Search, Sun, LogOut, X } from 'lucide-react';
export default function Topbar({ onMenu, dark, setDark, role, search, setSearch, onNotifications, onLogout }) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  return <header className="topbar">
    <button className="icon-btn mobile-menu" onClick={onMenu} aria-label="Open navigation"><Menu size={20} /></button>
    <div className="breadcrumb"><span>Hospital</span><b>/</b><strong>MediCore HMS</strong></div>
    <div className="top-actions">
      <label className={`global-search ${mobileSearchOpen ? 'mobile-search-open' : ''}`} onClick={() => setMobileSearchOpen(true)}><Search size={17} /><input aria-label="Search records" placeholder="Search patients, UHID, appointments..." value={search} onChange={e => setSearch(e.target.value)} /><kbd><Command size={11} /> K</kbd>{mobileSearchOpen && <span className="global-search-close" role="button" tabIndex={0} aria-label="Close search" onClick={e => { e.preventDefault(); e.stopPropagation(); setMobileSearchOpen(false); setSearch(''); }}><X size={15}/></span>}</label>
      <button className="icon-btn theme-btn" onClick={() => setDark(!dark)} title="Toggle theme" aria-label="Toggle theme">{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
      <button className="icon-btn notification-btn" title="Notifications" aria-label="Notifications" onClick={onNotifications}><Bell size={19} /><i /></button>
      <div className="top-divider" />
      <span className="active-role" aria-label="Current demo role">{role}</span>
      <button className="icon-btn logout-btn" onClick={onLogout} title="Sign out" aria-label="Sign out"><LogOut size={18} /></button>
    </div>
  </header>;
}
