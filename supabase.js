import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";

const SUPABASE_URL = "https://ozozyfydurfiunijuchi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_WBJnZHFF9AqxSmFBnH3hVw_eH_13rRk";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const byId = (id) => document.getElementById(id);
const loginForm = byId("adminLoginForm");
const dashboard = byId("adminDashboard");
const message = byId("adminMessage");
const records = byId("adminRecords");
let adminUser = null;

function setMessage(text, isError = false) {
  if (!message) return;
  message.textContent = text;
  message.classList.toggle("is-error", isError);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatDate(value) {
  if (!value) return "Date to be announced";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date to be announced" :
    date.toLocaleString(document.documentElement.lang === "fa" ? "fa-IR" : "en-GB", {
      dateStyle: "medium", timeStyle: "short"
    });
}

async function loadPublicPosts() {
  const magazine = byId("publishedPosts");
  const voices = byId("studentVoicesFeed");
  if (!magazine && !voices) return;
  const language = document.documentElement.lang === "fa" ? "fa" : "en";
  const { data, error } = await supabase
    .from("club_posts")
    .select("id,kind,title,excerpt,body,language,published_at,featured")
    .eq("status", "published")
    .or("language.eq.both,language.eq." + language)
    .order("published_at", { ascending: false, nullsFirst: false });
  if (error) {
    console.warn("Could not load club posts:", error.message);
    return;
  }
  if (magazine) magazine.replaceChildren();
  if (voices) voices.replaceChildren();
  for (const post of data || []) {
    const card = element("article", "published-card");
    const meta = element("span", "published-meta",
      post.kind === "announcement" ? "CLUB ANNOUNCEMENT" :
      post.kind === "student_voice" ? "STUDENT VOICE" : "FROM THE MAGAZINE");
    card.append(meta, element("h2", "", post.title));
    if (post.excerpt) card.append(element("p", "published-excerpt", post.excerpt));
    if (post.body) card.append(element("p", "published-body", post.body));
    const target = post.kind === "student_voice" ? voices : magazine;
    if (target) target.append(card);
  }
}
async function loadPublicEvents() {
  const target = byId("publicEvents");
  if (!target) return;
  const { data, error } = await supabase
    .from("club_events")
    .select("id,title,description,starts_at,ends_at,location_label")
    .eq("status", "published")
    .order("starts_at", { ascending: true, nullsFirst: false });
  if (error) {
    console.warn("Could not load club events:", error.message);
    return;
  }
  if (!data?.length) return;
  target.replaceChildren();
  for (const item of data) {
    const card = element("article", "published-event");
    card.append(
      element("span", "event-date", formatDate(item.starts_at)),
      element("div", "event-symbol", "✳"),
      element("h2", "", item.title),
      element("p", "", item.description || "")
    );
    if (item.location_label) card.append(element("span", "event-location", item.location_label));
    target.append(card);
  }
}

function resetPostForm() {
  byId("postForm")?.reset();
  byId("postId").value = "";
  byId("postCancel").hidden = true;
}

function resetEventForm() {
  byId("eventForm")?.reset();
  byId("eventId").value = "";
  byId("eventCancel").hidden = true;
}

function localDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

async function loadAdminRecords() {
  if (!adminUser || !records) return;
  const [postsResult, eventsResult] = await Promise.all([
    supabase.from("club_posts").select("*").order("created_at", { ascending: false }),
    supabase.from("club_events").select("*").order("created_at", { ascending: false })
  ]);
  if (postsResult.error || eventsResult.error) {
    setMessage("Could not load saved content. Please check administrator permissions.", true);
    return;
  }
  records.replaceChildren();
  const postsHeading = element("h3", "records-heading", "Stories and announcements");
  records.append(postsHeading);
  for (const post of postsResult.data || []) {
    const row = element("div", "admin-record");
    const details = element("div", "admin-record-details");
    details.append(element("b", "", post.title),
      element("span", "", post.kind + " · " + post.status));
    const actions = element("div", "admin-record-actions");
    const edit = element("button", "admin-action", "Edit");
    edit.type = "button";
    edit.addEventListener("click", () => {
      byId("postId").value = post.id;
      byId("postKind").value = post.kind;
      byId("postTitle").value = post.title;
      byId("postExcerpt").value = post.excerpt || "";
      byId("postBody").value = post.body || "";
      byId("postLanguage").value = post.language;
      byId("postStatus").value = post.status;
      byId("postCancel").hidden = false;
      byId("postTitle").focus();
    });
    const remove = element("button", "admin-action is-danger", "Delete");
    remove.type = "button";
    remove.addEventListener("click", async () => {
      if (!window.confirm("Delete this item?")) return;
      const { error } = await supabase.from("club_posts").delete().eq("id", post.id);
      if (error) setMessage(error.message, true);
      else { setMessage("Content deleted."); await loadAdminRecords(); await loadPublicPosts(); }
    });
    actions.append(edit, remove);
    row.append(details, actions);
    records.append(row);
  }

  records.append(element("h3", "records-heading", "Events"));
  for (const item of eventsResult.data || []) {
    const row = element("div", "admin-record");
    const details = element("div", "admin-record-details");
    details.append(element("b", "", item.title),
      element("span", "", formatDate(item.starts_at) + " · " + item.status));
    const actions = element("div", "admin-record-actions");
    const edit = element("button", "admin-action", "Edit");
    edit.type = "button";
    edit.addEventListener("click", () => {
      byId("eventId").value = item.id;
      byId("eventTitle").value = item.title;
      byId("eventDescription").value = item.description || "";
      byId("eventStarts").value = localDateTime(item.starts_at);
      byId("eventLocation").value = item.location_label || "";
      byId("eventStatus").value = item.status;
      byId("eventCancel").hidden = false;
      byId("eventTitle").focus();
    });
    const remove = element("button", "admin-action is-danger", "Delete");
    remove.type = "button";
    remove.addEventListener("click", async () => {
      if (!window.confirm("Delete this event?")) return;
      const { error } = await supabase.from("club_events").delete().eq("id", item.id);
      if (error) setMessage(error.message, true);
      else { setMessage("Event deleted."); await loadAdminRecords(); await loadPublicEvents(); }
    });
    actions.append(edit, remove);
    row.append(details, actions);
    records.append(row);
  }
  if (!records.children.length) records.append(element("p", "", "No content has been added yet."));
}

async function showAdmin(user) {
  if (!user || user.app_metadata?.role !== "admin") {
    adminUser = null;
    dashboard.hidden = true;
    loginForm.hidden = false;
    setMessage("This account is not approved for club administration.", true);
    return;
  }
  adminUser = user;
  loginForm.hidden = true;
  dashboard.hidden = false;
  byId("adminIdentity").textContent = user.email || "Club administrator";
  setMessage("Signed in successfully.");
  await loadAdminRecords();
}

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = byId("adminEmail").value.trim();
  const password = byId("adminPassword").value;
  setMessage("Signing in…");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    setMessage("Sign-in failed. Check the email and password, then try again.", true);
    return;
  }
  if (data.user?.app_metadata?.role !== "admin") {
    await supabase.auth.signOut();
    setMessage("This account does not have administrator access.", true);
    return;
  }
  await showAdmin(data.user);
});

byId("adminLogout")?.addEventListener("click", async () => {
  await supabase.auth.signOut();
  adminUser = null;
  dashboard.hidden = true;
  loginForm.hidden = false;
  loginForm.reset();
  setMessage("You have signed out.");
});

byId("postForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!adminUser) return;
  const id = byId("postId").value;
  const status = byId("postStatus").value;
  const payload = {
    kind: byId("postKind").value,
    title: byId("postTitle").value.trim(),
    excerpt: byId("postExcerpt").value.trim() || null,
    body: byId("postBody").value.trim(),
    language: byId("postLanguage").value,
    status,
    published_at: status === "published" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString()
  };
  if (id) payload.id = id;
  const { error } = await supabase.from("club_posts").upsert(payload);
  if (error) { setMessage(error.message, true); return; }
  setMessage("Content saved.");
  resetPostForm();
  await Promise.all([loadAdminRecords(), loadPublicPosts()]);
});

byId("eventForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!adminUser) return;
  const id = byId("eventId").value;
  const starts = byId("eventStarts").value;
  const payload = {
    title: byId("eventTitle").value.trim(),
    description: byId("eventDescription").value.trim(),
    starts_at: starts ? new Date(starts).toISOString() : null,
    location_label: byId("eventLocation").value.trim() || null,
    status: byId("eventStatus").value,
    updated_at: new Date().toISOString()
  };
  if (id) payload.id = id;
  const { error } = await supabase.from("club_events").upsert(payload);
  if (error) { setMessage(error.message, true); return; }
  setMessage("Event saved.");
  resetEventForm();
  await Promise.all([loadAdminRecords(), loadPublicEvents()]);
});

byId("postCancel")?.addEventListener("click", resetPostForm);
byId("eventCancel")?.addEventListener("click", resetEventForm);

supabase.auth.getSession().then(({ data, error }) => {
  if (error) console.warn("Session check failed:", error.message);
  if (data?.session?.user) showAdmin(data.session.user);
});
supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user) Promise.resolve().then(() => showAdmin(session.user));
  else {
    adminUser = null;
    if (dashboard) dashboard.hidden = true;
    if (loginForm) loginForm.hidden = false;
  }
});

byId("langToggle")?.addEventListener("click", () => {
  window.setTimeout(loadPublicPosts, 0);
});
loadPublicPosts();
loadPublicEvents();
