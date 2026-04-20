import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const TOKEN_KEY = "hyperlancer_admin_token";

const newHeroSlideId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `s-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const newHeroSlide = () => ({
  id: newHeroSlideId(),
  tagline: "Featured roles",
  headline: "Promote your open jobs here",
  subline: "",
  imageUrl: "",
  ctaLabel: "Post",
  ctaUrl: "/register",
  showCta: true
});

const normSlides = (slides) =>
  (Array.isArray(slides) ? slides : []).map((s) => ({
    id: s.id || newHeroSlideId(),
    tagline: s.tagline ?? "Featured roles",
    headline: s.headline ?? "Promote your open jobs here",
    subline: s.subline ?? "",
    imageUrl: s.imageUrl ?? "",
    ctaLabel: s.ctaLabel ?? "Post",
    ctaUrl: s.ctaUrl ?? "/register",
    showCta: s.showCta !== false
  }));

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem(TOKEN_KEY) || "");
  const [status, setStatus] = useState("");
  const [tab, setTab] = useState("ads");
  const [loading, setLoading] = useState(false);

  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState(null);
  const [banner, setBanner] = useState({ preferFeaturedJobs: true, slides: [] });

  const authClient = useMemo(
    () =>
      axios.create({
        baseURL: API_BASE,
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }),
    [token]
  );

  const loadData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      setStatus("");
      const [statsRes, activityRes, bannerRes] = await Promise.all([
        authClient.get("/admin/stats"),
        authClient.get("/admin/activity"),
        axios.get(`${API_BASE}/banner/hero`)
      ]);
      setStats(statsRes.data?.data || null);
      setActivity(activityRes.data?.data || null);
      const d = bannerRes.data?.data || {};
      setBanner({
        preferFeaturedJobs: d.preferFeaturedJobs !== false,
        slides: normSlides(d.slides)
      });
    } catch (err) {
      setStatus(err.response?.data?.message || "Failed to load admin data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const login = async (e) => {
    e.preventDefault();
    try {
      setStatus("");
      const { data } = await axios.post(`${API_BASE}/auth/login`, {
        email,
        password,
        expectedRole: "admin"
      });
      if (!data?.token) {
        setStatus("No token returned from API.");
        return;
      }
      if (data.user?.role !== "admin") {
        setStatus("This user is not admin.");
        return;
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setStatus("Admin login successful.");
    } catch (err) {
      setStatus(err.response?.data?.message || "Login failed.");
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setStats(null);
    setActivity(null);
    setStatus("Logged out.");
  };

  const saveBanner = async (e) => {
    e.preventDefault();
    try {
      setStatus("");
      const { data } = await authClient.put("/admin/banner", {
        preferFeaturedJobs: banner.preferFeaturedJobs,
        slides: banner.slides
      });
      const r = data?.data || {};
      setBanner({
        preferFeaturedJobs: r.preferFeaturedJobs !== false,
        slides: normSlides(r.slides)
      });
      setStatus("Banners saved.");
    } catch (err) {
      setStatus(err.response?.data?.message || "Could not update banners.");
    }
  };

  const uploadSlidePhoto = async (slideId, file) => {
    if (!file) {
      setStatus("Choose a photo first.");
      return;
    }
    try {
      setStatus("");
      const fd = new FormData();
      fd.append("image", file);
      const { data } = await authClient.post(`/admin/banner/upload?slideId=${encodeURIComponent(slideId)}`, fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      const r = data?.data || {};
      setBanner({
        preferFeaturedJobs: r.preferFeaturedJobs !== false,
        slides: normSlides(r.slides)
      });
      setStatus("Photo uploaded.");
    } catch (err) {
      setStatus(err.response?.data?.message || "Could not upload photo.");
    }
  };

  const timeline = useMemo(() => {
    if (!activity) return [];
    const items = [];
    for (const u of activity.recentUsers || []) {
      items.push({
        id: `u-${u._id}`,
        at: u.createdAt,
        text: `${u.name} joined as ${u.role}`,
        meta: u.email
      });
    }
    for (const a of activity.recentApplications || []) {
      items.push({
        id: `a-${a._id}`,
        at: a.createdAt,
        text: `${a.candidate?.name || "Candidate"} applied for ${a.job?.title || "a role"}`,
        meta: a.job?.company || ""
      });
    }
    for (const m of activity.recentMessages || []) {
      items.push({
        id: `m-${m._id}`,
        at: m.createdAt,
        text: `${m.sender?.name || "User"} sent a message`,
        meta: (m.content || "").slice(0, 72)
      });
    }
    return items.sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 25);
  }, [activity]);

  if (!token) {
    return (
      <div className="wrap">
        <h1>HyperLancer Admin Dashboard (Separate App)</h1>
        <p className="small">This is outside your website folder. Run it separately on port 5174.</p>
        <div className="card" style={{ maxWidth: 420 }}>
          <form className="grid" onSubmit={login}>
            <label>
              <div className="small">Admin Email</div>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
            </label>
            <label>
              <div className="small">Password</div>
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
            </label>
            <button className="primary" type="submit">
              Login
            </button>
          </form>
          {status ? <p className="small" style={{ marginTop: 10 }}>{status}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="wrap">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <h1>HyperLancer Admin Dashboard</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="primary" onClick={loadData} type="button">Refresh</button>
          <button className="tab" onClick={logout} type="button">Logout</button>
        </div>
      </div>

      {status ? <p className="small">{status}</p> : null}

      <div className="grid stats">
        <Stat label="Total Users" value={stats?.totalUsers} />
        <Stat label="Candidates" value={stats?.totalCandidates} />
        <Stat label="Recruiters" value={stats?.totalRecruiters} />
        <Stat label="Jobs" value={stats?.totalJobs} />
        <Stat label="Featured Jobs" value={stats?.featuredJobs} />
        <Stat label="Active (24h)" value={activity?.summary?.usersActive24h} />
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="tabs">
          <button className={`tab ${tab === "ads" ? "active" : ""}`} onClick={() => setTab("ads")} type="button">
            Ads Banner
          </button>
          <button className={`tab ${tab === "activity" ? "active" : ""}`} onClick={() => setTab("activity")} type="button">
            User Activity
          </button>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : tab === "ads" ? (
          <div className="grid" style={{ gridTemplateColumns: "1.1fr 1fr", gap: 16 }}>
            <form className="grid" onSubmit={saveBanner}>
              <p className="small" style={{ marginTop: 0 }}>
                Add multiple banners; they rotate on the site. Empty list removes custom hero ads.
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  className="tab"
                  type="button"
                  onClick={() => setBanner((b) => ({ ...b, slides: [...b.slides, newHeroSlide()] }))}
                >
                  + Add banner
                </button>
                <button
                  className="tab"
                  type="button"
                  onClick={() => setBanner((b) => ({ ...b, slides: [] }))}
                  disabled={!banner.slides.length}
                >
                  Remove all
                </button>
              </div>
              <label className="small">
                <input
                  type="checkbox"
                  checked={banner.preferFeaturedJobs}
                  onChange={(e) => setBanner((b) => ({ ...b, preferFeaturedJobs: e.target.checked }))}
                  style={{ width: "auto", marginRight: 8 }}
                />
                When no custom banners, prefer featured jobs on home
              </label>

              {banner.slides.length === 0 ? (
                <p className="small">No custom banners configured.</p>
              ) : (
                banner.slides.map((slide, i) => (
                  <div key={slide.id} className="card" style={{ padding: 12, background: "#f8fafc" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong className="small">Banner {i + 1}</strong>
                      <button
                        type="button"
                        className="tab"
                        onClick={() =>
                          setBanner((b) => ({ ...b, slides: b.slides.filter((s) => s.id !== slide.id) }))
                        }
                      >
                        Remove
                      </button>
                    </div>
                    <label>
                      <div className="small">Tagline</div>
                      <input
                        value={slide.tagline}
                        onChange={(e) =>
                          setBanner((b) => ({
                            ...b,
                            slides: b.slides.map((s) => (s.id === slide.id ? { ...s, tagline: e.target.value } : s))
                          }))
                        }
                      />
                    </label>
                    <label>
                      <div className="small">Headline</div>
                      <input
                        value={slide.headline}
                        onChange={(e) =>
                          setBanner((b) => ({
                            ...b,
                            slides: b.slides.map((s) => (s.id === slide.id ? { ...s, headline: e.target.value } : s))
                          }))
                        }
                      />
                    </label>
                    <label>
                      <div className="small">Subline</div>
                      <textarea
                        value={slide.subline}
                        onChange={(e) =>
                          setBanner((b) => ({
                            ...b,
                            slides: b.slides.map((s) => (s.id === slide.id ? { ...s, subline: e.target.value } : s))
                          }))
                        }
                        rows={2}
                      />
                    </label>
                    <label>
                      <div className="small">Photo</div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (f) uploadSlidePhoto(slide.id, f);
                        }}
                      />
                    </label>
                    <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
                      <label>
                        <div className="small">CTA Label</div>
                        <input
                          value={slide.ctaLabel}
                          onChange={(e) =>
                            setBanner((b) => ({
                              ...b,
                              slides: b.slides.map((s) => (s.id === slide.id ? { ...s, ctaLabel: e.target.value } : s))
                            }))
                          }
                        />
                      </label>
                      <label>
                        <div className="small">CTA URL</div>
                        <input
                          value={slide.ctaUrl}
                          onChange={(e) =>
                            setBanner((b) => ({
                              ...b,
                              slides: b.slides.map((s) => (s.id === slide.id ? { ...s, ctaUrl: e.target.value } : s))
                            }))
                          }
                        />
                      </label>
                    </div>
                    <label className="small">
                      <input
                        type="checkbox"
                        checked={slide.showCta}
                        onChange={(e) =>
                          setBanner((b) => ({
                            ...b,
                            slides: b.slides.map((s) => (s.id === slide.id ? { ...s, showCta: e.target.checked } : s))
                          }))
                        }
                        style={{ width: "auto", marginRight: 8 }}
                      />
                      Show CTA / clickable image
                    </label>
                  </div>
                ))
              )}
              <button className="primary" type="submit">Save Banners</button>
            </form>

            <div className="preview">
              {banner.slides.length === 0 ? (
                <p className="small">Preview: default / featured jobs</p>
              ) : (
                banner.slides.map((s) => (
                  <div key={s.id} style={{ marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid rgba(255,255,255,0.2)" }}>
                    <div style={{ fontSize: 11, textTransform: "uppercase", opacity: 0.85, fontWeight: 700 }}>
                      {s.tagline}
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>{s.headline}</div>
                    {s.subline ? <div style={{ marginTop: 8, opacity: 0.9 }}>{s.subline}</div> : null}
                    {s.imageUrl ? (
                      <img
                        src={toAbsoluteImageUrl(s.imageUrl)}
                        alt=""
                        style={{
                          marginTop: 12,
                          width: "100%",
                          maxHeight: 120,
                          objectFit: "cover",
                          borderRadius: 10,
                          border: "1px solid rgba(255,255,255,0.35)"
                        }}
                      />
                    ) : null}
                    {s.showCta ? (
                      <div
                        style={{
                          display: "inline-block",
                          marginTop: 12,
                          background: "#fff",
                          color: "#0369a1",
                          borderRadius: 8,
                          padding: "8px 12px",
                          fontWeight: 700
                        }}
                      >
                        {s.ctaLabel}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div>
              <h3 style={{ marginTop: 0 }}>Timeline</h3>
              <div className="list">
                {timeline.map((item) => (
                  <div key={item.id} className="event">
                    <div style={{ fontWeight: 700 }}>{item.text}</div>
                    <div className="small">{item.meta}</div>
                    <div className="small">{new Date(item.at).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 style={{ marginTop: 0 }}>24h Activity</h3>
              <div className="grid stats">
                <Stat label="Users Active" value={activity?.summary?.usersActive24h} />
                <Stat label="Applications" value={activity?.summary?.applications24h} />
                <Stat label="Messages" value={activity?.summary?.messages24h} />
                <Stat label="Conversations" value={activity?.summary?.conversations24h} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card">
      <div className="small">{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800 }}>{Number(value || 0).toLocaleString()}</div>
    </div>
  );
}

export default App;

function toAbsoluteImageUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const backendBase = API_BASE.replace(/\/api\/?$/, "");
  return `${backendBase}${url.startsWith("/") ? "" : "/"}${url}`;
}
