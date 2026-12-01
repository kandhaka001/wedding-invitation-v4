import { useEffect, useMemo, useRef, useState } from "react";
import type React from "react";
import { Link, Route, Routes, useParams, useSearchParams, Navigate, useNavigate } from "react-router-dom";
import { supabase, configured, demoWedding, formatDate, type Wedding } from "./lib";
import { CalendarDays, Clock3, MapPin, Music2, VolumeX, Heart, Copy, LogOut, Users, Mail, Image as ImageIcon, Settings, LayoutDashboard, Plus, Trash2, Download, Upload, CheckCircle2, Flower2, Menu, X } from "lucide-react";

type Guest = { id: string; name: string; token: string; family_label?: string | null; phone?: string | null; created_at?: string };
type RSVP = { id: string; guest_id: string; attendance: string; guest_count: number; note?: string | null; created_at: string; guests?: { name: string } };
type Wish = { id: string; guest_name: string; message: string; approved: boolean; created_at: string };
type Gallery = { id: string; image_url: string; caption?: string | null; sort_order: number };

function App() {
  return <Routes>
    <Route path="/" element={<Navigate to="/i/demo" replace />} />
    <Route path="/i/:token" element={<Invitation />} />
    <Route path="/admin/login" element={<AdminLogin />} />
    <Route path="/admin/*" element={<Admin />} />
    <Route path="*" element={<div className="not-found"><h1>Halaman tidak ditemukan</h1><Link to="/">Kembali</Link></div>} />
  </Routes>;
}

function Invitation() {
  const { token = "demo" } = useParams();
  const [wedding, setWedding] = useState<Wedding>(demoWedding);
  const [guestName, setGuestName] = useState(token === "demo" ? "Bapak/Ibu Tamu Undangan" : "");
  const [familyLabel, setFamilyLabel] = useState("");
  const [opened, setOpened] = useState(false);
  const [attendance, setAttendance] = useState("Hadir");
  const [guestCount, setGuestCount] = useState(1);
  const [note, setNote] = useState("");
  const [wish, setWish] = useState("");
  const [wishName, setWishName] = useState("");
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [gallery, setGallery] = useState<Gallery[]>([]);
  const [message, setMessage] = useState("");
  const [musicOn, setMusicOn] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const { data: setting } = await supabase!.from("wedding_settings").select("*").eq("published", true).limit(1).maybeSingle();
      if (setting) setWedding(setting as Wedding);
      if (token !== "demo") {
        const { data } = await supabase!.rpc("resolve_invitation", { p_token: token });
        if (data?.[0]) {
          setGuestName(data[0].guest_name);
          setFamilyLabel(data[0].family_label || "");
        } else setGuestName("Tamu Undangan");
      }
      const { data: g } = await supabase!.from("gallery_items").select("*").eq("published", true).order("sort_order");
      if (g) setGallery(g as Gallery[]);
      const { data: w } = await supabase!.from("wishes").select("id,guest_name,message,approved,created_at").eq("approved", true).order("created_at", { ascending: false }).limit(12);
      if (w) setWishes(w as Wish[]);
    })();
  }, [token]);

  const daysLeft = useMemo(() => Math.max(0, Math.ceil((new Date(wedding.wedding_date + "T00:00:00").getTime() - Date.now()) / 86400000)), [wedding.wedding_date]);
  const date = formatDate(wedding.wedding_date);

  async function startInvitation() {
    setOpened(true);
    document.getElementById("invitation-content")?.scrollIntoView({ behavior: "smooth" });
    const audio = audioRef.current;
    if (!audio) return;
    try {
      await audio.play();
      setMusicOn(true);
    } catch (error) {
      console.warn("Musik tidak dapat diputar:", error);
      setMusicOn(false);
    }
  }

  async function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setMusicOn(true);
      } catch (error) {
        console.warn("Musik tidak dapat diputar:", error);
        setMusicOn(false);
      }
    } else {
      audio.pause();
      setMusicOn(false);
    }
  }

  async function submitRSVP(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMessage("");
    if (!supabase || token === "demo") {
      setMessage("Mode pratinjau: hubungkan Supabase dan gunakan link tamu untuk menyimpan RSVP.");
      setLoading(false); return;
    }
    const { data: guest } = await supabase.rpc("resolve_invitation", { p_token: token });
    const guestId = guest?.[0]?.guest_id;
    if (!guestId) { setMessage("Link undangan tidak valid."); setLoading(false); return; }
    const { error } = await supabase.rpc("submit_rsvp", { p_guest_id: guestId, p_attendance: attendance, p_guest_count: attendance === "Hadir" ? guestCount : 0, p_note: note });
    setMessage(error ? "RSVP belum berhasil dikirim. Silakan coba kembali." : "Terima kasih. Konfirmasi kehadiran Anda berhasil dikirim.");
    setLoading(false);
  }

  async function submitWish(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMessage("");
    if (!supabase) { setMessage("Mode pratinjau: ucapan belum disimpan karena database belum dihubungkan."); setLoading(false); return; }
    const { error } = await supabase.rpc("submit_wish", { p_guest_name: wishName || guestName, p_message: wish });
    if (error) setMessage("Ucapan belum berhasil dikirim. Silakan coba kembali.");
    else { setMessage("Terima kasih atas doa dan ucapan Anda."); setWish(""); setWishName(""); }
    setLoading(false);
  }

  return <main className="invitation">
    <audio ref={audioRef} src="/music/wedding-song.mp3" preload="none" loop />
    <section className="hero cinematic-hero">
      <div className="cinematic-backdrop" aria-hidden="true">
        <video className="opening-preview-video" autoPlay muted loop playsInline preload="metadata" aria-hidden="true">
          <source src="/opening-preview.mp4" type="video/mp4" />
        </video>
        <div className="cinematic-light light-one"></div>
        <div className="cinematic-light light-two"></div>
        <div className="film-grain"></div>
        <span className="floating-petal petal-one">✿</span>
        <span className="floating-petal petal-two">✧</span>
        <span className="floating-petal petal-three">❋</span>
        <span className="floating-petal petal-four">✦</span>
      </div>
      <div className="hero-flower flower-top"><Flower2 /></div>
      <div className="hero-inner">
        <p className="eyebrow hero-kicker">A LITTLE MOMENT, A FOREVER LOVE</p>
        <div className="hero-date">{new Date(wedding.wedding_date + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "2-digit" })}</div>
        <h1>{wedding.groom_name}<span>&</span>{wedding.bride_name}</h1>
        <p className="hero-sub">the beginning of our forever</p>
        <div className="hero-divider"><span></span><i>✧</i><span></span></div>\n        <div className="guest-card">
          <span>Kepada Yth.</span>
          <strong>{guestName || "Tamu Undangan"}{familyLabel ? ` ${familyLabel}` : ""}</strong>
          <small>Di tempat</small>
        </div>
        <button className="primary-button hero-cta" onClick={startInvitation}>Open invitation <span className="cta-arrow">↗</span></button>\n        <p className="hero-footnote">SCROLL SLOWLY · ENJOY THE MOMENT</p>
      </div>
      <div className="hero-flower flower-bottom"><Flower2 /></div>
      <div className="petals">✦　·　✧　·　✦</div>
    </section>

    <div id="invitation-content" className={opened ? "content opened" : "content"}>
      <section className="intro section-pad">
        <p className="eyebrow dark">A SPECIAL INVITATION</p>
        <h2>With joyful hearts</h2>
        <p>{wedding.opening_text}</p>
        <div className="couple-names"><span>{wedding.groom_name}</span><i>&</i><span>{wedding.bride_name}</span></div>
        <p className="parents">{wedding.groom_parents}<br/>{wedding.bride_parents}</p>
      </section>

      <section className="date-panel">
        <div className="date-flower"><Flower2 /></div>
        <p className="eyebrow">SAVE THE DATE</p>
        <h2>{date}</h2>
        <div className="countdown"><div><b>{daysLeft}</b><span>HARI MENUJU HARI BAHAGIA</span></div></div>
        <div className="event-grid">
          <div><CalendarDays/><h3>Akad Nikah</h3><p>{date}</p><strong>{wedding.akad_time}</strong></div>
          <div><Clock3/><h3>Resepsi</h3><p>{date}</p><strong>{wedding.reception_time}</strong></div>
        </div>
      </section>

      <section className="dress section-pad">
        <p className="eyebrow">DRESS CODE</p>
        <h2>Wedding Palette</h2>
        <p>{wedding.dress_code_text}</p>
        <div className="swatches"><span style={{background:"#f2d8b8"}}/><span style={{background:"#aebdd2"}}/><span style={{background:"#090e30"}}/></div>
        <div className="dress-sketch">♧　♡　♧</div>
      </section>

      <section className="gallery-section section-pad">
        <p className="eyebrow dark">OUR MOMENTS</p><h2>Gallery</h2>
        {gallery.length ? <div className="gallery-grid">{gallery.map(item => <figure key={item.id}><img src={item.image_url} alt={item.caption || "Foto pasangan"}/>{item.caption && <figcaption>{item.caption}</figcaption>}</figure>)}</div> :
          <div className="gallery-placeholder"><div className="photo-placeholder">R <span>&</span> E</div><p>Foto prewedding akan ditampilkan di sini.</p></div>}
      </section>

      <section className="location-section">
        <p className="eyebrow">LOCATION</p><h2>Join Our Celebration</h2>
        <MapPin className="location-icon"/>
        <h3>{wedding.venue_name}</h3><p>{wedding.venue_address}</p>
        <a className="outline-button" href={wedding.map_url} target="_blank" rel="noreferrer">Buka Google Maps</a>
        <div className="venue-line">✧ ───────────── ✧</div>
      </section>

      <section className="rsvp-section section-pad">
        <p className="eyebrow dark">KINDLY RESPOND</p><h2>RSVP</h2>
        <p>Mohon konfirmasi kehadiran Anda melalui formulir berikut.</p>
        <form className="form-card" onSubmit={submitRSVP}>
          <label>Nama tamu<input value={guestName} readOnly /></label>
          <label>Konfirmasi kehadiran<select value={attendance} onChange={e=>setAttendance(e.target.value)}><option>Hadir</option><option>Tidak hadir</option><option>Belum pasti</option></select></label>
          {attendance === "Hadir" && <label>Jumlah orang<input type="number" min="1" max="5" value={guestCount} onChange={e=>setGuestCount(Number(e.target.value))}/></label>}
          <label>Pesan (opsional)<textarea value={note} onChange={e=>setNote(e.target.value)} rows={3} placeholder="Tuliskan pesan untuk kedua mempelai"/></label>
          <button className="primary-button dark-button" disabled={loading}>{loading ? "Mengirim..." : "Kirim Konfirmasi"}</button>
        </form>
        {message && <p className="feedback">{message}</p>}
      </section>

      <section className="wishes-section section-pad">
        <p className="eyebrow">WISHES</p><h2>Doa & Ucapan</h2>
        <form className="form-card light-card" onSubmit={submitWish}>
          <label>Nama<input value={wishName} onChange={e=>setWishName(e.target.value)} placeholder="Nama Anda"/></label>
          <label>Ucapan<textarea required value={wish} onChange={e=>setWish(e.target.value)} rows={3} placeholder="Tuliskan doa dan ucapan..."/></label>
          <button className="outline-button" disabled={loading}>Kirim Ucapan</button>
        </form>
        <div className="wishes-list">{wishes.map(w=><article key={w.id}><strong>{w.guest_name}</strong><p>{w.message}</p></article>)}</div>
      </section>

      <section className="gift-section section-pad">
        <p className="eyebrow dark">WEDDING GIFT</p><h2>Wedding Details</h2><p>{wedding.gift_text}</p>
        {wedding.bank_account && <div className="bank-card"><b>{wedding.bank_name}</b><strong>{wedding.bank_account}</strong><span>{wedding.bank_holder}</span><button onClick={()=>navigator.clipboard.writeText(wedding.bank_account)}><Copy size={14}/> Salin nomor rekening</button></div>}
      </section>
      <footer className="footer"><div className="footer-flower"><Flower2/></div><p>With love,</p><h2>{wedding.groom_name} & {wedding.bride_name}</h2><small>Terima kasih atas doa dan kehadiran Anda.</small></footer>
    </div>
    <button className="music-toggle" onClick={toggleMusic} aria-label={musicOn ? "Jeda musik" : "Putar musik"} aria-pressed={musicOn} title={musicOn ? "Jeda musik" : "Putar musik"}>{musicOn ? <Music2/> : <VolumeX/>}</button>
  </main>;
}

function AdminLogin() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState("");
  const nav=useNavigate();
  async function login(e:React.FormEvent){e.preventDefault();if(!supabase){setError("Hubungkan Supabase terlebih dahulu melalui file .env.");return;}const {error}=await supabase.auth.signInWithPassword({email,password});if(error)setError(error.message);else nav("/admin");}
  return <div className="admin-login"><form className="login-card" onSubmit={login}><Link to="/" className="back-link">← Kembali ke undangan</Link><p className="eyebrow dark">PRIVATE ACCESS</p><h1>Admin Login</h1><p>Masuk untuk mengelola undangan dan daftar tamu.</p><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary-button dark-button">Masuk Dashboard</button>{error&&<p className="error-text">{error}</p>}</form></div>;
}

function Admin() {
  const [session,setSession]=useState<any>(null);
  const [authLoading,setAuthLoading]=useState(true);
  const [tab,setTab]=useState("overview"); const [guests,setGuests]=useState<Guest[]>([]); const [rsvps,setRsvps]=useState<RSVP[]>([]); const [wishes,setWishes]=useState<Wish[]>([]); const [galleryItems,setGalleryItems]=useState<Gallery[]>([]); const [galleryUrl,setGalleryUrl]=useState(""); const [galleryCaption,setGalleryCaption]=useState(""); const [wedding,setWedding]=useState<Wedding>(demoWedding); const [name,setName]=useState(""); const [family,setFamily]=useState(""); const [toast,setToast]=useState("");
  const nav=useNavigate();
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setAuthLoading(false);
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.error("Gagal memeriksa sesi admin:", error.message);
        setSession(data.session);
        setAuthLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        console.error("Gagal memeriksa sesi admin:", error);
        setAuthLoading(false);
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);
  async function load(){if(!supabase)return;const [g,r,w,s,gi]=await Promise.all([supabase.from("guests").select("*").order("created_at",{ascending:false}),supabase.from("rsvps").select("*,guests(name)").order("created_at",{ascending:false}),supabase.from("wishes").select("*").order("created_at",{ascending:false}),supabase.from("wedding_settings").select("*").limit(1).maybeSingle(),supabase.from("gallery_items").select("*").order("sort_order")]);if(g.data)setGuests(g.data as Guest[]);if(r.data)setRsvps(r.data as RSVP[]);if(w.data)setWishes(w.data as Wish[]);if(s.data)setWedding(s.data as Wedding);if(gi.data)setGalleryItems(gi.data as Gallery[]);}
  useEffect(()=>{if(session)load();},[session]);
  if(!configured) return <div className="admin-login"><div className="login-card"><h1>Setup diperlukan</h1><p>Tambahkan kredensial Supabase ke file <code>.env</code> sesuai panduan README, lalu jalankan kembali aplikasi.</p><Link to="/" className="outline-button">Kembali</Link></div></div>;
  if(authLoading) return <div className="admin-login"><div className="login-card"><p>Memeriksa sesi admin...</p></div></div>;
  if(!session) return <Navigate to="/admin/login" replace/>;
  async function addGuest(e:React.FormEvent){e.preventDefault();if(!supabase)return;const token=crypto.randomUUID().replaceAll("-","").slice(0,12);const {error}=await supabase.from("guests").insert({name, family_label:family,token});if(error)setToast(error.message);else{setName("");setFamily("");setToast("Tamu berhasil ditambahkan.");load();}}
  async function deleteGuest(id:string){if(!supabase||!confirm("Hapus tamu ini?"))return;await supabase.from("guests").delete().eq("id",id);load();}
  async function approveWish(id:string,approved:boolean){if(!supabase)return;await supabase.from("wishes").update({approved}).eq("id",id);load();}
  async function saveWedding(e:React.FormEvent){e.preventDefault();if(!supabase)return;const {id,...payload}=wedding as any;const {error}=id?await supabase.from("wedding_settings").update(payload).eq("id",id):await supabase.from("wedding_settings").insert(payload);setToast(error?.message||"Pengaturan tersimpan.");load();}
  async function addGallery(e:React.FormEvent){e.preventDefault();if(!supabase)return;const {error}=await supabase.from("gallery_items").insert({image_url:galleryUrl,caption:galleryCaption,sort_order:galleryItems.length,published:true});if(error)setToast(error.message);else{setGalleryUrl("");setGalleryCaption("");setToast("Foto galeri ditambahkan.");load();}}
  async function deleteGallery(id:string){if(!supabase||!confirm("Hapus foto galeri ini?"))return;await supabase.from("gallery_items").delete().eq("id",id);load();}
  function copyLink(token:string){const link=`${location.origin}/i/${token}`;navigator.clipboard.writeText(link);setToast("Link undangan disalin.");}
  function exportCSV(){const rows=[["Nama","Label keluarga","Token","Link"],...guests.map(g=>[g.name,g.family_label||"",g.token,`${location.origin}/i/${g.token}`])];const csv=rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="daftar-tamu.csv";a.click();}
  async function importCSV(file:File){const text=await file.text();const lines=text.split(/\r?\n/).slice(1).filter(Boolean);const rows=lines.map(line=>{const c=line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)||[];return c.map(x=>x.replace(/,$/,"").replace(/^"|"$/g,"").replaceAll('""','"'));}).filter(r=>r[0]);if(supabase){await supabase.from("guests").insert(rows.map(r=>({name:r[0],family_label:r[1]||null,token:crypto.randomUUID().replaceAll("-","").slice(0,12)})));load();setToast("Impor tamu selesai.");}}
  return <div className="admin-shell">
    <aside className="sidebar"><div className="brand-mark">R<span>&</span>E</div><p className="admin-caption">WEDDING ADMIN</p><nav>{[{id:"overview",label:"Ringkasan",icon:LayoutDashboard},{id:"guests",label:"Daftar Tamu",icon:Users},{id:"rsvps",label:"Konfirmasi RSVP",icon:Mail},{id:"wishes",label:"Ucapan",icon:Heart},{id:"gallery",label:"Galeri Foto",icon:ImageIcon},{id:"settings",label:"Konten Undangan",icon:Settings}].map(x=><button className={tab===x.id?"active":""} onClick={()=>setTab(x.id)} key={x.id}><x.icon size={17}/>{x.label}</button>)}</nav><button className="logout" onClick={async()=>{await supabase!.auth.signOut();nav("/admin/login");}}><LogOut size={16}/> Keluar</button></aside>
    <main className="admin-main"><header className="admin-header"><div><p className="eyebrow dark">WEDDING CONTROL PANEL</p><h1>{({overview:"Ringkasan",guests:"Daftar Tamu",rsvps:"Konfirmasi RSVP",wishes:"Doa & Ucapan",gallery:"Galeri Foto",settings:"Konten Undangan"} as any)[tab]}</h1></div><a href="/" target="_blank" className="outline-button">Lihat Undangan ↗</a></header>
      {toast&&<div className="toast">{toast}<button onClick={()=>setToast("")}>×</button></div>}
      {tab==="overview"&&<><div className="stats-grid"><div><Users/><span>Total Tamu</span><b>{guests.length}</b></div><div><CheckCircle2/><span>Konfirmasi Hadir</span><b>{rsvps.filter(r=>r.attendance==="Hadir").length}</b></div><div><Mail/><span>Total RSVP</span><b>{rsvps.length}</b></div><div><Heart/><span>Ucapan</span><b>{wishes.length}</b></div></div><div className="admin-panel"><h2>Aktivitas terbaru</h2>{rsvps.slice(0,5).map(r=><p className="activity-row" key={r.id}><b>{r.guests?.name||"Tamu"}</b><span>{r.attendance} · {r.guest_count} orang</span></p>)}{!rsvps.length&&<p>Belum ada RSVP yang masuk.</p>}</div></>}
      {tab==="guests"&&<><div className="admin-panel"><h2>Tambah tamu</h2><form className="inline-form" onSubmit={addGuest}><input placeholder="Nama tamu" required value={name} onChange={e=>setName(e.target.value)}/><input placeholder="Label keluarga (opsional)" value={family} onChange={e=>setFamily(e.target.value)}/><button className="primary-button dark-button"><Plus size={16}/> Tambah</button></form><div className="toolbar"><button className="outline-button" onClick={exportCSV}><Download size={15}/> Ekspor CSV</button><label className="outline-button upload-label"><Upload size={15}/> Impor CSV<input type="file" accept=".csv,text/csv" onChange={e=>e.target.files?.[0]&&importCSV(e.target.files[0])}/></label></div></div><div className="admin-panel"><h2>Semua tamu ({guests.length})</h2><div className="table-wrap"><table><thead><tr><th>Nama</th><th>Label</th><th>Link undangan</th><th>Aksi</th></tr></thead><tbody>{guests.map(g=><tr key={g.id}><td>{g.name}</td><td>{g.family_label||"—"}</td><td><button className="text-action" onClick={()=>copyLink(g.token)}>Salin link <Copy size={13}/></button></td><td><button className="icon-action danger" onClick={()=>deleteGuest(g.id)}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div></div></>}
      {tab==="rsvps"&&<div className="admin-panel"><h2>Daftar konfirmasi ({rsvps.length})</h2><div className="table-wrap"><table><thead><tr><th>Nama</th><th>Status</th><th>Jumlah</th><th>Pesan</th><th>Waktu</th></tr></thead><tbody>{rsvps.map(r=><tr key={r.id}><td>{r.guests?.name||"Tamu"}</td><td><span className="status-pill">{r.attendance}</span></td><td>{r.guest_count}</td><td>{r.note||"—"}</td><td>{new Date(r.created_at).toLocaleDateString("id-ID")}</td></tr>)}</tbody></table></div></div>}
      {tab==="wishes"&&<div className="admin-panel"><h2>Moderasi ucapan</h2>{wishes.map(w=><article className="wish-admin" key={w.id}><div><b>{w.guest_name}</b><p>{w.message}</p><small>{new Date(w.created_at).toLocaleString("id-ID")}</small></div><div className="wish-actions"><button className="outline-button" onClick={()=>approveWish(w.id,!w.approved)}>{w.approved?"Sembunyikan":"Tampilkan"}</button><button className="icon-action danger" onClick={async()=>{await supabase!.from("wishes").delete().eq("id",w.id);load();}}><Trash2 size={15}/></button></div></article>)}{!wishes.length&&<p>Belum ada ucapan.</p>}</div>}
      {tab==="gallery"&&<><div className="admin-panel"><h2>Tambah foto galeri</h2><form className="inline-form" onSubmit={addGallery}><input type="url" required placeholder="URL gambar publik" value={galleryUrl} onChange={e=>setGalleryUrl(e.target.value)}/><input placeholder="Keterangan foto (opsional)" value={galleryCaption} onChange={e=>setGalleryCaption(e.target.value)}/><button className="primary-button dark-button"><Plus size={16}/> Tambah Foto</button></form><p className="helper-text">Gunakan URL gambar publik. Upload file langsung ke Supabase Storage dapat ditambahkan pada tahap pengembangan berikutnya.</p></div><div className="admin-panel"><h2>Foto galeri ({galleryItems.length})</h2><div className="admin-gallery-grid">{galleryItems.map(item=><article key={item.id}><img src={item.image_url} alt={item.caption||"Galeri"}/><p>{item.caption||"Tanpa keterangan"}</p><button className="icon-action danger" onClick={()=>deleteGallery(item.id)}><Trash2 size={15}/> Hapus</button></article>)}</div>{!galleryItems.length&&<p>Belum ada foto galeri.</p>}</div></>}
      {tab==="settings"&&<form className="admin-panel settings-form" onSubmit={saveWedding}><h2>Informasi pernikahan</h2><div className="settings-grid">{Object.entries({groom_name:"Nama mempelai pria",bride_name:"Nama mempelai wanita",groom_parents:"Keluarga mempelai pria",bride_parents:"Keluarga mempelai wanita",wedding_date:"Tanggal pernikahan",akad_time:"Waktu akad",reception_time:"Waktu resepsi",venue_name:"Nama lokasi",venue_address:"Alamat lokasi",map_url:"Link Google Maps",dress_code_text:"Informasi dress code",opening_text:"Kalimat pembuka",gift_text:"Informasi hadiah",bank_name:"Nama bank",bank_account:"Nomor rekening",bank_holder:"Atas nama rekening"}).map(([key,label])=><label key={key}>{label}{key==="wedding_date"?<input type="date" value={(wedding as any)[key]||""} onChange={e=>setWedding({...wedding,[key]:e.target.value})}/>:["opening_text","dress_code_text","gift_text","venue_address"].includes(key)?<textarea rows={2} value={(wedding as any)[key]||""} onChange={e=>setWedding({...wedding,[key]:e.target.value})}/>:<input value={(wedding as any)[key]||""} onChange={e=>setWedding({...wedding,[key]:e.target.value})}/>}</label>)}</div><label className="check-label"><input type="checkbox" checked={wedding.published} onChange={e=>setWedding({...wedding,published:e.target.checked})}/> Tampilkan undangan secara publik</label><button className="primary-button dark-button">Simpan perubahan</button></form>}
    </main>
  </div>;
}

export default App;