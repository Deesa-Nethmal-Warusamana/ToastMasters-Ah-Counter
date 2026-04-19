const sessionNameInput = document.getElementById('session-name');
const participantInput = document.getElementById('participant-input');
const addParticipantBtn = document.getElementById('add-participant-btn');
const participantList = document.getElementById('participant-list');
const createSessionBtn = document.getElementById('create-session-btn');
const sessionList = document.getElementById('session-list');
const participantArea = document.getElementById('participant-area');
const activeSessionName = document.getElementById('active-session-name');
const exportReportBtn = document.getElementById('export-report-btn');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const participantTemplate = document.getElementById('participant-template');
const speakerSelect = document.getElementById('speaker-select');
const speechText = document.getElementById('speech-text');
const analyzeBtn = document.getElementById('analyze-btn');

const STORAGE_KEY = 'toastmastersAhCounterSessions';
let sessions = [];
let activeSessionId = null;
let pendingParticipants = [];

function loadSessions() {
  const stored = localStorage.getItem(STORAGE_KEY);
  sessions = stored ? JSON.parse(stored) : [];
  // Migrate old format to new format
  sessions.forEach(session => {
    session.participants.forEach(participant => {
      if (participant.count !== undefined) {
        participant.counts = FILLER_WORDS.reduce((acc, word) => ({ ...acc, [word]: 0 }), {});
        participant.counts.manual = participant.count;
        participant.total = participant.count;
        delete participant.count;
      }
      if (participant.expanded === undefined) {
        participant.expanded = false;
      }
    });
  });
  saveSessions(); // Save migrated data
}

function saveSessions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function setActiveSession(sessionId) {
  activeSessionId = sessionId;
  renderActiveSession();
}

function createSession(name) {
  if (!name.trim() || pendingParticipants.length === 0) return;
  const newSession = {
    id: Date.now().toString(),
    name: name.trim(),
    createdAt: new Date().toISOString(),
    participants: pendingParticipants.map(person => ({
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2),
      name: person.trim(),
      counts: FILLER_WORDS.reduce((acc, word) => ({ ...acc, [word]: 0 }), {}),
      total: 0,
      expanded: false,
    })),
  };
  sessions.unshift(newSession);
  saveSessions();
  renderSessionList();
  setActiveSession(newSession.id);
  pendingParticipants = [];
  renderPendingParticipants();
}

function updateParticipantCount(sessionId, participantId, delta, word) {
  const session = sessions.find(s => s.id === sessionId);
  if (!session || !word) return;
  const participant = session.participants.find(p => p.id === participantId);
  if (!participant) return;
  participant.counts[word] = Math.max(0, (participant.counts[word] || 0) + delta);
  participant.total = Object.values(participant.counts).reduce((sum, count) => sum + count, 0);
  saveSessions();
  renderActiveSession();
}

function renderSessionList() {
  sessionList.innerHTML = '';
  if (sessions.length === 0) {
    const emptyMessage = document.createElement('li');
    emptyMessage.textContent = 'No saved sessions yet. Create one to start tracking.';
    emptyMessage.className = 'session-item';
    sessionList.appendChild(emptyMessage);
    return;
  }

  sessions.forEach(session => {
    const li = document.createElement('li');
    li.className = 'session-item';

    const label = document.createElement('div');
    label.innerHTML = `<strong>${session.name}</strong><br><span>${session.participants.length} participant${session.participants.length === 1 ? '' : 's'} • Total fillers: ${session.participants.reduce((sum, p) => sum + (p.total || 0), 0)}</span>`;

    const controls = document.createElement('div');
    controls.style.display = 'flex';
    controls.style.gap = '8px';

    const selectBtn = document.createElement('button');
    selectBtn.textContent = 'Open';
    selectBtn.addEventListener('click', () => setActiveSession(session.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => {
      sessions = sessions.filter(item => item.id !== session.id);
      if (activeSessionId === session.id) activeSessionId = sessions.length ? sessions[0].id : null;
      saveSessions();
      renderSessionList();
      renderActiveSession();
    });

    controls.append(selectBtn, deleteBtn);
    li.append(label, controls);
    sessionList.appendChild(li);
  });
}

function renderActiveSession() {
  const session = sessions.find(s => s.id === activeSessionId);
  if (!session) {
    activeSessionName.textContent = 'No session selected';
    participantArea.innerHTML = '<div style="color: var(--muted);">Create or open a saved session to start tracking.</div>';
    speakerSelect.innerHTML = '<option value="">No session selected</option>';
    return;
  }

  activeSessionName.textContent = session.name;
  participantArea.innerHTML = '';

  session.participants.forEach(participant => {
    const card = participantTemplate.content.cloneNode(true);
    card.querySelector('.participant-name').textContent = participant.name;

    const toggleBtn = card.querySelector('.toggle-btn');
    const deleteBtn = card.querySelector('.delete-participant-btn');
    const content = card.querySelector('.participant-content');
    const expanded = participant.expanded === true;
    toggleBtn.textContent = expanded ? 'Hide' : 'Show';
    toggleBtn.setAttribute('aria-expanded', expanded);
    if (!expanded) {
      card.querySelector('.participant-card').classList.add('collapsed');
    }

    toggleBtn.dataset.participant = participant.id;
    deleteBtn.dataset.participant = participant.id;

    const countersDiv = card.querySelector('.filler-counters');
    FILLER_WORDS.forEach(word => {
      const counterDiv = document.createElement('div');
      counterDiv.className = 'filler-counter';
      counterDiv.innerHTML = `
        <span class="filler-label">${word}:</span>
        <div class="counter-controls">
          <button class="decrement-btn" data-word="${word}" data-participant="${participant.id}" aria-label="Remove one ${word}">-</button>
          <span class="counter-value">${participant.counts[word] || 0}</span>
          <button class="increment-btn" data-word="${word}" data-participant="${participant.id}" aria-label="Add one ${word}">+</button>
        </div>
      `;
      countersDiv.appendChild(counterDiv);
    });

    const totalCount = card.querySelector('.total-count');
    totalCount.textContent = participant.total || 0;

    participantArea.appendChild(card);
  });

  // Populate speaker select
  speakerSelect.innerHTML = '<option value="">Select a speaker</option>';
  session.participants.forEach(participant => {
    const option = document.createElement('option');
    option.value = participant.id;
    option.textContent = participant.name;
    speakerSelect.appendChild(option);
  });
}

participantArea.addEventListener('click', (e) => {
  if (e.target.classList.contains('toggle-btn')) {
    const participantId = e.target.dataset.participant;
    const session = sessions.find(s => s.id === activeSessionId);
    if (!session) return;
    session.participants.forEach(participant => {
      participant.expanded = participant.id === participantId ? !participant.expanded : false;
    });
    saveSessions();
    renderActiveSession();
    return;
  }

  if (e.target.classList.contains('delete-participant-btn')) {
    const participantId = e.target.dataset.participant;
    const session = sessions.find(s => s.id === activeSessionId);
    if (!session) return;
    session.participants = session.participants.filter(p => p.id !== participantId);
    if (!session.participants.some(p => p.expanded)) {
      session.participants.forEach(p => p.expanded = false);
    }
    saveSessions();
    renderActiveSession();
    return;
  }

  if (e.target.classList.contains('increment-btn') || e.target.classList.contains('decrement-btn')) {
    const word = e.target.dataset.word;
    const participantId = e.target.dataset.participant;
    const delta = e.target.classList.contains('increment-btn') ? 1 : -1;
    updateParticipantCount(activeSessionId, participantId, delta, word);
  }
});

function renderPendingParticipants() {
  participantList.innerHTML = '';
  pendingParticipants.forEach((name, index) => {
    const div = document.createElement('div');
    div.className = 'pending-participant';
    div.innerHTML = `
      <span>${name}</span>
      <button class="remove-btn" data-index="${index}">Remove</button>
    `;
    participantList.appendChild(div);
  });
}

function addParticipant(name) {
  if (!name.trim()) return;
  pendingParticipants.push(name.trim());
  renderPendingParticipants();
  participantInput.value = '';
}

function removeParticipant(index) {
  pendingParticipants.splice(index, 1);
  renderPendingParticipants();
}

const FILLER_WORDS = ['ah', 'um', 'er', 'well', 'so', 'like', 'but', 'repeats', 'other'];

function analyzeText(text, participantId) {
  const session = sessions.find(s => s.id === activeSessionId);
  if (!session || !participantId) return;
  const participant = session.participants.find(p => p.id === participantId);
  if (!participant) return;

  const lowerText = text.toLowerCase();
  FILLER_WORDS.forEach(word => {
    if (word === 'repeats' || word === 'other') return;
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = lowerText.match(regex);
    if (matches) {
      participant.counts[word] = (participant.counts[word] || 0) + matches.length;
    }
  });

  participant.total = Object.values(participant.counts).reduce((sum, count) => sum + count, 0);
  saveSessions();
  renderActiveSession();
}

function formatReportValue(value) {
  if (typeof value !== 'number') return '0';
  return value > 10 ? '>10' : String(value);
}

function generateReportCsv(session) {
  const headers = ['Name', ...FILLER_WORDS.map(word => word.charAt(0).toUpperCase() + word.slice(1))];
  const rows = [headers.join(',')];

  session.participants.forEach(participant => {
    const values = [participant.name, ...FILLER_WORDS.map(word => formatReportValue(participant.counts[word] || 0))];
    rows.push(values.join(','));
  });

  return rows.join('\n');
}

function downloadReport(session) {
  const csv = generateReportCsv(session);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${session.name.replace(/[^a-z0-9_-]/gi, '_')}_report.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

exportReportBtn.addEventListener('click', () => {
  const session = sessions.find(s => s.id === activeSessionId);
  if (!session) {
    alert('Please open a session before exporting a report.');
    return;
  }
  downloadReport(session);
});

createSessionBtn.addEventListener('click', () => {
  const name = sessionNameInput.value;
  if (!name.trim()) {
    alert('Please enter a session name.');
    return;
  }
  if (pendingParticipants.length === 0) {
    alert('Please add at least one participant.');
    return;
  }
  createSession(name);
  sessionNameInput.value = '';
  participantInput.value = '';
});

addParticipantBtn.addEventListener('click', () => {
  const name = participantInput.value;
  addParticipant(name);
});

participantInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const name = participantInput.value;
    addParticipant(name);
  }
});

participantList.addEventListener('click', (e) => {
  if (e.target.classList.contains('remove-btn')) {
    const index = parseInt(e.target.dataset.index);
    removeParticipant(index);
  }
});

analyzeBtn.addEventListener('click', () => {
  const text = speechText.value;
  const participantId = speakerSelect.value;
  if (!text.trim()) {
    alert('Please paste some speech text.');
    return;
  }
  if (!participantId) {
    alert('Please select a speaker.');
    return;
  }
  analyzeText(text, participantId);
  speechText.value = '';
});

clearHistoryBtn.addEventListener('click', () => {
  if (!confirm('Delete all saved sessions? This cannot be undone.')) return;
  sessions = [];
  activeSessionId = null;
  saveSessions();
  renderSessionList();
  renderActiveSession();
});

function init() {
  loadSessions();
  if (sessions.length) {
    activeSessionId = sessions[0].id;
  }
  renderSessionList();
  renderActiveSession();
  renderPendingParticipants();
}

init();
