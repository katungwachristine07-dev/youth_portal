import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://drmjxwjarwroyqziuizj.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_esuzcGoii3qtCusqevWaRQ_6P14l6hQ';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const LEADER_ROLES = new Set([
  'moderator',
  'vice_moderator',
  'secretary',
  'vice_secretary',
  'treasurer',
  'organising_secretary'
]);

const SECRETARIAT_AND_OVERSIGHT_ROLES = new Set([
  'secretary',
  'vice_secretary',
  'moderator',
  'vice_moderator'
]);

const FINANCE_ROLES = new Set([
  'treasurer',
  'moderator',
  'vice_moderator'
]);

const ROLE_LABELS = {
  member: 'Member',
  moderator: 'Moderator',
  vice_moderator: 'Vice Moderator',
  secretary: 'Secretary',
  vice_secretary: 'Vice Secretary',
  treasurer: 'Treasurer',
  organising_secretary: 'Organising Secretary (OS)'
};

// Auth & Member elements
const authPanel = document.getElementById('auth-panel');
const dashboard = document.getElementById('member-dashboard');
const greetingEl = document.getElementById('member-greeting');
const roleBadgeEl = document.getElementById('member-role-badge');
const statusMsg = document.getElementById('status-msg');
const authForm = document.getElementById('auth-form');
const signupBtn = document.getElementById('signup-btn');
const signupRoleSelect = document.getElementById('signup-role');
const leaderPasscodeInput = document.getElementById('leader-passcode');
const signoutBtn = document.getElementById('signout-btn');

// Sidebar & Topic views
const sidebarNav = document.getElementById('sidebar-nav');
const topicButtons = [...document.querySelectorAll('.nav-topic[data-topic]')];
const topicViews = {
  home: document.getElementById('topic-home'),
  announcements: document.getElementById('topic-announcements'),
  events: document.getElementById('topic-events'),
  minutes: document.getElementById('topic-minutes'),
  'financial-reports': document.getElementById('topic-financial-reports'),
  os: document.getElementById('topic-os'),
  'secretary-minutes': document.getElementById('topic-secretary-minutes'),
  'secretary-attendance': document.getElementById('topic-secretary-attendance'),
  'secretary-members': document.getElementById('topic-secretary-members'),
  'treasurer-overview': document.getElementById('topic-treasurer-overview'),
  'treasurer-projects': document.getElementById('topic-treasurer-projects'),
  'treasurer-payments': document.getElementById('topic-treasurer-payments'),
  oversight: document.getElementById('topic-oversight')
};

// Home elements
const homeOverviewCards = document.getElementById('home-overview-cards');
const homeQuickLinks = document.getElementById('home-quick-links');

// Role-specific sections
const oversightPanel = document.getElementById('oversight-panel');
const oversightSummary = document.getElementById('oversight-summary');
const moderatorPasscodeWrap = document.getElementById('moderator-passcode-wrap');
const passcodeForm = document.getElementById('passcode-form');
const newLeaderPasscodeInput = document.getElementById('new-leader-passcode');
const passcodeStatus = document.getElementById('passcode-status');

const osPanel = document.getElementById('os-panel');
const osStatus = document.getElementById('os-status');
const eventForm = document.getElementById('event-form');

const secretaryMinutesPanel = document.getElementById('secretary-minutes-panel');
const secretaryMinutesStatus = document.getElementById('secretary-minutes-status');
const minutesForm = document.getElementById('minutes-form');

const secretaryAttendancePanel = document.getElementById('secretary-attendance-panel');
const secretaryAttendanceStatus = document.getElementById('secretary-attendance-status');
const eventAttendanceForm = document.getElementById('event-attendance-form');
const attendanceEventSelect = document.getElementById('attendance-event-id');
const attendanceMemberSelect = document.getElementById('attendance-member-select');
const attendancePersonNameInput = document.getElementById('attendance-person-name');
const attendancePersonPhoneInput = document.getElementById('attendance-person-phone');
const postEventAttendanceBtn = document.getElementById('post-event-attendance-btn');
const attendanceDraftList = document.getElementById('attendance-draft-list');

const secretaryMembersPanel = document.getElementById('secretary-members-panel');
const secretaryMembersStatus = document.getElementById('secretary-members-status');
const memberRecordForm = document.getElementById('member-record-form');
const memberRecordsList = document.getElementById('member-records-list');

const treasurerOverviewPanel = document.getElementById('treasurer-overview-panel');
const treasurerProjectsPanel = document.getElementById('treasurer-projects-panel');
const treasurerPaymentsPanel = document.getElementById('treasurer-payments-panel');
const treasurerAccountSummary = document.getElementById('treasurer-account-summary');
const postReportForm = document.getElementById('post-report-form');
const postReportStatus = document.getElementById('post-report-status');
const projectTxForm = document.getElementById('project-tx-form');
const projectTxStatus = document.getElementById('project-tx-status');
const projectGroupPerformanceEl = document.getElementById('project-group-performance');
const projectTxListEl = document.getElementById('project-tx-list');
const treasurerStatus = document.getElementById('treasurer-status');
const paymentForm = document.getElementById('payment-form');
const paymentMemberSelect = document.getElementById('payment-member-id');
const paymentEventSelect = document.getElementById('payment-event-id');
const paymentsList = document.getElementById('payments-list');

const financialReportsSection = document.getElementById('financial-reports-section');
const financialReportsList = document.getElementById('financial-reports-list');

const announcementComposerWrap = document.getElementById('announcement-composer-wrap');
const adminStatus = document.getElementById('admin-status');
const announcementForm = document.getElementById('announcement-form');
const announcementsList = document.getElementById('announcements-list');
const eventsList = document.getElementById('events-list');

const minutesSection = document.getElementById('minutes-section');
const minutesList = document.getElementById('minutes-list');

let currentRole = 'member';
let isLeader = false;
let canManageSecretariat = false;
let canManageFinance = false;
let canDeleteItems = false;
let activeTopic = 'home';
let cachedEvents = [];
let cachedProfiles = [];
let attendanceDraftByEvent = new Map();
let latestFinancialSnapshot = {
  totalAccountMoney: 0,
  memberPaymentsTotal: 0,
  totalSales: 0,
  totalProfit: 0,
  totalLoss: 0,
  rankedGroups: []
};

function syncRolePasscodeField() {
  if (!signupRoleSelect || !leaderPasscodeInput) return;
  const isLeaderSelected = LEADER_ROLES.has(signupRoleSelect.value);
  leaderPasscodeInput.style.display = isLeaderSelected ? 'block' : 'none';
  if (!isLeaderSelected) {
    leaderPasscodeInput.value = '';
  }
}

signupRoleSelect?.addEventListener('change', syncRolePasscodeField);
syncRolePasscodeField();

function isTopicAllowed(topicKey, user) {
  if (topicKey === 'home' || topicKey === 'announcements' || topicKey === 'events') return true;
  if (topicKey === 'minutes' || topicKey === 'financial-reports') return Boolean(user);
  if (topicKey === 'os') return ['organising_secretary', 'moderator', 'vice_moderator'].includes(currentRole);
  if (
    topicKey === 'secretary-minutes' ||
    topicKey === 'secretary-attendance' ||
    topicKey === 'secretary-members'
  ) {
    return SECRETARIAT_AND_OVERSIGHT_ROLES.has(currentRole);
  }
  if (
    topicKey === 'treasurer-overview' ||
    topicKey === 'treasurer-projects' ||
    topicKey === 'treasurer-payments'
  ) {
    return FINANCE_ROLES.has(currentRole);
  }
  if (topicKey === 'oversight') return ['moderator', 'vice_moderator'].includes(currentRole);
  return false;
}

function selectTopic(topicKey, user) {
  const targetTopic = isTopicAllowed(topicKey, user) ? topicKey : 'home';
  activeTopic = targetTopic;

  topicButtons.forEach(btn => {
    const key = btn.getAttribute('data-topic');
    btn.classList.toggle('active', key === activeTopic);
  });

  Object.entries(topicViews).forEach(([key, viewEl]) => {
    if (!viewEl) return;
    viewEl.classList.toggle('hidden', key !== activeTopic);
  });
}

sidebarNav?.addEventListener('click', async (e) => {
  const btn = e.target.closest('.nav-topic[data-topic]');
  if (!btn) return;
  const topicKey = btn.getAttribute('data-topic');
  const { data: { session } } = await supabase.auth.getSession();
  selectTopic(topicKey, session?.user ?? null);
});

homeQuickLinks?.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-jump-topic]');
  if (!btn) return;
  const topicKey = btn.getAttribute('data-jump-topic');
  const { data: { session } } = await supabase.auth.getSession();
  selectTopic(topicKey, session?.user ?? null);
});

function renderHomeOverview(user, announcementsCount, eventsCount) {
  if (!homeOverviewCards || !homeQuickLinks) return;

  const roleText = ROLE_LABELS[currentRole] || currentRole;
  const accountLine = canManageFinance || ['moderator', 'vice_moderator'].includes(currentRole)
    ? ` | <strong>Total Account Money:</strong> ${latestFinancialSnapshot.totalAccountMoney.toFixed(2)}`
    : '';

  homeOverviewCards.innerHTML = `
    <p><strong>Parish / Community:</strong> Our Lady of the Holy Rosary</p>
    <p class="muted">
      <strong>Role:</strong> ${roleText} |
      <strong>Announcements:</strong> ${announcementsCount} |
      <strong>Events:</strong> ${eventsCount}${accountLine}
    </p>
  `;

  const allowedButtons = topicButtons.filter(btn => {
    const key = btn.getAttribute('data-topic');
    return key !== 'home' && isTopicAllowed(key, user);
  });

  homeQuickLinks.innerHTML = allowedButtons
    .map(btn => {
      const key = btn.getAttribute('data-topic');
      const label = btn.textContent.trim();
      return `<button type="button" data-jump-topic="${key}">${label}</button>`;
    })
    .join('');
}

function setRolePanels(user) {
  const canOversight = ['moderator', 'vice_moderator'].includes(currentRole);
  const canSecretary = SECRETARIAT_AND_OVERSIGHT_ROLES.has(currentRole);
  const canOS = ['organising_secretary', 'moderator', 'vice_moderator'].includes(currentRole);
  const canTreasurer = FINANCE_ROLES.has(currentRole);

  if (oversightPanel) oversightPanel.style.display = canOversight ? 'block' : 'none';
  if (moderatorPasscodeWrap) {
    moderatorPasscodeWrap.style.display = currentRole === 'moderator' ? 'block' : 'none';
  }
  if (osPanel) osPanel.style.display = canOS ? 'block' : 'none';
  if (secretaryMinutesPanel) secretaryMinutesPanel.style.display = canSecretary ? 'block' : 'none';
  if (secretaryAttendancePanel) secretaryAttendancePanel.style.display = canSecretary ? 'block' : 'none';
  if (secretaryMembersPanel) secretaryMembersPanel.style.display = canSecretary ? 'block' : 'none';
  if (treasurerOverviewPanel) treasurerOverviewPanel.style.display = canTreasurer ? 'block' : 'none';
  if (treasurerProjectsPanel) treasurerProjectsPanel.style.display = canTreasurer ? 'block' : 'none';
  if (treasurerPaymentsPanel) treasurerPaymentsPanel.style.display = canTreasurer ? 'block' : 'none';
  if (announcementComposerWrap) announcementComposerWrap.style.display = isLeader ? 'block' : 'none';
  if (minutesSection) minutesSection.classList.toggle('hidden', !user);
  if (financialReportsSection) financialReportsSection.classList.toggle('hidden', !user);

  topicButtons.forEach(btn => {
    const key = btn.getAttribute('data-topic');
    btn.classList.toggle('hidden', !isTopicAllowed(key, user));
  });

  selectTopic(activeTopic, user);
}

async function refreshUI() {
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  currentRole = 'member';
  isLeader = false;
  canManageSecretariat = false;
  canManageFinance = false;
  canDeleteItems = false;

  if (user) {
    authPanel?.classList.add('hidden');
    dashboard?.classList.remove('hidden');

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, role, is_active')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Failed to load profile role:', profileError.message);
    }

    currentRole = profile?.role || 'member';
    isLeader = LEADER_ROLES.has(currentRole);
    canManageSecretariat = SECRETARIAT_AND_OVERSIGHT_ROLES.has(currentRole);
    canManageFinance = FINANCE_ROLES.has(currentRole);
    canDeleteItems = canManageSecretariat;

    const label = ROLE_LABELS[currentRole] || currentRole;
    if (greetingEl) greetingEl.textContent = `Welcome, ${profile?.full_name || user.email} (${currentRole})`;
    if (roleBadgeEl) roleBadgeEl.textContent = `Active Role: ${label}${profile?.is_active === false ? ' — Account marked inactive' : ''}`;
  } else {
    authPanel?.classList.remove('hidden');
    dashboard?.classList.add('hidden');
    if (greetingEl) greetingEl.textContent = '';
    if (roleBadgeEl) roleBadgeEl.textContent = '';
    activeTopic = 'home';
  }

  setRolePanels(user);

  const announcements = await loadAnnouncements();
  const events = await loadEvents(user);

  if (user) {
    await loadMinutes();
    await loadFinancialReports();
  }
  if (canManageSecretariat) {
    await loadMemberRecords();
    populateAttendanceControls();
    renderAttendanceDraftList();
  }
  if (canManageFinance) {
    await populatePaymentDropdowns();
    await loadPayments();
    await loadProjectTransactionsAndPerformance();
  }
  if (['moderator', 'vice_moderator'].includes(currentRole)) {
    await loadOversightSummary();
  }
  if (currentRole === 'moderator') {
    await loadLeaderPasscode();
  }

  renderHomeOverview(user, announcements.length, events.length);
}

async function loadLeaderPasscode() {
  if (!newLeaderPasscodeInput) return;
  const { data, error } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', 'leader_passcode')
    .single();

  if (!error && data?.value) {
    newLeaderPasscodeInput.value = data.value;
  }
}

async function loadAnnouncements() {
  const { data, error } = await supabase
    .from('announcements')
    .select('id, title, body, is_public, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    announcementsList.innerHTML = `<p class="muted">Could not load announcements.</p>`;
    return [];
  }

  const rows = data || [];
  announcementsList.innerHTML = rows.length
    ? rows.map(a => `
        <div class="item">
          <strong>${a.title}</strong> <span class="muted">${a.is_public ? '(Public)' : '(Members Only)'}</span>
          <p>${a.body}</p>
          ${canDeleteItems ? `<button type="button" data-delete-announcement="${a.id}">Delete</button>` : ''}
        </div>
      `).join('')
    : '<p class="muted">No announcements yet.</p>';

  return rows;
}

async function loadEvents(user) {
  const { data: events, error } = await supabase
    .from('events')
    .select('id, title, description, event_date, location, transport_fee, transport_notes, attendees_published, published_attendees')
    .order('event_date', { ascending: true });

  if (error) {
    eventsList.innerHTML = `<p class="muted">Could not load events.</p>`;
    return [];
  }

  cachedEvents = events || [];

  const { data: allRsvps } = await supabase
    .from('event_rsvps')
    .select('event_id, member_id, status, rsvp_status');

  const rsvpList = allRsvps || [];
  const myRsvpEventIds = new Set(
    user ? rsvpList.filter(r => r.member_id === user.id).map(r => r.event_id) : []
  );

  let profilesById = new Map();
  if (canManageSecretariat && rsvpList.length > 0) {
    const memberIds = [...new Set(rsvpList.map(r => r.member_id).filter(Boolean))];
    if (memberIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, phone, is_active')
        .in('id', memberIds);

      (profiles || []).forEach(p => profilesById.set(p.id, p));
    }
  }

  const canConfirmRsvp = canManageSecretariat;
  const canPublishAttendees = canManageSecretariat;
  const canEditTransport = ['organising_secretary', 'moderator', 'vice_moderator'].includes(currentRole);

  eventsList.innerHTML = cachedEvents.length
    ? cachedEvents.map(ev => {
        const eventRsvps = rsvpList.filter(r => r.event_id === ev.id);
        const goingCount = eventRsvps.length;
        const confirmedCount = eventRsvps.filter(r => r.rsvp_status === 'confirmed').length;
        const going = myRsvpEventIds.has(ev.id);
        const feeDisplay = Number(ev.transport_fee || 0) > 0
          ? `Transport Fee: <strong>${Number(ev.transport_fee).toFixed(2)}</strong>`
          : `Transport Fee: <strong>Free (0.00)</strong>`;

        const rsvpActionBtn = !user
          ? `<span class="muted">Sign in to RSVP</span>`
          : going
            ? `<button type="button" data-cancel-rsvp="${ev.id}">Cancel RSVP</button>`
            : `<button type="button" data-rsvp="${ev.id}">RSVP Going</button>`;

        const deleteEventBtn = canDeleteItems
          ? `<button type="button" data-delete-event="${ev.id}">Delete Event</button>`
          : '';

        const publishAttendeesBtn = canPublishAttendees
          ? `<button type="button" data-publish-attendees="${ev.id}">Publish Confirmed Attendees</button>`
          : '';

        const editTransportBtn = canEditTransport
          ? `<button type="button" data-edit-transport="${ev.id}" data-current-fee="${ev.transport_fee ?? 0}" data-current-notes="${encodeURIComponent(ev.transport_notes || '')}">Set Transport Fee</button>`
          : '';

        let publicAttendeesHtml = '';
        if (ev.attendees_published && Array.isArray(ev.published_attendees) && ev.published_attendees.length > 0) {
          publicAttendeesHtml = `
            <div style="margin-top: 10px; padding: 10px 12px; background: #eef4fc; border-left: 4px solid #16498a; border-radius: 6px;">
              <strong>Posted Event Attendance List (${ev.published_attendees.length}):</strong>
              <ul style="margin: 6px 0 0 18px;">
                ${ev.published_attendees.map(att => `<li>${att.full_name}${att.phone ? ` (${att.phone})` : ''}</li>`).join('')}
              </ul>
            </div>
          `;
        }

        let leaderRsvpSection = '';
        if (canConfirmRsvp) {
          const rowsHtml = eventRsvps.length
            ? eventRsvps.map(r => {
                const p = profilesById.get(r.member_id);
                const shortId = r.member_id ? String(r.member_id).slice(0, 8) : 'Unknown';
                const name = p?.full_name?.trim() || `Member (${shortId})`;
                const phone = p?.phone ? ` — ${p.phone}` : '';
                const confirmed = r.rsvp_status === 'confirmed';
                return `
                  <li style="margin-bottom: 6px;">
                    <strong>${name}</strong>${phone} — <span>${confirmed ? 'Confirmed' : 'Pending'}</span>
                    ${!confirmed ? `<button type="button" data-confirm-rsvp-event="${ev.id}" data-confirm-rsvp-member="${r.member_id}">Confirm RSVP</button>` : ''}
                  </li>
                `;
              }).join('')
            : '<li class="muted">No RSVPs yet.</li>';

          leaderRsvpSection = `
            <details style="margin-top: 8px;">
              <summary style="cursor: pointer;"><strong>Secretariat RSVP Recording (${confirmedCount}/${goingCount} Confirmed)</strong></summary>
              <ul style="margin: 6px 0 0 18px;">${rowsHtml}</ul>
            </details>
          `;
        }

        return `
          <div class="item">
            <strong>${ev.title}</strong> — <span class="muted">${ev.location} (${new Date(ev.event_date).toLocaleString()})</span>
            <p>${ev.description || ''}</p>
            <p>${feeDisplay}${ev.transport_notes ? ` <span class="muted">— ${ev.transport_notes}</span>` : ''}</p>
            <p class="muted"><strong>Going:</strong> ${goingCount} | <strong>Confirmed:</strong> ${confirmedCount}</p>
            <div class="row">
              ${rsvpActionBtn}
              ${editTransportBtn}
              ${publishAttendeesBtn}
              ${deleteEventBtn}
            </div>
            ${publicAttendeesHtml}
            ${leaderRsvpSection}
          </div>
        `;
      }).join('')
    : '<p class="muted">No upcoming events.</p>';

  return cachedEvents;
}

async function loadMinutes() {
  if (!minutesList) return;
  const { data, error } = await supabase
    .from('meeting_minutes')
    .select('id, title, meeting_date, content, created_at')
    .order('meeting_date', { ascending: false });

  if (error) {
    minutesList.innerHTML = `<p class="muted">Could not load meeting minutes.</p>`;
    return;
  }

  minutesList.innerHTML = data.length
    ? data.map(m => `
        <div class="item">
          <strong>${m.title}</strong> <span class="muted">(${m.meeting_date})</span>
          <p>${m.content}</p>
        </div>
      `).join('')
    : '<p class="muted">No meeting minutes posted yet.</p>';
}

async function loadFinancialReports() {
  if (!financialReportsList) return;
  const { data, error } = await supabase
    .from('transaction_reports')
    .select('id, title, notes, total_account_money, member_payments_total, total_sales, total_profit, total_loss, group_rankings, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    financialReportsList.innerHTML = `<p class="muted">Could not load published transaction reports.</p>`;
    return;
  }

  const reports = data || [];
  financialReportsList.innerHTML = reports.length
    ? reports.map(rep => {
        const rankings = Array.isArray(rep.group_rankings) ? rep.group_rankings : [];
        const rankingsHtml = rankings.length
          ? `<div style="margin-top: 8px; padding: 8px 12px; background: #eef4fc; border-left: 4px solid #16498a; border-radius: 6px;">
              <strong>Project Group Sales Performance:</strong>
              <ul style="margin: 6px 0 0 18px;">
                ${rankings.map((g, idx) => `
                  <li>
                    <strong>#${idx + 1} ${g.groupName}</strong> (${g.projectName}) —
                    Sales: <strong>${Number(g.totalSales || 0).toFixed(2)}</strong> |
                    Profits: ${Number(g.profit || 0).toFixed(2)} |
                    Losses: ${Number(g.loss || 0).toFixed(2)}
                  </li>
                `).join('')}
              </ul>
            </div>`
          : '';

        return `
          <div class="item">
            <strong>${rep.title}</strong>
            <span class="muted"> — Posted ${new Date(rep.created_at).toLocaleString()}</span>
            <p style="margin-top: 8px;">
              <strong>Total Money in Account:</strong> <span style="color: #0f294a; font-weight: 700;">${Number(rep.total_account_money || 0).toFixed(2)}</span>
            </p>
            <p class="muted">
              Member Payments Collected: <strong>${Number(rep.member_payments_total || 0).toFixed(2)}</strong> |
              Total Project Sales: <strong>${Number(rep.total_sales || 0).toFixed(2)}</strong> |
              Total Profits: <strong style="color: #16498a;">+${Number(rep.total_profit || 0).toFixed(2)}</strong> |
              Total Losses: <strong style="color: #c81e2b;">-${Number(rep.total_loss || 0).toFixed(2)}</strong>
            </p>
            ${rep.notes ? `<p>${rep.notes}</p>` : ''}
            ${rankingsHtml}
            ${canManageFinance ? `<button type="button" class="btn-crimson" style="margin-top: 8px;" data-delete-report="${rep.id}">Delete Report</button>` : ''}
          </div>
        `;
      }).join('')
    : '<p class="muted">No transaction reports have been posted yet.</p>';
}

financialReportsList?.addEventListener('click', async (e) => {
  const reportId = e.target.getAttribute('data-delete-report');
  if (!reportId || !canManageFinance) return;
  if (!confirm('Delete this published transaction report?')) return;

  const { error } = await supabase
    .from('transaction_reports')
    .delete()
    .eq('id', Number(reportId));

  if (error) {
    alert('Delete report error: ' + error.message);
    return;
  }
  await loadFinancialReports();
});

async function loadMemberRecords() {
  if (!canManageSecretariat || !memberRecordsList) {
    if (memberRecordsList) memberRecordsList.innerHTML = '';
    return;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, role, is_active')
    .order('full_name', { ascending: true });

  if (error) {
    memberRecordsList.innerHTML = `<p class="muted">Could not load member records.</p>`;
    return;
  }

  cachedProfiles = data || [];

  memberRecordsList.innerHTML = cachedProfiles.length
    ? cachedProfiles.map(p => `
        <div class="item">
          <strong>${p.full_name || 'Unnamed'}</strong> <span class="muted">(${p.role})</span>
          ${p.phone ? `<span class="muted"> — ${p.phone}</span>` : ''}
          <span> — <strong>${p.is_active === false ? 'Non-Active' : 'Active'}</strong></span>
          <div class="row" style="margin-top: 6px;">
            <button type="button" data-toggle-active="${p.id}" data-next-active="${p.is_active === false ? 'true' : 'false'}">
              ${p.is_active === false ? 'Mark Active' : 'Mark Non-Active'}
            </button>
            <button type="button" data-delete-member-record="${p.id}">Remove Record</button>
          </div>
        </div>
      `).join('')
    : '<p class="muted">No registered member records yet.</p>';
}

function populateAttendanceControls() {
  if (!attendanceEventSelect || !attendanceMemberSelect) return;

  const previousEventId = attendanceEventSelect.value;
  attendanceEventSelect.innerHTML = cachedEvents.length
    ? cachedEvents.map(ev => `<option value="${ev.id}">${ev.title}</option>`).join('')
    : '<option value="">No events available</option>';

  if (previousEventId && [...attendanceEventSelect.options].some(o => o.value === previousEventId)) {
    attendanceEventSelect.value = previousEventId;
  }

  attendanceMemberSelect.innerHTML =
    '<option value="">-- Custom / Walk-In Attendee Name Below --</option>' +
    cachedProfiles.map(p => `<option value="${p.id}">${p.full_name || p.id}${p.phone ? ` (${p.phone})` : ''}</option>`).join('');
}

function getAttendanceListForEvent(eventId) {
  const numericId = Number(eventId);
  if (!attendanceDraftByEvent.has(numericId)) {
    const ev = cachedEvents.find(item => Number(item.id) === numericId);
    const seedList = Array.isArray(ev?.published_attendees)
      ? ev.published_attendees.map(att => ({
          full_name: att.full_name || 'Member',
          phone: att.phone || ''
        }))
      : [];
    attendanceDraftByEvent.set(numericId, seedList);
  }
  return attendanceDraftByEvent.get(numericId) || [];
}

function renderAttendanceDraftList() {
  if (!attendanceDraftList || !attendanceEventSelect) return;
  const evId = Number(attendanceEventSelect.value);
  if (!evId) {
    attendanceDraftList.innerHTML = '<p class="muted">Create an event first to register an attendance list.</p>';
    return;
  }

  const list = getAttendanceListForEvent(evId);
  attendanceDraftList.innerHTML = `
    <strong>Event Attendance List Queue (${list.length}):</strong>
    ${list.length
      ? `<ul style="margin: 6px 0 0 18px;">
          ${list.map((person, idx) => `
            <li style="margin-bottom: 4px;">
              ${person.full_name}${person.phone ? ` (${person.phone})` : ''}
              <button type="button" data-remove-attendance-idx="${idx}" style="margin-left: 8px; padding: 3px 8px; font-size: 0.8rem;">Remove</button>
            </li>
          `).join('')}
        </ul>`
      : '<p class="muted">No attendees added to this list yet.</p>'}
  `;
}

attendanceEventSelect?.addEventListener('change', () => {
  renderAttendanceDraftList();
});

attendanceMemberSelect?.addEventListener('change', () => {
  const selectedId = attendanceMemberSelect.value;
  if (!selectedId) return;
  const found = cachedProfiles.find(p => String(p.id) === String(selectedId));
  if (found) {
    if (attendancePersonNameInput) attendancePersonNameInput.value = found.full_name || '';
    if (attendancePersonPhoneInput) attendancePersonPhoneInput.value = found.phone || '';
  }
});

eventAttendanceForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!canManageSecretariat) return;

  const evId = Number(attendanceEventSelect?.value);
  if (!evId) {
    secretaryAttendanceStatus.textContent = 'Please select an event first.';
    return;
  }

  const nameVal = attendancePersonNameInput?.value.trim() || '';
  const phoneVal = attendancePersonPhoneInput?.value.trim() || '';
  if (!nameVal) {
    secretaryAttendanceStatus.textContent = 'Please select a member or enter an attendee name.';
    return;
  }

  const currentList = getAttendanceListForEvent(evId);
  currentList.push({ full_name: nameVal, phone: phoneVal });
  attendanceDraftByEvent.set(evId, currentList);

  if (attendancePersonNameInput) attendancePersonNameInput.value = '';
  if (attendancePersonPhoneInput) attendancePersonPhoneInput.value = '';
  if (attendanceMemberSelect) attendanceMemberSelect.value = '';

  secretaryAttendanceStatus.textContent = `Added ${nameVal} to event attendance list. Click "Post Attendance List to Events" to publish.`;
  renderAttendanceDraftList();
});

attendanceDraftList?.addEventListener('click', (e) => {
  const idxAttr = e.target.getAttribute('data-remove-attendance-idx');
  if (idxAttr === null || !canManageSecretariat) return;
  const evId = Number(attendanceEventSelect?.value);
  const currentList = getAttendanceListForEvent(evId);
  currentList.splice(Number(idxAttr), 1);
  attendanceDraftByEvent.set(evId, currentList);
  renderAttendanceDraftList();
});

postEventAttendanceBtn?.addEventListener('click', async () => {
  if (!canManageSecretariat) return;
  const evId = Number(attendanceEventSelect?.value);
  if (!evId) {
    secretaryAttendanceStatus.textContent = 'Please select an event first.';
    return;
  }

  const attendeeList = getAttendanceListForEvent(evId);
  secretaryAttendanceStatus.textContent = 'Posting event attendance list...';

  const { error } = await supabase
    .from('events')
    .update({
      attendees_published: true,
      published_attendees: attendeeList
    })
    .eq('id', evId);

  if (error) {
    secretaryAttendanceStatus.textContent = `Error posting attendance list: ${error.message}`;
    return;
  }

  secretaryAttendanceStatus.textContent = `Posted ${attendeeList.length} attendee(s) to the Events & RSVPs list.`;
  await loadEvents((await supabase.auth.getSession()).data.session?.user ?? null);
});

async function populatePaymentDropdowns() {
  if (!paymentMemberSelect || !paymentEventSelect) return;

  const { data: members } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .order('full_name', { ascending: true });

  paymentMemberSelect.innerHTML = (members || [])
    .map(m => `<option value="${m.id}">${m.full_name || m.id} (${m.role})</option>`)
    .join('');

  const { data: events } = await supabase
    .from('events')
    .select('id, title')
    .order('event_date', { ascending: true });

  paymentEventSelect.innerHTML = `<option value="">General / Non-Event Account</option>` + (events || [])
    .map(ev => `<option value="${ev.id}">${ev.title}</option>`)
    .join('');
}

async function loadPayments() {
  if (!paymentsList) return;
  const { data: payments, error } = await supabase
    .from('account_payments')
    .select('id, member_id, event_id, description, amount_due, amount_paid, payment_status, confirmed_at')
    .order('created_at', { ascending: false });

  if (error) {
    paymentsList.innerHTML = `<p class="muted">Could not load account payments.</p>`;
    return [];
  }

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name');
  const nameMap = new Map((profiles || []).map(p => [p.id, p.full_name || p.id]));

  const rows = payments || [];
  paymentsList.innerHTML = rows.length
    ? rows.map(pay => `
        <div class="item">
          <strong>${nameMap.get(pay.member_id) || 'Member'}</strong> — ${pay.description}
          <p class="muted">Due: ${Number(pay.amount_due).toFixed(2)} | Paid: ${Number(pay.amount_paid).toFixed(2)} | Status: <strong>${pay.payment_status}</strong></p>
          ${pay.payment_status !== 'paid' ? `<button type="button" data-confirm-payment="${pay.id}" data-amount-due="${pay.amount_due}">Confirm Paid</button>` : '<span class="muted">Payment Confirmed</span>'}
        </div>
      `).join('')
    : '<p class="muted">No account payment entries yet.</p>';

  return rows;
}

async function loadProjectTransactionsAndPerformance() {
  if (!treasurerAccountSummary || !projectGroupPerformanceEl || !projectTxListEl) return;

  const [{ data: txRows, error: txError }, { data: paymentRows }] = await Promise.all([
    supabase
      .from('project_transactions')
      .select('id, project_name, group_name, entry_type, sales_amount, amount, notes, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('account_payments')
      .select('amount_paid')
  ]);

  if (txError) {
    projectTxListEl.innerHTML = `<p class="muted">Could not load project transactions (${txError.message}).</p>`;
    return;
  }

  const txs = txRows || [];
  const memberPaymentsTotal = (paymentRows || []).reduce((sum, p) => sum + Number(p.amount_paid || 0), 0);

  let totalSales = 0;
  let totalProfit = 0;
  let totalLoss = 0;
  let projectNetCash = 0;

  const groupStatsMap = new Map();

  txs.forEach(tx => {
    const sales = Number(tx.sales_amount || 0);
    const amt = Number(tx.amount || 0);
    const projectName = tx.project_name || 'Untitled Project';
    const groupName = tx.group_name || 'General Group';

    totalSales += sales;

    if (tx.entry_type === 'profit') {
      totalProfit += amt;
      projectNetCash += amt;
    } else if (tx.entry_type === 'sale') {
      projectNetCash += amt;
    } else if (tx.entry_type === 'loss') {
      totalLoss += amt;
      projectNetCash -= amt;
    } else if (tx.entry_type === 'expense') {
      projectNetCash -= amt;
    }

    const key = `${projectName}|||${groupName}`;
    if (!groupStatsMap.has(key)) {
      groupStatsMap.set(key, {
        projectName,
        groupName,
        totalSales: 0,
        profit: 0,
        loss: 0,
        transactionsCount: 0
      });
    }

    const entry = groupStatsMap.get(key);
    entry.totalSales += sales;
    if (tx.entry_type === 'profit') entry.profit += amt;
    if (tx.entry_type === 'loss') entry.loss += amt;
    entry.transactionsCount += 1;
  });

  const totalAccountMoney = memberPaymentsTotal + projectNetCash;
  const rankedGroups = [...groupStatsMap.values()].sort((a, b) => b.totalSales - a.totalSales);

  latestFinancialSnapshot = {
    totalAccountMoney,
    memberPaymentsTotal,
    totalSales,
    totalProfit,
    totalLoss,
    rankedGroups
  };

  treasurerAccountSummary.innerHTML = `
    <p><strong>Total Money in Account:</strong> <span style="font-size: 1.15rem; color: #0f294a;">${totalAccountMoney.toFixed(2)}</span></p>
    <p class="muted">
      Member Payments Collected: <strong>${memberPaymentsTotal.toFixed(2)}</strong> |
      Total Project Sales: <strong>${totalSales.toFixed(2)}</strong> |
      Total Profits: <strong style="color: #16498a;">+${totalProfit.toFixed(2)}</strong> |
      Total Losses: <strong style="color: #c81e2b;">-${totalLoss.toFixed(2)}</strong>
    </p>
  `;

  projectGroupPerformanceEl.innerHTML = rankedGroups.length
    ? rankedGroups.map((g, index) => `
        <div class="item">
          <strong>#${index + 1} ${g.groupName}</strong> — <span class="muted">Project: ${g.projectName}</span>
          <p>
            <strong>Sales Recorded: ${g.totalSales.toFixed(2)}</strong> |
            Profits: <strong>${g.profit.toFixed(2)}</strong> |
            Losses: <strong>${g.loss.toFixed(2)}</strong> |
            Entries: <strong>${g.transactionsCount}</strong>
          </p>
        </div>
      `).join('')
    : '<p class="muted">No project group sales recorded yet.</p>';

  projectTxListEl.innerHTML = txs.length
    ? txs.map(tx => {
        const isNegative = tx.entry_type === 'loss' || tx.entry_type === 'expense';
        const sign = isNegative ? '-' : '+';
        const typeLabel = {
          sale: 'Sale',
          profit: 'Profit',
          loss: 'Loss',
          expense: 'Expense'
        }[tx.entry_type] || tx.entry_type;

        return `
          <div class="item">
            <strong>${tx.project_name}</strong> — <span class="muted">Group: ${tx.group_name} (${typeLabel})</span>
            <p>
              Account Impact: <strong style="color: ${isNegative ? '#c81e2b' : '#16498a'};">${sign}${Number(tx.amount || 0).toFixed(2)}</strong> |
              Sales: <strong>${Number(tx.sales_amount || 0).toFixed(2)}</strong>
            </p>
            ${tx.notes ? `<p class="muted">${tx.notes}</p>` : ''}
            ${canManageFinance ? `<button type="button" data-delete-project-tx="${tx.id}">Delete Entry</button>` : ''}
          </div>
        `;
      }).join('')
    : '<p class="muted">No project transactions recorded yet.</p>';
}

postReportForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!canManageFinance) return;

  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return;

  postReportStatus.textContent = 'Posting transaction report to members...';
  await loadProjectTransactionsAndPerformance();

  const title = document.getElementById('report-title').value.trim();
  const notes = document.getElementById('report-notes').value.trim();

  const { error } = await supabase
    .from('transaction_reports')
    .insert([{
      title,
      notes,
      total_account_money: latestFinancialSnapshot.totalAccountMoney,
      member_payments_total: latestFinancialSnapshot.memberPaymentsTotal,
      total_sales: latestFinancialSnapshot.totalSales,
      total_profit: latestFinancialSnapshot.totalProfit,
      total_loss: latestFinancialSnapshot.totalLoss,
      group_rankings: latestFinancialSnapshot.rankedGroups,
      posted_by: session.user.id
    }]);

  if (error) {
    postReportStatus.textContent = `Error: ${error.message}`;
    return;
  }

  postReportForm.reset();
  postReportStatus.textContent = 'Transaction report posted! All members can now view it under Financial Reports.';
  await loadFinancialReports();
});

projectTxForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!canManageFinance) return;

  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return;

  projectTxStatus.textContent = 'Saving project transaction...';
  const projectName = document.getElementById('project-tx-name').value.trim();
  const groupName = document.getElementById('project-group-name').value.trim() || 'General Group';
  const entryType = document.getElementById('project-tx-type').value;
  const salesAmount = Number(document.getElementById('project-tx-sales').value || 0);
  const amount = Number(document.getElementById('project-tx-amount').value || 0);
  const notes = document.getElementById('project-tx-notes').value.trim();

  const { error } = await supabase
    .from('project_transactions')
    .insert([{
      project_name: projectName,
      group_name: groupName,
      entry_type: entryType,
      sales_amount: salesAmount,
      amount: amount,
      notes,
      recorded_by: session.user.id
    }]);

  if (error) {
    projectTxStatus.textContent = `Error: ${error.message}`;
    return;
  }

  projectTxForm.reset();
  document.getElementById('project-tx-sales').value = '0';
  document.getElementById('project-tx-amount').value = '0';
  projectTxStatus.textContent = 'Project transaction saved and totals updated.';
  await loadProjectTransactionsAndPerformance();
});

projectTxListEl?.addEventListener('click', async (e) => {
  const txId = e.target.getAttribute('data-delete-project-tx');
  if (!txId || !canManageFinance) return;
  if (!confirm('Delete this project transaction?')) return;

  const { error } = await supabase
    .from('project_transactions')
    .delete()
    .eq('id', Number(txId));

  if (error) {
    alert('Delete error: ' + error.message);
    return;
  }
  await loadProjectTransactionsAndPerformance();
});

async function loadOversightSummary() {
  if (!oversightSummary) return;

  const [
    { count: membersCount },
    { count: eventsCount },
    { count: minutesCount },
    { data: payments },
    { data: projectTxs }
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('events').select('*', { count: 'exact', head: true }),
    supabase.from('meeting_minutes').select('*', { count: 'exact', head: true }),
    supabase.from('account_payments').select('amount_paid, payment_status'),
    supabase.from('project_transactions').select('entry_type, amount, sales_amount')
  ]);

  const memberPaymentsTotal = (payments || []).reduce((sum, p) => sum + Number(p.amount_paid || 0), 0);
  const confirmedCount = (payments || []).filter(p => p.payment_status === 'paid').length;
  const projectNet = (projectTxs || []).reduce((sum, tx) => {
    const amt = Number(tx.amount || 0);
    return (tx.entry_type === 'loss' || tx.entry_type === 'expense') ? sum - amt : sum + amt;
  }, 0);
  const totalAccountMoney = memberPaymentsTotal + projectNet;

  oversightSummary.innerHTML = `
    <p><strong>Total Member Profiles:</strong> ${membersCount ?? 0}</p>
    <p><strong>Scheduled Events:</strong> ${eventsCount ?? 0}</p>
    <p><strong>Posted Meeting Minutes:</strong> ${minutesCount ?? 0}</p>
    <p><strong>Total Money in Account:</strong> ${totalAccountMoney.toFixed(2)} (${confirmedCount} member payments confirmed)</p>
  `;
}

// Moderator passcode save
passcodeForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return;

  const updatedCode = newLeaderPasscodeInput.value.trim();
  if (!updatedCode) {
    passcodeStatus.textContent = 'Please enter a leader passcode.';
    return;
  }

  passcodeStatus.textContent = 'Saving leader passcode...';
  const { error } = await supabase
    .from('app_settings')
    .upsert({
      key: 'leader_passcode',
      value: updatedCode,
      updated_by: session.user.id,
      updated_at: new Date().toISOString()
    });

  passcodeStatus.textContent = error
    ? `Error: ${error.message}`
    : 'Leader passcode saved. New leader sign-ups must match this passcode.';
});

// Auth listeners
authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  statusMsg.textContent = 'Signing in...';
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  statusMsg.textContent = error ? error.message : 'Signed in.';
  await refreshUI();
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

  if (LEADER_ROLES.has(role) && !leader_passcode) {
    statusMsg.textContent = 'Please enter the Leader Passcode provided by the Moderator.';
    return;
  }

  const roleLabel = ROLE_LABELS[role] || role;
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

// Announcements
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

announcementsList.addEventListener('click', async (e) => {
  const deleteId = e.target.getAttribute('data-delete-announcement');
  if (!deleteId || !canDeleteItems) return;
  if (!confirm('Delete this announcement?')) return;

  const { error } = await supabase.from('announcements').delete().eq('id', Number(deleteId));
  if (error) {
    alert('Delete error: ' + error.message);
    return;
  }
  await loadAnnouncements();
});

// Organising Secretary: Create Event with Transport Fee
eventForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  osStatus.textContent = 'Creating event...';

  const title = document.getElementById('event-title').value.trim();
  const eventDate = document.getElementById('event-date').value;
  const location = document.getElementById('event-location').value.trim();
  const transportFee = Number(document.getElementById('event-transport-fee').value || 0);
  const transportNotes = document.getElementById('event-transport-notes').value.trim();
  const description = document.getElementById('event-description').value.trim();

  const { error } = await supabase
    .from('events')
    .insert([{
      title,
      event_date: new Date(eventDate).toISOString(),
      location,
      transport_fee: transportFee,
      transport_notes: transportNotes,
      description
    }]);

  if (error) {
    osStatus.textContent = `Error: ${error.message}`;
    return;
  }

  eventForm.reset();
  document.getElementById('event-transport-fee').value = '0';
  osStatus.textContent = 'Event created with transport fee.';
  await refreshUI();
});

// Secretary Sub-Page 1: Post Meeting Minutes
minutesForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return;

  secretaryMinutesStatus.textContent = 'Posting meeting minutes...';
  const title = document.getElementById('minutes-title').value.trim();
  const meetingDate = document.getElementById('minutes-date').value;
  const content = document.getElementById('minutes-content').value.trim();

  const { error } = await supabase
    .from('meeting_minutes')
    .insert([{ title, meeting_date: meetingDate, content, author_id: session.user.id }]);

  if (error) {
    secretaryMinutesStatus.textContent = `Error: ${error.message}`;
    return;
  }

  minutesForm.reset();
  secretaryMinutesStatus.textContent = 'Meeting minutes posted.';
  await loadMinutes();
});

// Secretary Sub-Page 3: Manage Member Records
memberRecordForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!canManageSecretariat) return;
  secretaryMembersStatus.textContent = 'Saving member record...';

  const fullName = document.getElementById('member-reg-name').value.trim();
  const phone = document.getElementById('member-reg-phone').value.trim();
  const memberType = document.getElementById('member-reg-type').value;

  const { error } = await supabase
    .from('profiles')
    .insert([{
      id: crypto.randomUUID(),
      full_name: `${fullName} (${memberType === 'old' ? 'Old Member' : 'New Member'})`,
      phone,
      role: 'member',
      is_active: true
    }]);

  if (error) {
    secretaryMembersStatus.textContent = `Error: ${error.message}`;
    return;
  }

  memberRecordForm.reset();
  secretaryMembersStatus.textContent = 'Member record saved.';
  await loadMemberRecords();
  populateAttendanceControls();
});

memberRecordsList?.addEventListener('click', async (e) => {
  if (!canManageSecretariat) return;
  const toggleId = e.target.getAttribute('data-toggle-active');
  const nextActive = e.target.getAttribute('data-next-active');
  const deleteMemberId = e.target.getAttribute('data-delete-member-record');

  if (toggleId) {
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: nextActive === 'true' })
      .eq('id', toggleId);
    if (error) {
      alert('Status update error: ' + error.message);
      return;
    }
    await loadMemberRecords();
  } else if (deleteMemberId) {
    if (!confirm('Remove this member record?')) return;
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', deleteMemberId);
    if (error) {
      alert('Remove record error: ' + error.message);
      return;
    }
    await loadMemberRecords();
  }
});

// Treasurer: Record & Confirm Member Payments
paymentForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return;

  treasurerStatus.textContent = 'Saving payment record...';
  const memberId = paymentMemberSelect.value;
  const eventIdVal = paymentEventSelect.value;
  const description = document.getElementById('payment-description').value.trim();
  const amountDue = Number(document.getElementById('payment-amount-due').value || 0);
  const amountPaid = Number(document.getElementById('payment-amount-paid').value || 0);
  const paymentStatus = amountPaid >= amountDue && amountDue > 0
    ? 'paid'
    : amountPaid > 0
      ? 'partial'
      : 'unpaid';

  const { error } = await supabase
    .from('account_payments')
    .insert([{
      member_id: memberId,
      event_id: eventIdVal ? Number(eventIdVal) : null,
      description,
      amount_due: amountDue,
      amount_paid: amountPaid,
      payment_status: paymentStatus,
      confirmed_by: paymentStatus === 'paid' ? session.user.id : null,
      confirmed_at: paymentStatus === 'paid' ? new Date().toISOString() : null
    }]);

  if (error) {
    treasurerStatus.textContent = `Error: ${error.message}`;
    return;
  }

  paymentForm.reset();
  treasurerStatus.textContent = 'Account payment entry saved.';
  await loadPayments();
  await loadProjectTransactionsAndPerformance();
});

paymentsList?.addEventListener('click', async (e) => {
  const paymentId = e.target.getAttribute('data-confirm-payment');
  const amountDue = Number(e.target.getAttribute('data-amount-due') || 0);
  if (!paymentId) return;

  const { data: { session } } = await supabase.auth.getSession();
  const { error } = await supabase
    .from('account_payments')
    .update({
      amount_paid: amountDue,
      payment_status: 'paid',
      confirmed_by: session?.user?.id ?? null,
      confirmed_at: new Date().toISOString()
    })
    .eq('id', Number(paymentId));

  if (error) {
    alert('Confirm payment error: ' + error.message);
    return;
  }
  await loadPayments();
  await loadProjectTransactionsAndPerformance();
});

// Events, RSVPs, Transport Fee Updates, RSVP Confirmation & Attendee Publishing
eventsList.addEventListener('click', async (e) => {
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return;

  const rsvpId = e.target.getAttribute('data-rsvp');
  const cancelId = e.target.getAttribute('data-cancel-rsvp');
  const deleteEventId = e.target.getAttribute('data-delete-event');
  const confirmEventId = e.target.getAttribute('data-confirm-rsvp-event');
  const confirmMemberId = e.target.getAttribute('data-confirm-rsvp-member');
  const publishEventId = e.target.getAttribute('data-publish-attendees');
  const editTransportEventId = e.target.getAttribute('data-edit-transport');

  if (rsvpId) {
    const { error } = await supabase
      .from('event_rsvps')
      .insert({ event_id: Number(rsvpId), member_id: userId, status: 'going', rsvp_status: 'pending' });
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
  } else if (confirmEventId && confirmMemberId && canManageSecretariat) {
    const { error } = await supabase
      .from('event_rsvps')
      .update({
        rsvp_status: 'confirmed',
        confirmed_by: userId,
        confirmed_at: new Date().toISOString()
      })
      .eq('event_id', Number(confirmEventId))
      .eq('member_id', confirmMemberId);
    if (error) {
      alert('Confirm RSVP error: ' + error.message);
      return;
    }
    await refreshUI();
  } else if (publishEventId && canManageSecretariat) {
    const evId = Number(publishEventId);
    const { data: confirmedRows } = await supabase
      .from('event_rsvps')
      .select('member_id')
      .eq('event_id', evId)
      .eq('rsvp_status', 'confirmed');

    const memberIds = (confirmedRows || []).map(r => r.member_id);
    let attendeeList = [];
    if (memberIds.length > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name, phone')
        .in('id', memberIds);
      attendeeList = (profs || []).map(p => ({ full_name: p.full_name || 'Member', phone: p.phone || '' }));
    }

    const { error } = await supabase
      .from('events')
      .update({
        attendees_published: true,
        published_attendees: attendeeList
      })
      .eq('id', evId);

    if (error) {
      alert('Publish attendees error: ' + error.message);
      return;
    }
    alert(`Published ${attendeeList.length} confirmed attendee(s) to all members.`);
    await refreshUI();
  } else if (editTransportEventId && ['organising_secretary', 'moderator', 'vice_moderator'].includes(currentRole)) {
    const currentFee = e.target.getAttribute('data-current-fee') || '0';
    const currentNotes = decodeURIComponent(e.target.getAttribute('data-current-notes') || '');
    const newFeeInput = prompt('Enter transport fee (0 for free):', currentFee);
    if (newFeeInput === null) return;
    const newFee = Number(newFeeInput);
    if (Number.isNaN(newFee) || newFee < 0) {
      alert('Please enter a valid non-negative number.');
      return;
    }
    const newNotes = prompt('Enter transport notes / pickup info (optional):', currentNotes);
    if (newNotes === null) return;

    const { error } = await supabase
      .from('events')
      .update({ transport_fee: newFee, transport_notes: newNotes.trim() })
      .eq('id', Number(editTransportEventId));

    if (error) {
      alert('Update transport fee error: ' + error.message);
      return;
    }
    await refreshUI();
  } else if (deleteEventId && canDeleteItems) {
    if (!confirm('Delete this event?')) return;
    const { error } = await supabase.from('events').delete().eq('id', Number(deleteEventId));
    if (error) {
      alert('Delete event error: ' + error.message);
      return;
    }
    await refreshUI();
  }
  if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('Service worker registration failed:', err);
    });
  });
}
});

supabase.auth.onAuthStateChange(() => refreshUI());
refreshUI();