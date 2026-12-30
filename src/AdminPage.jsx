import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  LogOut,
  Plus,
  Trash2,
  Upload,
  User,
  Briefcase,
  Code,
  GraduationCap,
  FolderGit2,
  Sun,
  Moon,
  Lock,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  ExternalLink
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
import { usePortfolio } from "./context/usePortfolio";
import "./AdminPage.css";

const TABS = [
  { id: "profile", label: "Profile & Resume", icon: User },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "skills", label: "Skills", icon: Code },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "education", label: "Education", icon: GraduationCap }
];

function moveItem(list, index, direction) {
  const next = [...list];
  const target = index + direction;
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export default function AdminPage({ darkMode, setDarkMode }) {
  const { data, savePortfolio, uploadAsset } = usePortfolio();
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);

  // Login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Editor state
  const [activeTab, setActiveTab] = useState("profile");
  const [draft, setDraft] = useState(data);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', text: string }

  useEffect(() => {
    setDraft(data);
  }, [data]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: sessionData }) => {
      setSession(sessionData.session);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setLoginLoading(true);
    setStatus(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (err) {
      setStatus({ type: "error", text: err.message || "Invalid login credentials." });
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setStatus(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      await savePortfolio(draft);
      setStatus({ type: "success", text: "Portfolio updated and published live!" });
    } catch (err) {
      setStatus({
        type: "error",
        text: err.message || "Failed to save. Make sure your account is authorized in Supabase RLS."
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    setStatus(null);
    try {
      const url = await uploadAsset(file, "resume");
      setDraft((prev) => ({
        ...prev,
        profile: { ...prev.profile, resumeUrl: url }
      }));
      setStatus({
        type: "success",
        text: "Resume PDF uploaded! Click 'Save Changes' to publish it."
      });
    } catch (err) {
      setStatus({ type: "error", text: err.message || "Resume upload failed." });
    } finally {
      setUploadingResume(false);
      e.target.value = "";
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setStatus(null);
    try {
      const url = await uploadAsset(file, "avatar");
      setDraft((prev) => ({
        ...prev,
        profile: { ...prev.profile, avatarUrl: url }
      }));
      setStatus({
        type: "success",
        text: "Profile image uploaded! Click 'Save Changes' to publish it."
      });
    } catch (err) {
      setStatus({ type: "error", text: err.message || "Image upload failed." });
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  if (authLoading) {
    return (
      <div className="admin-page">
        <div className="admin-login-wrapper">
          <p style={{ color: "var(--text-secondary)" }}>Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="admin-page">
        <div className="admin-login-wrapper">
          <div className="admin-login-card glass-panel">
            <h2 style={{ marginTop: 0, marginBottom: "0.75rem" }}>Supabase Setup Required</h2>
            <p style={{ color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: "1rem" }}>
              Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your{" "}
              <code>.env</code> file (and Vercel environment variables), and run{" "}
              <code>supabase/schema.sql</code> in your Supabase SQL Editor.
            </p>
            <Link to="/" className="admin-btn primary">
              <ArrowLeft size={16} /> Back to Portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="admin-page">
        <div className="admin-login-wrapper">
          <form onSubmit={handleLogin} className="admin-login-card glass-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
              <Lock size={22} color="#667eea" />
              <h2 style={{ margin: 0 }}>Admin Login</h2>
            </div>
            <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem", fontSize: "0.95rem" }}>
              Sign in with your Supabase admin account to update your resume, projects, and profile.
            </p>

            {status && (
              <div className={`admin-alert ${status.type}`}>
                <AlertCircle size={18} />
                <span>{status.text}</span>
              </div>
            )}

            <div className="admin-field">
              <label>Email</label>
              <input
                type="email"
                className="admin-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kesavasravan467@gmail.com"
                required
              />
            </div>

            <div className="admin-field">
              <label>Password</label>
              <input
                type="password"
                className="admin-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1.25rem", gap: "0.75rem" }}>
              <Link to="/" className="admin-btn">
                <ArrowLeft size={16} /> Portfolio
              </Link>
              <button type="submit" className="admin-btn primary" disabled={loginLoading}>
                {loginLoading ? "Signing in..." : "Sign In"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      {/* Top Bar */}
      <div className="admin-topbar glass-panel">
        <div className="admin-topbar-left">
          <Link to="/" className="admin-btn" title="Back to Portfolio">
            <ArrowLeft size={16} /> Portfolio
          </Link>
          <div>
            <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Portfolio Admin</h2>
            <span className="admin-badge">{session.user.email}</span>
          </div>
        </div>

        <div className="admin-topbar-right">
          <button
            type="button"
            className="admin-btn"
            onClick={() => setDarkMode(!darkMode)}
            title="Toggle Theme"
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            type="button"
            className="admin-btn primary"
            onClick={handleSave}
            disabled={saving}
          >
            <Save size={16} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
          <button type="button" className="admin-btn danger" onClick={handleLogout}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </div>

      {status && (
        <div className={`admin-alert ${status.type}`}>
          {status.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{status.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="admin-tabs">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`admin-tab-btn ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Profile & Resume */}
      {activeTab === "profile" && (
        <div className="admin-card glass-panel">
          <h3 style={{ marginTop: 0 }}>Profile & Contact Details</h3>
          <div className="admin-grid-2">
            <div className="admin-field">
              <label>Full Name</label>
              <input
                className="admin-input"
                value={draft.profile.name}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, name: e.target.value } })
                }
              />
            </div>
            <div className="admin-field">
              <label>Headline / Job Title</label>
              <input
                className="admin-input"
                value={draft.profile.jobTitle}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, jobTitle: e.target.value } })
                }
              />
            </div>
            <div className="admin-field">
              <label>Location</label>
              <input
                className="admin-input"
                value={draft.profile.location}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, location: e.target.value } })
                }
              />
            </div>
            <div className="admin-field">
              <label>Email</label>
              <input
                className="admin-input"
                value={draft.profile.email}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, email: e.target.value } })
                }
              />
            </div>
            <div className="admin-field">
              <label>Phone Display</label>
              <input
                className="admin-input"
                value={draft.profile.phone}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, phone: e.target.value } })
                }
              />
            </div>
            <div className="admin-field">
              <label>Phone Link (tel:...)</label>
              <input
                className="admin-input"
                value={draft.profile.phoneHref}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, phoneHref: e.target.value } })
                }
              />
            </div>
            <div className="admin-field">
              <label>GitHub URL</label>
              <input
                className="admin-input"
                value={draft.profile.githubUrl}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, githubUrl: e.target.value } })
                }
              />
            </div>
            <div className="admin-field">
              <label>LinkedIn URL</label>
              <input
                className="admin-input"
                value={draft.profile.linkedinUrl}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, linkedinUrl: e.target.value } })
                }
              />
            </div>
          </div>

          <div className="admin-field">
            <label>Professional Summary</label>
            <textarea
              className="admin-textarea"
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
            />
          </div>

          <div className="admin-field">
            <label>Footer Text</label>
            <input
              className="admin-input"
              value={draft.profile.footerText}
              onChange={(e) =>
                setDraft({ ...draft, profile: { ...draft.profile, footerText: e.target.value } })
              }
            />
          </div>

          <h3 style={{ marginTop: "1.5rem" }}>Availability & Recruiter Info (Synced with Chatbot)</h3>
          <div className="admin-field" style={{ flexDirection: "row", alignItems: "center", gap: "0.75rem" }}>
            <input
              id="open-to-roles"
              type="checkbox"
              checked={Boolean(draft.availability?.openToRoles)}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  availability: { ...draft.availability, openToRoles: e.target.checked }
                })
              }
            />
            <label htmlFor="open-to-roles" style={{ margin: 0, cursor: "pointer" }}>
              Currently open to new roles
            </label>
          </div>
          <div className="admin-grid-2">
            <div className="admin-field">
              <label>Availability Summary</label>
              <input
                className="admin-input"
                value={draft.availability?.statusText || ""}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    availability: { ...draft.availability, statusText: e.target.value }
                  })
                }
              />
            </div>
            <div className="admin-field">
              <label>Preferred Roles</label>
              <input
                className="admin-input"
                value={draft.availability?.preferredRoles || ""}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    availability: { ...draft.availability, preferredRoles: e.target.value }
                  })
                }
              />
            </div>
            <div className="admin-field">
              <label>Notice Period</label>
              <input
                className="admin-input"
                value={draft.availability?.noticePeriod || ""}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    availability: { ...draft.availability, noticePeriod: e.target.value }
                  })
                }
              />
            </div>
            <div className="admin-field">
              <label>Preferred Location / Work Mode</label>
              <input
                className="admin-input"
                value={draft.availability?.workMode || ""}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    availability: { ...draft.availability, workMode: e.target.value }
                  })
                }
              />
            </div>
          </div>

          <h3 style={{ marginTop: "1.5rem" }}>Resume PDF</h3>
          <div className="admin-upload-box">
            <label className="admin-btn primary" style={{ cursor: "pointer" }}>
              <Upload size={16} />
              {uploadingResume ? "Uploading PDF..." : "Upload New Resume PDF"}
              <input
                type="file"
                accept="application/pdf"
                onChange={handleResumeUpload}
                style={{ display: "none" }}
                disabled={uploadingResume}
              />
            </label>
            <input
              className="admin-input"
              style={{ flex: 1, minWidth: "240px" }}
              value={draft.profile.resumeUrl}
              onChange={(e) =>
                setDraft({ ...draft, profile: { ...draft.profile, resumeUrl: e.target.value } })
              }
              placeholder="Resume URL"
            />
            {draft.profile.resumeUrl && (
              <a
                href={draft.profile.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="admin-btn"
              >
                <ExternalLink size={16} /> Preview
              </a>
            )}
          </div>

          <h3 style={{ marginTop: "1.5rem" }}>Profile Photo</h3>
          <div className="admin-upload-box">
            <label className="admin-btn" style={{ cursor: "pointer" }}>
              <Upload size={16} />
              {uploadingAvatar ? "Uploading Image..." : "Upload Profile Photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                style={{ display: "none" }}
                disabled={uploadingAvatar}
              />
            </label>
            <input
              className="admin-input"
              style={{ flex: 1, minWidth: "240px" }}
              value={draft.profile.avatarUrl}
              onChange={(e) =>
                setDraft({ ...draft, profile: { ...draft.profile, avatarUrl: e.target.value } })
              }
              placeholder="Profile Image URL"
            />
          </div>
        </div>
      )}

      {/* Tab 2: Experience */}
      {activeTab === "experience" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ margin: 0 }}>Work Experience</h3>
            <button
              type="button"
              className="admin-btn primary"
              onClick={() =>
                setDraft({
                  ...draft,
                  experiences: [
                    {
                      id: `exp-${Date.now()}`,
                      title: "New Role",
                      company: "Company Name",
                      duration: "Start – End",
                      bullets: ["Key achievement..."]
                    },
                    ...draft.experiences
                  ]
                })
              }
            >
              <Plus size={16} /> Add Experience
            </button>
          </div>

          {draft.experiences.map((exp, idx) => (
            <div key={exp.id} className="admin-card glass-panel">
              <div className="admin-item-header">
                <strong>{exp.title || "Untitled Role"}</strong>
                <div className="admin-item-actions">
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() =>
                      setDraft({ ...draft, experiences: moveItem(draft.experiences, idx, -1) })
                    }
                    disabled={idx === 0}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() =>
                      setDraft({ ...draft, experiences: moveItem(draft.experiences, idx, 1) })
                    }
                    disabled={idx === draft.experiences.length - 1}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn danger"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        experiences: draft.experiences.filter((_, i) => i !== idx)
                      })
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="admin-grid-2">
                <div className="admin-field">
                  <label>Role Title</label>
                  <input
                    className="admin-input"
                    value={exp.title}
                    onChange={(e) => {
                      const next = [...draft.experiences];
                      next[idx] = { ...exp, title: e.target.value };
                      setDraft({ ...draft, experiences: next });
                    }}
                  />
                </div>
                <div className="admin-field">
                  <label>Company & Location</label>
                  <input
                    className="admin-input"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...draft.experiences];
                      next[idx] = { ...exp, company: e.target.value };
                      setDraft({ ...draft, experiences: next });
                    }}
                  />
                </div>
              </div>

              <div className="admin-field">
                <label>Duration</label>
                <input
                  className="admin-input"
                  value={exp.duration}
                  onChange={(e) => {
                    const next = [...draft.experiences];
                    next[idx] = { ...exp, duration: e.target.value };
                    setDraft({ ...draft, experiences: next });
                  }}
                />
              </div>

              <div className="admin-field">
                <label>Bullet Points</label>
                {(exp.bullets || []).map((bullet, bIdx) => (
                  <div key={bIdx} className="admin-bullet-row">
                    <textarea
                      className="admin-textarea"
                      style={{ minHeight: "64px" }}
                      value={bullet}
                      onChange={(e) => {
                        const next = [...draft.experiences];
                        const nextBullets = [...exp.bullets];
                        nextBullets[bIdx] = e.target.value;
                        next[idx] = { ...exp, bullets: nextBullets };
                        setDraft({ ...draft, experiences: next });
                      }}
                    />
                    <button
                      type="button"
                      className="admin-btn danger"
                      onClick={() => {
                        const next = [...draft.experiences];
                        next[idx] = {
                          ...exp,
                          bullets: exp.bullets.filter((_, i) => i !== bIdx)
                        };
                        setDraft({ ...draft, experiences: next });
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="admin-btn"
                  style={{ alignSelf: "flex-start", marginTop: "0.25rem" }}
                  onClick={() => {
                    const next = [...draft.experiences];
                    next[idx] = { ...exp, bullets: [...(exp.bullets || []), ""] };
                    setDraft({ ...draft, experiences: next });
                  }}
                >
                  <Plus size={15} /> Add Bullet
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Skills */}
      {activeTab === "skills" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ margin: 0 }}>Technical Skills</h3>
            <button
              type="button"
              className="admin-btn primary"
              onClick={() =>
                setDraft({
                  ...draft,
                  skills: [
                    ...draft.skills,
                    {
                      id: `skill-${Date.now()}`,
                      category: "New Category",
                      size: "medium",
                      items: ["Skill 1", "Skill 2"]
                    }
                  ]
                })
              }
            >
              <Plus size={16} /> Add Skill Group
            </button>
          </div>

          {draft.skills.map((group, idx) => (
            <div key={group.id} className="admin-card glass-panel">
              <div className="admin-item-header">
                <strong>{group.category}</strong>
                <div className="admin-item-actions">
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => setDraft({ ...draft, skills: moveItem(draft.skills, idx, -1) })}
                    disabled={idx === 0}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => setDraft({ ...draft, skills: moveItem(draft.skills, idx, 1) })}
                    disabled={idx === draft.skills.length - 1}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn danger"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        skills: draft.skills.filter((_, i) => i !== idx)
                      })
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="admin-grid-2">
                <div className="admin-field">
                  <label>Category Name</label>
                  <input
                    className="admin-input"
                    value={group.category}
                    onChange={(e) => {
                      const next = [...draft.skills];
                      next[idx] = { ...group, category: e.target.value };
                      setDraft({ ...draft, skills: next });
                    }}
                  />
                </div>
                <div className="admin-field">
                  <label>Bento Card Size</label>
                  <select
                    className="admin-select"
                    value={group.size || "medium"}
                    onChange={(e) => {
                      const next = [...draft.skills];
                      next[idx] = { ...group, size: e.target.value };
                      setDraft({ ...draft, skills: next });
                    }}
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                  </select>
                </div>
              </div>

              <div className="admin-field">
                <label>Skills (comma-separated)</label>
                <textarea
                  className="admin-textarea"
                  style={{ minHeight: "75px" }}
                  value={(group.items || []).join(", ")}
                  onChange={(e) => {
                    const next = [...draft.skills];
                    next[idx] = {
                      ...group,
                      items: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean)
                    };
                    setDraft({ ...draft, skills: next });
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Projects */}
      {activeTab === "projects" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <div>
              <h3 style={{ margin: 0 }}>Projects</h3>
              <small style={{ color: "var(--text-secondary)" }}>
                Note: The last 3 projects in this list appear as Featured Projects on Home.
              </small>
            </div>
            <button
              type="button"
              className="admin-btn primary"
              onClick={() =>
                setDraft({
                  ...draft,
                  projects: [
                    ...draft.projects,
                    {
                      id: Date.now(),
                      title: "New Project",
                      description: "",
                      technologies: "",
                      link: ""
                    }
                  ]
                })
              }
            >
              <Plus size={16} /> Add Project
            </button>
          </div>

          {draft.projects.map((proj, idx) => (
            <div key={proj.id} className="admin-card glass-panel">
              <div className="admin-item-header">
                <strong>{proj.title || "Untitled Project"}</strong>
                <div className="admin-item-actions">
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() =>
                      setDraft({ ...draft, projects: moveItem(draft.projects, idx, -1) })
                    }
                    disabled={idx === 0}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() =>
                      setDraft({ ...draft, projects: moveItem(draft.projects, idx, 1) })
                    }
                    disabled={idx === draft.projects.length - 1}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    className="admin-btn danger"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        projects: draft.projects.filter((_, i) => i !== idx)
                      })
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="admin-grid-2">
                <div className="admin-field">
                  <label>Project Title</label>
                  <input
                    className="admin-input"
                    value={proj.title}
                    onChange={(e) => {
                      const next = [...draft.projects];
                      next[idx] = { ...proj, title: e.target.value };
                      setDraft({ ...draft, projects: next });
                    }}
                  />
                </div>
                <div className="admin-field">
                  <label>GitHub / Live URL (optional)</label>
                  <input
                    className="admin-input"
                    value={proj.link || ""}
                    onChange={(e) => {
                      const next = [...draft.projects];
                      next[idx] = { ...proj, link: e.target.value || null };
                      setDraft({ ...draft, projects: next });
                    }}
                    placeholder="https://github.com/..."
                  />
                </div>
              </div>

              <div className="admin-field">
                <label>Description</label>
                <textarea
                  className="admin-textarea"
                  value={proj.description}
                  onChange={(e) => {
                    const next = [...draft.projects];
                    next[idx] = { ...proj, description: e.target.value };
                    setDraft({ ...draft, projects: next });
                  }}
                />
              </div>

              <div className="admin-field">
                <label>Technologies</label>
                <input
                  className="admin-input"
                  value={proj.technologies}
                  onChange={(e) => {
                    const next = [...draft.projects];
                    next[idx] = { ...proj, technologies: e.target.value };
                    setDraft({ ...draft, projects: next });
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 5: Education */}
      {activeTab === "education" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ margin: 0 }}>Education</h3>
            <button
              type="button"
              className="admin-btn primary"
              onClick={() =>
                setDraft({
                  ...draft,
                  education: [
                    ...draft.education,
                    {
                      id: `edu-${Date.now()}`,
                      degree: "Degree Name",
                      institution: "University Name",
                      duration: "2020 – 2024"
                    }
                  ]
                })
              }
            >
              <Plus size={16} /> Add Education
            </button>
          </div>

          {draft.education.map((edu, idx) => (
            <div key={edu.id} className="admin-card glass-panel">
              <div className="admin-item-header">
                <strong>{edu.degree || "Untitled Degree"}</strong>
                <button
                  type="button"
                  className="admin-btn danger"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      education: draft.education.filter((_, i) => i !== idx)
                    })
                  }
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <div className="admin-field">
                <label>Degree</label>
                <input
                  className="admin-input"
                  value={edu.degree}
                  onChange={(e) => {
                    const next = [...draft.education];
                    next[idx] = { ...edu, degree: e.target.value };
                    setDraft({ ...draft, education: next });
                  }}
                />
              </div>
              <div className="admin-grid-2">
                <div className="admin-field">
                  <label>Institution</label>
                  <input
                    className="admin-input"
                    value={edu.institution}
                    onChange={(e) => {
                      const next = [...draft.education];
                      next[idx] = { ...edu, institution: e.target.value };
                      setDraft({ ...draft, education: next });
                    }}
                  />
                </div>
                <div className="admin-field">
                  <label>Duration & Score</label>
                  <input
                    className="admin-input"
                    value={edu.duration}
                    onChange={(e) => {
                      const next = [...draft.education];
                      next[idx] = { ...edu, duration: e.target.value };
                      setDraft({ ...draft, education: next });
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
