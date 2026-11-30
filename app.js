import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://drmjxwjarwroyqziuizj.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_esuzcGoii3qtCusqevWaRQ_6P14l6hQ';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const authPanel = document.getElementById('auth-panel');
const dashboard = document.getElementById('member-dashboard');
const greetingEl = document.getElementById('member-greeting');
const statusMsg = document.getElementById('status-msg');
const authForm = document.getElementById('auth-form');
const signupBtn = document.getElementById('signup-btn');
const signoutBtn = document.getElementById('signout-btn');
const announcementsList = document.getElementById('announcements-list');
const eventsList = document.getElementById('events-list');

const adminPanel = document.getElementById('admin-panel');
const adminStatus = document.getElementById('admin-status');
const announcementForm = document.getElementById('announcement-form');
const eventForm = document.getElementById('event-form');

async function syncAdminPanel(session) {
  if (!adminPanel) return;

  if (!session?.user) {
    adminPanel.style.display = 'none';
    return;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .single();

  if (error || profile?.role !== 'admin') {
    adminPanel.style.display = 'none';
    return;
  }

  adminPanel.style.display = 'block';
}

async function refreshUI() {
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (user) {
    authPanel.classList.add('hidden');
    dashboard.classList.remove('hidden');
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, role')
      .eq('id', user.id)
      .single();
    greetingEl.textContent = `Welcome, ${profile?.full_name || user.email} (${profile?.role || 'member'})`;
  } else {
    authPanel.classList.remove('hidden');
    dashboard.classList.add('hidden');
    greetingEl.textContent = '';
  }

  await syncAdminPanel(session);
  await loadAnnouncements();
  await loadEvents(user);
}

async function loadAnnouncements() {
  const { data, error } = await supabase
    .from('announcements')
    .select('id, title, body, is_public, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    announcementsList.innerHTML = `<p class="muted">Could not load announcements.</p>`;
    return;
  }
  announcementsList.innerHTML = data.length
    ? data.map(a => `
        <div class="item">
          <strong>${a.title}</strong> <span class="muted">${a.is_public ? '(Public)' : '(Members Only)'}</span>
          <p>${a.body}</p>
        </div>
      `).join('')
    : '<p class="muted">No announcements yet.</p>';
}

async function loadEvents(user) {
  const { data: events, error } = await supabase
    .from('events')
    .select('id, title, description, event_date, location')
    .order('event_date', { ascending: true });

  if (error) {
    eventsList.innerHTML = `<p class="muted">Could not load events.</p>`;
    return;
  }

  let myRsvpEventIds = new Set();
  if (user) {
    const { data: rsvps, error: rsvpError } = await supabase
      .from('event_rsvps')
      .select('event_id')
      .eq('member_id', user.id);
    if (!rsvpError) {
      myRsvpEventIds = new Set((rsvps || []).map(r => r.event_id));
    }
  }

  eventsList.innerHTML = events.length
    ? events.map(ev => {
        const going = myRsvpEventIds.has(ev.id);
        const actionBtn = !user
          ? `<span class="muted">Sign in to RSVP</span>`
          : going
            ? `<button data-cancel-rsvp="${ev.id}">Cancel RSVP</button>`
            : `<button data-rsvp="${ev.id}">RSVP Going</button>`;
        return `
          <div class="item">
            <strong>${ev.title}</strong> — <span class="muted">${ev.location} (${new Date(ev.event_date).toLocaleString()})</span>
            <p>${ev.description || ''}</p>
            ${actionBtn}
          </div>
        `;
      }).join('')
    : '<p class="muted">No upcoming events.</p>';
}

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  statusMsg.textContent = 'Signing in...';
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  statusMsg.textContent = error ? error.message : 'Signed in.';
  await refreshUI();
});

announcementForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  adminStatus.textContent = 'Publishing announcement...';

  const title = document.getElementById('announcement-title').value.trim();
  const body = document.getElementById('announcement-body').value.trim();

  const { error } = await supabase
    .from('announcements')
    .insert([{ title, body, is_public: true }]);

  if (error) {
    adminStatus.textContent = `Error: ${error.message}`;
    return;
  }

  announcementForm.reset();
  adminStatus.textContent = 'Announcement published.';
  await loadAnnouncements();
});

eventForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  adminStatus.textContent = 'Creating event...';

  const title = document.getElementById('event-title').value.trim();
  const eventDate = document.getElementById('event-date').value;
  const location = document.getElementById('event-location').value.trim();
  const description = document.getElementById('event-description').value.trim();

  const { error } = await supabase
    .from('events')
    .insert([{
      title,
      event_date: new Date(eventDate).toISOString(),
      location,
      description
    }]);

  if (error) {
    adminStatus.textContent = `Error: ${error.message}`;
    return;
  }

  eventForm.reset();
  adminStatus.textContent = 'Event created.';
  await loadEvents((await supabase.auth.getSession()).data.session?.user ?? null);
});

signupBtn.addEventListener('click', async () => {
  statusMsg.textContent = 'Creating account...';
  const full_name = document.getElementById('full-name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name, phone } }
  });
  statusMsg.textContent = error
    ? error.message
    : 'Account created! Check your email if confirmation is enabled, then sign in.';
  await refreshUI();
});

signoutBtn.addEventListener('click', async () => {
  await supabase.auth.signOut();
  await refreshUI();
});

eventsList.addEventListener('click', async (e) => {
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return;

  const rsvpId = e.target.getAttribute('data-rsvp');
  const cancelId = e.target.getAttribute('data-cancel-rsvp');

  if (rsvpId) {
    const { error } = await supabase
      .from('event_rsvps')
      .insert({ event_id: Number(rsvpId), member_id: userId, status: 'going' });
    if (error) {
      alert('RSVP error: ' + error.message);
      return;
    }
    await refreshUI();
  } else if (cancelId) {
    const { error } = await supabase
      .from('event_rsvps')
      .delete()
      .eq('event_id', Number(cancelId))
      .eq('member_id', userId);
    if (error) {
      alert('Cancel error: ' + error.message);
      return;
    }
    await refreshUI();
  }
});

supabase.auth.onAuthStateChange(() => refreshUI());
refreshUI();