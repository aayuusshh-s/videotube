import { useEffect, useState } from "react";
import { Routes, Route, Link, useNavigate, useParams, Navigate } from "react-router-dom";
import { api, list, thumb, fmtDuration, ago, getToken } from "./api.js";

const Guard = ({ children }) => (getToken() ? children : <Navigate to="/login" />);

function Navbar() {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const logout = async () => {
    try { await api("/users/logout", { method: "POST" }); } catch {}
    localStorage.clear();
    nav("/login");
  };
  return (
    <header className="nav">
      <Link to="/" className="logo">▶ VideoTube</Link>
      <form onSubmit={(e) => { e.preventDefault(); nav(`/?q=${encodeURIComponent(q)}`); }}>
        <input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
      {getToken() ? (
        <div className="row">
          <Link to="/upload" className="btn">Upload</Link>
          <button className="btn ghost" onClick={logout}>Logout</button>
        </div>
      ) : <Link to="/login" className="btn">Sign in</Link>}
    </header>
  );
}

function Auth({ mode }) {
  const nav = useNavigate();
  const [f, setF] = useState({});
  const [files, setFiles] = useState({});
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setErr("");
    try {
      if (mode === "register") {
        const fd = new FormData();
        ["fullName", "email", "username", "password"].forEach((k) => fd.append(k, f[k] || ""));
        if (files.avatar) fd.append("avatar", files.avatar);
        if (files.coverImage) fd.append("coverImage", files.coverImage);
        await api("/users/register", { method: "POST", form: fd });
        nav("/login");
      } else {
        const d = await api("/users/login", { method: "POST", body: { username: f.username, email: f.email, password: f.password } });
        localStorage.setItem("accessToken", d.accessToken);
        localStorage.setItem("user", JSON.stringify(d.user));
        nav("/");
      }
    } catch (e) { setErr(e.message); }
  };

  return (
    <form className="card auth" onSubmit={submit}>
      <h2>{mode === "register" ? "Create account" : "Sign in"}</h2>
      {mode === "register" && <input placeholder="Full name" onChange={set("fullName")} required />}
      <input placeholder="Username" onChange={set("username")} required />
      <input type="email" placeholder="Email" onChange={set("email")} required />
      <input type="password" placeholder="Password" onChange={set("password")} required />
      {mode === "register" && (
        <>
          <label>Avatar (required)<input type="file" accept="image/*" required onChange={(e) => setFiles({ ...files, avatar: e.target.files[0] })} /></label>
          <label>Cover image<input type="file" accept="image/*" onChange={(e) => setFiles({ ...files, coverImage: e.target.files[0] })} /></label>
        </>
      )}
      {err && <p className="err">{err}</p>}
      <button className="btn">{mode === "register" ? "Register" : "Login"}</button>
      <Link to={mode === "register" ? "/login" : "/register"}>
        {mode === "register" ? "Have an account? Sign in" : "New here? Register"}
      </Link>
    </form>
  );
}

function Home() {
  const [videos, setVideos] = useState([]);
  const [err, setErr] = useState("");
  const q = new URLSearchParams(location.search).get("q") || "";
  useEffect(() => {
    api(`/videos?page=1&limit=24${q ? `&query=${encodeURIComponent(q)}` : ""}`)
      .then((d) => setVideos(list(d))).catch((e) => setErr(e.message));
  }, [q]);
  if (err) return <p className="err pad">{err}</p>;
  return (
    <div className="grid">
      {videos.map((v) => (
        <Link key={v._id} to={`/watch/${v._id}`} className="vcard">
          <div className="thumb">
            <img src={thumb(v)} alt="" />
            <span>{fmtDuration(v.duration)}</span>
          </div>
          <div className="row top">
            <img className="av" src={v.owner?.avatar} alt="" />
            <div>
              <h4>{v.title}</h4>
              <small>{v.owner?.fullName} · {v.views} views · {ago(v.createdAt)}</small>
            </div>
          </div>
        </Link>
      ))}
      {!videos.length && <p className="pad">No videos yet.</p>}
    </div>
  );
}

function Watch() {
  const { id } = useParams();
  const [v, setV] = useState(null);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");

  const loadComments = () => api(`/comments/${id}`).then((d) => setComments(list(d))).catch(() => {});
  useEffect(() => {
    api(`/videos/${id}`).then(setV).catch((e) => setMsg(e.message));
    loadComments();
  }, [id]);

  const like = () => api(`/likes/toggle/v/${id}`, { method: "POST" }).then(() => setMsg("Like toggled")).catch((e) => setMsg(e.message));
  const sub = () => api(`/subscriptions/c/${v.owner._id}`, { method: "POST" }).then(() => setMsg("Subscription toggled")).catch((e) => setMsg(e.message));
  const post = async (e) => {
    e.preventDefault();
    await api(`/comments/${id}`, { method: "POST", body: { content: text } });
    setText(""); loadComments();
  };
  const del = (cid) => api(`/comments/c/${cid}`, { method: "DELETE" }).then(loadComments);

  if (!v) return <p className="pad">{msg || "Loading…"}</p>;
  return (
    <div className="watch">
      <video src={v.videoFile} poster={thumb(v)} controls autoPlay />
      <h2>{v.title}</h2>
      <div className="row between">
        <Link to={`/c/${v.owner.username}`} className="row">
          <img className="av" src={v.owner.avatar} alt="" /><b>{v.owner.fullName}</b>
        </Link>
        <div className="row"><button className="btn" onClick={sub}>Subscribe</button><button className="btn ghost" onClick={like}>👍 Like</button></div>
      </div>
      {msg && <small>{msg}</small>}
      <div className="card"><small>{v.views} views · {ago(v.createdAt)}</small><p>{v.description}</p></div>
      <h3>{comments.length} Comments</h3>
      <form className="row" onSubmit={post}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment…" required />
        <button className="btn">Post</button>
      </form>
      {comments.map((c) => (
        <div key={c._id} className="row top comment">
          <img className="av" src={c.owner?.avatar} alt="" />
          <div><b>{c.owner?.username}</b> <small>{ago(c.createdAt)}</small><p>{c.content}</p></div>
          <button className="btn ghost sm" onClick={() => del(c._id)}>✕</button>
        </div>
      ))}
    </div>
  );
}

function Channel() {
  const { username } = useParams();
  const [c, setC] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api(`/users/c/${username}`).then(setC).catch((e) => setErr(e.message)); }, [username]);
  if (err) return <p className="err pad">{err}</p>;
  if (!c) return <p className="pad">Loading…</p>;
  return (
    <div>
      <div className="cover" style={{ backgroundImage: `url(${c.coverImage})` }} />
      <div className="row pad">
        <img className="av lg" src={c.avatar} alt="" />
        <div><h2>{c.fullName}</h2><small>@{c.username} · {c.subscribersCount} subscribers · {c.channelSubscribedToCount} subscribed</small></div>
      </div>
    </div>
  );
}

function Upload() {
  const nav = useNavigate();
  const [f, setF] = useState({ title: "", description: "" });
  const [files, setFiles] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const fd = new FormData();
      fd.append("title", f.title); fd.append("description", f.description);
      fd.append("videoFile", files.video); fd.append("thumbnail", files.thumb);
      const v = await api("/videos", { method: "POST", form: fd });
      nav(`/watch/${v._id}`);
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <form className="card auth" onSubmit={submit}>
      <h2>Upload video</h2>
      <input placeholder="Title" onChange={(e) => setF({ ...f, title: e.target.value })} required />
      <textarea placeholder="Description" rows="4" onChange={(e) => setF({ ...f, description: e.target.value })} required />
      <label>Video<input type="file" accept="video/*" required onChange={(e) => setFiles({ ...files, video: e.target.files[0] })} /></label>
      <label>Thumbnail<input type="file" accept="image/*" required onChange={(e) => setFiles({ ...files, thumb: e.target.files[0] })} /></label>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? "Uploading…" : "Publish"}</button>
    </form>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/" element={<Guard><Home /></Guard>} />
          <Route path="/watch/:id" element={<Guard><Watch /></Guard>} />
          <Route path="/c/:username" element={<Guard><Channel /></Guard>} />
          <Route path="/upload" element={<Guard><Upload /></Guard>} />
        </Routes>
      </main>
    </>
  );
}
