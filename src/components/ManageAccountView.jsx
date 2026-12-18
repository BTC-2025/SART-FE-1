import React, { useState, useEffect } from 'react';
import {
  Home,
  CreditCard,
  UserSquare2,
  ShieldCheck,
  KeyRound,
  Share2,
  Lock,
  Users,
  HomeIcon,
  Cloud,
  Search,
  Pencil,
  SlidersHorizontal,
  Crown,
  CloudSun,
  Bus,
  Ticket,
} from 'lucide-react';
import Subscription from './account/Subscription';
import Personalinfo from './account/Personalinfo';
import Security from './account/Security';
import Password from './account/Password';
import Weathercondition from './account/Weathercondition';
import PaymentPage from './account/PaymentPage';
import UserBusPasses from './buspass/UserBusPasses';
import UserRidePasses from './ridepass/UserRidePasses';

const ROUTE_BY_KEY = {
  home: '/Manageyouraccount',
  payments: '/Manageyouraccount/Subscription',
  payment: '/Manageyouraccount/Subscription/PaymentPage',
  personal: '/Manageyouraccount/Personalinfo',
  security: '/Manageyouraccount/Security',
  password: '/Manageyouraccount/Password',
  weather: '/Manageyouraccount/Weathercondition',
  buspass: '/Manageyouraccount/BusPass',
  ridepass: '/Manageyouraccount/RidePass',
};

function keyFromPath(pathname) {
  const p = String(pathname || '').toLowerCase();
  if (p.includes('/manageyouraccount/subscription/paymentpage')) return 'payment';
  if (p.includes('/manageyouraccount/subscription')) return 'payments';
  if (p.includes('/manageyouraccount/personalinfo')) return 'personal';
  if (p.includes('/manageyouraccount/security')) return 'security';
  if (p.includes('/manageyouraccount/password')) return 'password';
  if (p.includes('/manageyouraccount/weathercondition')) return 'weather';
  if (p.includes('/manageyouraccount/buspass')) return 'buspass';
  if (p.includes('/manageyouraccount/ridepass')) return 'ridepass';
  return 'home';
}

const SIDEBAR_ITEMS = [
  { key: 'home', label: 'Home', icon: Home, color: '#4f46e5' },
  { key: 'payments', label: 'Subscription', icon: Crown, color: '#7c3aed' },
  { key: 'personal', label: 'Personal info', icon: UserSquare2, color: '#10b981' },
  { key: 'security', label: 'Security & sign-in', icon: ShieldCheck, color: '#06b6d4' },
  { key: 'password', label: 'Password & keys', icon: KeyRound, color: '#2563eb' },
  { key: 'people', label: 'People & sharing', icon: Users, color: '#ec4899' },
  { key: 'weather', label: 'Weather condition', icon: CloudSun, color: '#0ea5e9' },
  { key: 'buspass', label: 'Bus Pass', icon: Bus, color: '#059669' },
  { key: 'ridepass', label: 'Ride Pass', icon: Ticket, color: '#52378A' },
];

const QUICK_CHIPS = ['My password', 'Linked Devices', 'Password Manager', 'My Activity', 'Email'];

export default function ManageAccountView({ partnerDetails }) {
  const [active, setActive] = useState(() =>
    typeof window !== 'undefined' ? keyFromPath(window.location.pathname) : 'home'
  );
  const [collapsed, setCollapsed] = useState(false);
  const [selectedPaymentPlan, setSelectedPaymentPlan] = useState(null);

  const navigateTab = (key) => {
    setActive(key);
    const targetPath = ROUTE_BY_KEY[key];
    if (targetPath && typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  };

  useEffect(() => {
    const onPop = () => setActive(keyFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [search, setSearch] = useState('');
  const [twoFactor, setTwoFactor] = useState(true);
  const [savedMsg, setSavedMsg] = useState('');
  const [planTab, setPlanTab] = useState('secondary');
  const [selectedPlan, setSelectedPlan] = useState('starter');
  const [profileForm, setProfileForm] = useState({
    name: partnerDetails?.name || 'User',
    email: partnerDetails?.email || '',
    phone: partnerDetails?.phone || '',
    accountType: partnerDetails?.accountType || partnerDetails?.role || 'User Account',
  });

  useEffect(() => {
    if (!partnerDetails) return;
    setProfileForm({
      name: partnerDetails.name || partnerDetails.fullName || 'User',
      email: partnerDetails.email || '',
      phone: partnerDetails.phone || partnerDetails.mobile || '',
      accountType: partnerDetails.accountType || partnerDetails.role || 'User Account',
    });
  }, [partnerDetails]);

  const name = profileForm.name;
  const email = profileForm.email;
  const initial = name.charAt(0).toUpperCase();

  const flashSaved = (msg) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(''), 2500);
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex bg-[#f8fafc]">
      {/* Left Sidebar */}
      <aside
        className={`${
          collapsed ? 'w-[72px] p-3' : 'w-64 p-4'
        } bg-white border-r border-slate-200 flex-shrink-0 transition-all duration-200`}
      >
        <div
          className={`flex items-center ${
            collapsed ? 'justify-center' : 'justify-between px-2'
          } pb-4 mb-2`}
        >
          {!collapsed && <h2 className="text-base font-bold text-slate-900">My Account</h2>}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
        <nav className="space-y-1 pb-16">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.key;
            return (
              <button
                key={item.key}
                type="button"
                title={item.label}
                onClick={() => navigateTab(item.key)}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center px-2' : 'gap-3 px-3'
                } py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#4f46e5] to-[#7c3aed] text-white shadow-md'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{
                    backgroundColor: isActive ? '#ffffff' : item.color,
                    color: isActive ? item.color : '#ffffff',
                  }}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        {savedMsg && (
          <div className="max-w-2xl mx-auto mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
            {savedMsg}
          </div>
        )}

        {active === 'home' && (
          <div className="h-full flex flex-col items-center justify-center">
            <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-[#0f766e] to-[#0d9488] text-white flex items-center justify-center text-4xl font-semibold shadow-lg mb-4">
              {initial}
              <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white text-slate-700 shadow flex items-center justify-center">
                <Pencil className="w-3.5 h-3.5" />
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 uppercase tracking-wide text-center">
              {name}
            </h1>
            <p className="text-sm text-slate-500 mt-1 mb-6">{email}</p>

            <div className="w-full max-w-xl relative mb-5">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your account settings..."
                className="w-full bg-white border border-slate-200 rounded-full pl-11 pr-4 py-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setActive(chip === 'Email' ? 'personal' : 'security')}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-sm cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}





        {active === 'personal' && (
          <Personalinfo
            profileForm={profileForm}
            setProfileForm={setProfileForm}
            initial={initial}
            onNavigateTab={navigateTab}
            flashSaved={flashSaved}
          />
        )}

        {active === 'payments' && (
          <Subscription
            flashSaved={flashSaved}
            accountType={profileForm.accountType}
            onPayPlan={(plan) => {
              setSelectedPaymentPlan(plan);
              navigateTab('payment');
            }}
          />
        )}

        {active === 'payment' && (
          <PaymentPage
            plan={selectedPaymentPlan}
            onBack={() => navigateTab('payments')}
            flashSaved={flashSaved}
          />
        )}

        {active === 'security' && (
          <Security
            twoFactor={twoFactor}
            setTwoFactor={setTwoFactor}
            profileForm={profileForm}
            onNavigateTab={navigateTab}
            flashSaved={flashSaved}
          />
        )}

        {active === 'password' && <Password flashSaved={flashSaved} />}

        {active === 'weather' && <Weathercondition />}

        {active === 'buspass' && <UserBusPasses />}
        {active === 'ridepass' && <UserRidePasses />}

        {!['home', 'personal', 'payments', 'security', 'password', 'weather', 'buspass', 'ridepass'].includes(active) && (
          <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-bold text-slate-900 capitalize">
              {SIDEBAR_ITEMS.find((i) => i.key === active)?.label}
            </h2>
            <p className="text-sm text-slate-600">
              Manage your {SIDEBAR_ITEMS.find((i) => i.key === active)?.label.toLowerCase()} preferences and connected business settings.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

function WeatherConditionPanel() {
  const [query, setQuery] = useState('Chennai');
  const [suggestions, setSuggestions] = useState([]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const fetchWeather = async (cityName) => {
    const city = String(cityName || query).trim();
    if (!city) return;
    setLoading(true);
    setErr('');
    setSuggestions([]);
    try {
      const res = await fetch(
        `https://api.apimitra.in/weather?city=${encodeURIComponent(city)}`,
        {
          method: 'GET',
          headers: {
            'x-api-key': 'apk_b1f5b8100f29514e32e9a999c7cd7e6c1ed8',
          },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || 'Unable to fetch weather');
      setWeather(data?.data || data);
    } catch (e) {
      setErr(e?.message || 'Failed to load weather data');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchWeather('Chennai');
  }, []);

  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`
        );
        const list = await res.json().catch(() => []);
        setSuggestions(Array.isArray(list) ? list : []);
      } catch {
        setSuggestions([]);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const fmtVal = (v, fallback = '') => {
    if (v === null || v === undefined) return fallback;
    if (typeof v === 'object') {
      if ('value' in v) return `${v.value}${v.unit ? ` ${v.unit}` : ''}`;
      return fallback;
    }
    return String(v);
  };

  const temp = fmtVal(weather?.temperature ?? weather?.temp ?? weather?.main?.temp, '30');
  const feelsLike = fmtVal(weather?.feels_like ?? weather?.realFeel ?? weather?.main?.feels_like, temp);
  const condition = fmtVal(weather?.condition ?? weather?.description ?? weather?.weather?.[0]?.description, 'Partly Cloudy');
  const humidity = fmtVal(weather?.humidity ?? weather?.main?.humidity, '68%');
  const wind = fmtVal(weather?.wind_speed ?? weather?.wind ?? weather?.wind?.speed, '11 km/h');
  const cityLabel = fmtVal(weather?.city ?? weather?.name, query);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Top Bar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-3">
          <CloudSun className="w-6 h-6 text-amber-400" />
          <div>
            <p className="text-sm font-bold">{cityLabel}</p>
            <p className="text-xs text-slate-300">{temp}°C • {condition}</p>
          </div>
        </div>

        <div className="relative flex-1 max-w-md">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchWeather(query)}
              placeholder="Search city, zip, or place..."
              className="w-full rounded-xl bg-white text-slate-900 px-3.5 py-2 text-xs font-medium focus:outline-none"
            />
            <button
              type="button"
              onClick={() => fetchWeather(query)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
            >
              {loading ? '...' : 'Search'}
            </button>
          </div>

          {suggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200 z-20 overflow-hidden">
              {suggestions.map((place) => {
                const shortName = place.display_name?.split(',')[0] || place.display_name;
                return (
                  <button
                    key={place.place_id}
                    type="button"
                    onClick={() => {
                      setQuery(shortName);
                      fetchWeather(shortName);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-100 border-b border-slate-100 last:border-0 cursor-pointer"
                  >
                    <p className="font-semibold text-slate-900">{shortName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{place.display_name}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {err && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {err}
        </div>
      )}

      {/* Hero Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-gradient-to-br from-sky-600 to-blue-800 text-white p-6 shadow-md flex flex-col justify-between min-h-[180px]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
                Current Conditions — {cityLabel}
              </p>
              <p className="text-5xl font-extrabold mt-2">{temp}°C</p>
              <p className="text-xs text-sky-100 mt-1">RealFeel® {feelsLike}°C</p>
            </div>
            <CloudSun className="w-16 h-16 text-amber-300" />
          </div>
          <p className="text-sm font-semibold mt-4 capitalize">{condition}</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Current Weather Details</p>
          <div className="grid grid-cols-2 gap-4 mt-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50">
              <p className="text-slate-500">Humidity</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{humidity}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <p className="text-slate-500">Wind</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{wind}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <p className="text-slate-500">RealFeel</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{feelsLike}°C</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <p className="text-slate-500">Location</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">{cityLabel}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
