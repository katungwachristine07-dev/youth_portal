import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://drmjxwjarwroyqziuizj.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_esuzcGoii3qtCusqevWaRQ_6P14l6hQ';
const LEADER_PASSCODE = 'YOUTH-LEADER-2026'; // Must match expected_code in Supabase handle_new_user()
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const authPanel = document.getElementById('auth-panel');
const dashboard = document.getElementById('member-dashboard');
const greetingEl = document.getElementById('member-greeting');
const statusMsg = document.getElementById('status-msg');
const authForm = document.getElementById('auth-form');
const signupBtn = document.getElementById('signup-btn');
const signupRoleSelect = document.getElementById('signup-role');
const leaderPasscodeInput = document.getElementById('leader-passcode');
const signoutBtn = document.getElementById('signout-btn');
const announcementsList = document.getElementById('announcements-list');
const eventsList = document.getElementById('events-list');

const adminPanel = document.getElementById('admin-panel');
const adminStatus = document.getElementById('admin-status');
const announcementForm = document.getElementById('announcement-form');
const eventForm = document.getElementById('event-form');

let isAdmin = false;

function syncRolePasscodeField() {
  if (!signupRoleSelect || !leaderPasscodeInput) return;
  const isLeaderSelected = signupRoleSelect.value === 'admin';
  leaderPasscodeInput.style.display = isLeaderSelected ? 'block' : 'none';
  if (!isLeaderSelected) {
    leaderPasscodeInput.value = '';
  }
}

signupRoleSelect?.addEventListener('change', syncRolePasscodeField);
syncRolePasscodeField();

async function refreshUI() {
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user ?? null;
  isAdmin = false;

  if (user) {
    authPanel.classList.add('hidden');
    dashboard.classList.remove('hidden');
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, role')
      .eq('id', user.id)
      .single();

    const role = profile?.role || 'member';
    isAdmin = role === 'admin';
    greetingEl.textContent = `Welcome, ${profile?.full_name || user.email} (${role})`;
  } else {
    authPanel.classList.remove('hidden');
    dashboard.classList.add('hidden');
    greetingEl.textContent = '';
  }

  if (adminPanel) {
    adminPanel.style.display = isAdmin ? 'block' : 'none';
  }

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
          ${isAdmin ? `<button type="button" data-delete-announcement="${a.id}">Delete</button>` : ''}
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

  // Fetch all RSVPs to calculate headcounts and track the current user's RSVPs
  const { data: allRsvps, error: rsvpError } = await supabase
    .from('event_rsvps')
    .select('event_id, member_id, status');

  const rsvpList = rsvpError ? [] : (allRsvps || []);
  const myRsvpEventIds = new Set(
    user ? rsvpList.filter(r => r.member_id === user.id).map(r => r.event_id) : []
  );

  // Map member profiles for admin attendee view
  let profilesById = new Map();
  if (isAdmin && rsvpList.length > 0) {
    const memberIds = [...new Set(rsvpList.map(r => r.member_id))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, phone')
      .in('id', memberIds);

    (profiles || []).forEach(p => profilesById.set(p.id, p));
  }

  eventsList.innerHTML = events.length
    ? events.map(ev => {
        const eventRsvps = rsvpList.filter(r => r.event_id === ev.id);
        const goingCount = eventRsvps.length;
        const going = myRsvpEventIds.has(ev.id);

        const actionBtn = !user
          ? `<span class="muted">Sign in to RSVP</span>`
          : going
            ? `<button type="button" data-cancel-rsvp="${ev.id}">Cancel RSVP</button>`
            : `<button type="button" data-rsvp="${ev.id}">RSVP Going</button>`;

        const deleteBtn = isAdmin
          ? `<button type="button" data-delete-event="${ev.id}">Delete Event</button>`
          : '';

        let attendeeSection = '';
        if (isAdmin) {
          const attendeeItems = eventRsvps.length
            ? eventRsvps.map(r => {
                const p = profilesById.get(r.member_id);
                const name = p?.full_name || 'Unnamed Member';
                const phone = p?.phone ? ` — ${p.phone}` : '';
                return `<li>${name}${phone}</li>`;
              }).join('')
            : '<li class="muted">No RSVPs yet.</li>';

          attendeeSection = `
            <details style="margin-top: 8px;">
              <summary style="cursor: pointer;"><strong>Admin: View Attendees (${goingCount})</strong></summary>
              <ul style="margin: 6px 0 0 18px;">${attendeeItems}</ul>
            </details>
          `;
        }

        return `
          <div class="item">
            <strong>${ev.title}</strong> — <span class="muted">${ev.location} (${new Date(ev.event_date).toLocaleString()})</span>
            <p>${ev.description || ''}</p>
            <p class="muted"><strong>Going:</strong> ${goingCount}</p>
            <div class="row">
              ${actionBtn}
              ${deleteBtn}
            </div>
            ${attendeeSection}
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

announcementsList.addEventListener('click', async (e) => {
  const deleteId = e.target.getAttribute('data-delete-announcement');
  if (!deleteId || !isAdmin) return;
  if (!confirm('Delete this announcement?')) return;

  const { error } = await supabase
    .from('announcements')
    .delete()
    .eq('id', Number(deleteId));

  if (error) {
    alert('Delete error: ' + error.message);
    return;
  }
  await loadAnnouncements();
});

signupBtn.addEventListener('click', async () => {
  const full_name = document.getElementById('full-name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const role = signupRoleSelect?.value || 'member';
  const leader_passcode = leaderPasscodeInput?.value.trim() || '';
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (!full_name) {
    statusMsg.textContent = 'Please enter your Full Name to create an account.';
    return;
  }

  if (role === 'admin' && leader_passcode !== LEADER_PASSCODE) {
    statusMsg.textContent = 'Invalid Leader Passcode. Select Member or enter the approved leader passcode.';
    return;
  }

  const roleLabel = role === 'admin' ? 'Leader (Admin)' : 'Member';
  if (!confirm(`Register as ${roleLabel}? Your role cannot be changed once your account is created.`)) {
    return;
  }

  statusMsg.textContent = 'Creating account...';

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name, phone, role, leader_passcode } }
  });

  statusMsg.textContent = error
    ? error.message
    : `Account created as ${roleLabel}! Check your email if confirmation is enabled, then sign in.`;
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
  const deleteEventId = e.target.getAttribute('data-delete-event');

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
  } else if (deleteEventId && isAdmin) {
    if (!confirm('Delete this event?')) return;
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', Number(deleteEventId));
    if (error) {
      alert('Delete event error: ' + error.message);
      return;
    }
    await refreshUI();
  }
});

supabase.auth.onAuthStateChange(() => refreshUI());
refreshUI();