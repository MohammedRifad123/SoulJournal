// --- Theme Initialization (Run immediately to prevent FOUC) ---
function initTheme() {
  const savedTheme = localStorage.getItem('souljournal_theme');
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
}
initTheme();

// --- State Management ---
const STORAGE_KEY = 'souljournal_entries';
const TRASH_KEY = 'souljournal_trash_entries';
let entries = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let trashEntries = JSON.parse(localStorage.getItem(TRASH_KEY)) || [];
let editingId = null;
let searchTerm = '';
let activeMoodFilter = 'all';

// Elegant, muted organic palettes for the cards
const organicPalettes = [
  { bg: 'rgba(235, 230, 222, 0.85)', darkBg: 'rgba(38, 41, 38, 0.8)', border: 'rgba(0,0,0,0.05)', darkBorder: 'rgba(255,255,255,0.05)' }, // Sage
  { bg: 'rgba(240, 230, 219, 0.85)', darkBg: 'rgba(46, 38, 35, 0.8)', border: 'rgba(0,0,0,0.05)', darkBorder: 'rgba(255,255,255,0.05)' }, // Sepia/Dusty Rose
  { bg: 'rgba(227, 231, 233, 0.85)', darkBg: 'rgba(35, 39, 44, 0.8)', border: 'rgba(0,0,0,0.05)', darkBorder: 'rgba(255,255,255,0.05)' }, // Slate
  { bg: 'rgba(245, 239, 230, 0.85)', darkBg: 'rgba(40, 40, 35, 0.8)', border: 'rgba(0,0,0,0.05)', darkBorder: 'rgba(255,255,255,0.05)' }, // Ochre
  { bg: 'rgba(242, 232, 235, 0.85)', darkBg: 'rgba(45, 35, 40, 0.8)', border: 'rgba(0,0,0,0.05)', darkBorder: 'rgba(255,255,255,0.05)' }, // Pale Mauve
];

// --- DOM Elements ---
const journalGrid = document.getElementById('journalGrid');
const emptyState = document.getElementById('emptyState');

// Search & Filter
const searchInput = document.getElementById('searchInput');
const moodFilter = document.getElementById('moodFilter');

// Modals & Extras
const addEditModal = document.getElementById('addEditModal');
const viewModal = document.getElementById('viewModal');
const trashModal = document.getElementById('trashModal');
const analyticsModal = document.getElementById('analyticsModal');
const trashGrid = document.getElementById('trashGrid');
const trashEmptyState = document.getElementById('trashEmptyState');

const undoToast = document.getElementById('undoToast');
const undoBtn = document.getElementById('undoBtn');
let undoTimeout = null;
let lastDeletedEntry = null;

// Theme & Sync
const themeToggle = document.getElementById('themeToggle');
const moonIcon = document.getElementById('moonIcon');
const sunIcon = document.getElementById('sunIcon');
const importBtn = document.getElementById('importBtn');
const exportBtn = document.getElementById('exportBtn');
const importFile = document.getElementById('importFile');
const trashBtn = document.getElementById('trashBtn');
const analyticsBtn = document.getElementById('analyticsBtn');

// Buttons
const addFab = document.getElementById('addFab');
const closeAddEdit = document.getElementById('closeAddEdit');
const saveBtn = document.getElementById('saveBtn');
const closeView = document.getElementById('closeView');
const viewEditBtn = document.getElementById('viewEditBtn');
const viewDeleteBtn = document.getElementById('viewDeleteBtn');
const closeTrashBtn = document.getElementById('closeTrash');
const closeAnalyticsBtn = document.getElementById('closeAnalytics');
const timeFilterBtns = document.querySelectorAll('.time-filter-btn');
let currentAnalyticsRange = 'all';

// Form Inputs
const entryTitle = document.getElementById('entryTitle');
const entryDesc = document.getElementById('entryDesc');
const moodSelector = document.getElementById('moodSelector');
let selectedMood = '✨';

// View Elements
const viewTitle = document.getElementById('viewTitle');
const viewDate = document.getElementById('viewDate');
const viewMood = document.getElementById('viewMood');
const viewDesc = document.getElementById('viewDesc');
const viewCardStyles = document.getElementById('viewCardStyles');

// --- Initialization ---
function init() {
  setupEventListeners();
  renderGrid();
}

// --- Logic functions ---
function updateThemeIcons() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  if (isDark) {
    moonIcon.classList.add('hidden');
    sunIcon.classList.remove('hidden');
  } else {
    moonIcon.classList.remove('hidden');
    sunIcon.classList.add('hidden');
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}
function saveTrash() {
  localStorage.setItem(TRASH_KEY, JSON.stringify(trashEntries));
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
}

function getCardStyle(index) {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const palette = organicPalettes[index % organicPalettes.length];
  return {
    backgroundColor: isDark ? palette.darkBg : palette.bg,
    borderColor: isDark ? palette.darkBorder : palette.border
  };
}

function renderGrid() {
  journalGrid.innerHTML = '';
  
  if (entries.length === 0) {
    emptyState.querySelector('h2').textContent = 'The canvas remains blank.';
    emptyState.querySelector('p').innerHTML = 'Every masterpiece begins with a single, authentic thought.<br>Document your mind.';
    emptyState.classList.remove('hidden');
    return;
  }
  
  const filtered = entries.filter(entry => {
    const matchesSearch = entry.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          entry.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMood = activeMoodFilter === 'all' || entry.mood === activeMoodFilter;
    return matchesSearch && matchesMood;
  });

  if (filtered.length === 0) {
    emptyState.querySelector('h2').textContent = 'No archives found.';
    emptyState.querySelector('p').innerHTML = 'Adjust your search parameters to reveal hidden memories.';
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  // Sort entries newest first
  const sorted = [...filtered].sort((a, b) => b.timestamp - a.timestamp);
  
  sorted.forEach((entry, index) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.style.animationDelay = `${index * 0.08}s`;
    
    // Apply aesthetics based on index
    const styleData = getCardStyle(index);
    card.style.backgroundColor = styleData.backgroundColor;
    card.style.borderColor = styleData.borderColor;
    
    card.innerHTML = `
      <div class="tape-strip"></div>
      <div class="card-header">
        <h3 class="card-title">${entry.title || 'Untitled'}</h3>
        <span class="card-mood">${entry.mood}</span>
      </div>
      <p class="card-desc">${entry.description}</p>
      <span class="card-date">${formatDate(entry.timestamp)}</span>
    `;
    
    card.addEventListener('click', () => openViewModal(entry, index));
    journalGrid.appendChild(card);
  });
}

// --- Data Sync ---
function exportEntries() {
  if (entries.length === 0) {
    alert('The archives are empty. There is nothing to export.');
    return;
  }
  const dataStr = JSON.stringify(entries, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SoulJournal_Archives_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// --- Analytics Logic ---
function renderAnalytics() {
  const now = Date.now();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const monthMs = 30 * 24 * 60 * 60 * 1000;
  
  // 1. Filter by time
  const filteredEntries = entries.filter(e => {
    if (currentAnalyticsRange === 'week') return (now - e.timestamp) <= weekMs;
    if (currentAnalyticsRange === 'month') return (now - e.timestamp) <= monthMs;
    return true;
  });
  
  const totalCount = filteredEntries.length;
  const moodCounts = {};
  
  filteredEntries.forEach(e => {
    moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1;
  });
  
  const sortedMoods = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);
  
  const insightMoodVal = document.getElementById('insightMood');
  const insightMoodText = document.getElementById('insightMoodText');
  const insightCountVal = document.getElementById('insightCount');
  const insightCountText = document.getElementById('insightCountText');
  const chartContainer = document.getElementById('moodChartContainer');
  
  // Update Counts
  insightCountVal.textContent = totalCount;
  let timeStr = 'penned overall';
  if (currentAnalyticsRange === 'week') timeStr = 'entries this week';
  if (currentAnalyticsRange === 'month') timeStr = 'entries this month';
  insightCountText.textContent = `${totalCount} ${timeStr}.`;
  
  if (totalCount === 0) {
    insightMoodVal.textContent = '—';
    insightMoodText.textContent = 'No archives found to measure.';
    chartContainer.innerHTML = '<p style="color:var(--text-light); margin:auto auto 40px;">No emotional data available for this timeframe.</p>';
    return;
  }
  
  const dominantMood = sortedMoods[0][0];
  insightMoodVal.textContent = dominantMood;
  insightMoodText.textContent = `You resonated most with ${dominantMood}.`;
  
  // Bar Chart Plotting
  chartContainer.innerHTML = '';
  const maxCount = sortedMoods[0][1];
  
  sortedMoods.forEach(([mood, count], index) => {
    const group = document.createElement('div');
    group.className = 'chart-bar-group';
    
    // Scale percentages safely visually capping height at roughly 100% bounds
    const heightPct = Math.max((count / maxCount) * 100, 4);
    
    const isTop = (count === maxCount);
    const barColor = isTop ? 'var(--text-accent)' : 'var(--text-dark)';

    group.innerHTML = `
      <div class="chart-bar" style="height: 0%; background: ${barColor}">
        <span class="chart-bar-value">${count}</span>
      </div>
      <span class="chart-label">${mood}</span>
    `;
    chartContainer.appendChild(group);
    
    // Fire transitions organically
    setTimeout(() => {
      const bar = group.querySelector('.chart-bar');
      bar.style.height = `${heightPct}%`;
      bar.classList.add('loaded');
    }, 50 + (index * 80));
  });
}

// --- Trash & Undo System ---
function triggerUndoToast() {
  undoToast.classList.add('show');
  clearTimeout(undoTimeout);
  undoTimeout = setTimeout(() => {
    undoToast.classList.remove('show');
    lastDeletedEntry = null;
  }, 6000);
}

function processUndo() {
  if (lastDeletedEntry) {
    trashEntries = trashEntries.filter(e => e.id !== lastDeletedEntry.id);
    entries.push(lastDeletedEntry);
    saveEntries();
    saveTrash();
    renderGrid();
    
    if(trashModal.classList.contains('active')) renderTrashGrid();
    
    undoToast.classList.remove('show');
    lastDeletedEntry = null;
  }
}

function renderTrashGrid() {
  trashGrid.innerHTML = '';
  if (trashEntries.length === 0) {
    trashEmptyState.classList.remove('hidden');
    return;
  }
  trashEmptyState.classList.add('hidden');

  const sorted = [...trashEntries].sort((a, b) => b.timestamp - a.timestamp);
  
  sorted.forEach((entry, index) => {
    const card = document.createElement('div');
    card.className = 'card trashed';
    
    const styleData = getCardStyle(index);
    card.style.backgroundColor = styleData.backgroundColor;
    card.style.borderColor = styleData.borderColor;
    
    card.innerHTML = `
      <div class="tape-strip"></div>
      <div class="card-header">
        <h3 class="card-title">${entry.title || 'Untitled'}</h3>
        <span class="card-mood">${entry.mood}</span>
      </div>
      <p class="card-desc">${entry.description}</p>
      <div style="margin-top:auto">
        <span class="card-date">${formatDate(entry.timestamp)}</span>
        <div class="trash-actions">
          <button class="text-btn restore-btn" data-id="${entry.id}">Restore</button>
          <button class="icon-btn action-delete perm-delete-btn" data-id="${entry.id}" title="Permanently Delete">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </div>
      </div>
    `;
    trashGrid.appendChild(card);
  });

  trashGrid.querySelectorAll('.restore-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = e.target.dataset.id;
      const idx = trashEntries.findIndex(en => en.id === id);
      if (idx > -1) {
        entries.push(trashEntries.splice(idx, 1)[0]);
        saveEntries(); saveTrash();
        renderGrid(); renderTrashGrid();
      }
    });
  });
  
  trashGrid.querySelectorAll('.perm-delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm("Permanently erase this memory? This cannot be undone.")) {
        trashEntries = trashEntries.filter(en => en.id !== e.currentTarget.dataset.id);
        saveTrash();
        renderTrashGrid();
      }
    });
  });
}

function openTrashModal() {
  renderTrashGrid();
  trashModal.classList.add('active');
}

function importEntries(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const importedData = JSON.parse(e.target.result);
      if (Array.isArray(importedData)) {
        const currentIds = new Set(entries.map(en => en.id));
        let addedCount = 0;
        importedData.forEach(entry => {
          if (!currentIds.has(entry.id)) {
            entries.push(entry);
            addedCount++;
          }
        });
        saveEntries();
        renderGrid();
        setTimeout(() => alert(`Restored ${addedCount} memories to the archive.`), 100);
      } else {
        alert('Invalid archive format.');
      }
    } catch (err) {
      alert('Failed to read the archive file.');
    }
    importFile.value = '';
  };
  reader.readAsText(file);
}

// --- Modals Logic ---
function openAddEditModal(entry = null) {
  if (entry) {
    editingId = entry.id;
    document.getElementById('modalTitle').textContent = 'Revise';
    entryTitle.value = entry.title;
    entryDesc.value = entry.description;
    setMood(entry.mood);
  } else {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Chronicle';
    entryTitle.value = '';
    entryDesc.value = '';
    setMood('✨');
  }
  addEditModal.classList.add('active');
}

function openViewModal(entry, index) {
  editingId = entry.id;
  viewTitle.textContent = entry.title || 'Untitled';
  viewDate.textContent = formatDate(entry.timestamp);
  viewMood.textContent = entry.mood;
  viewDesc.textContent = entry.description;
  
  const styleData = getCardStyle(index);
  viewCardStyles.style.backgroundColor = styleData.backgroundColor;
  viewCardStyles.style.borderColor = styleData.borderColor;
  
  viewModal.classList.add('active');
}

function closeModals() {
  addEditModal.classList.remove('active');
  viewModal.classList.remove('active');
  analyticsModal.classList.remove('active');
  editingId = null;
}

function setMood(moodChar) {
  selectedMood = moodChar;
  document.querySelectorAll('.mood-option').forEach(btn => {
    if (btn.dataset.mood === moodChar) {
      btn.classList.add('selected');
    } else {
      btn.classList.remove('selected');
    }
  });
}

function saveEntryData() {
  const titleVal = entryTitle.value.trim();
  const descVal = entryDesc.value.trim();
  
  if (!descVal) {
    alert("Please pen your thoughts before publishing.");
    return;
  }
  
  if (editingId) {
    const index = entries.findIndex(e => e.id === editingId);
    if (index > -1) {
      entries[index].title = titleVal;
      entries[index].description = descVal;
      entries[index].mood = selectedMood;
      // Do not update timestamp on edit to preserve original date
    }
  } else {
    const newEntry = {
      id: Date.now().toString(),
      title: titleVal,
      description: descVal,
      mood: selectedMood,
      timestamp: Date.now()
    };
    entries.push(newEntry);
  }
  
  saveEntries();
  renderGrid();
  closeModals();
}

function deleteCurrentEntry() {
  const index = entries.findIndex(e => e.id === editingId);
  if (index > -1) {
    lastDeletedEntry = entries.splice(index, 1)[0];
    trashEntries.push(lastDeletedEntry);
    saveEntries();
    saveTrash();
    renderGrid();
    closeModals();
    triggerUndoToast();
  }
}

// --- Event Listeners ---
function setupEventListeners() {
  updateThemeIcons();
  
  themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('souljournal_theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('souljournal_theme', 'dark');
    }
    updateThemeIcons();
    renderGrid(); // Refresh card colors
  });

  // Export/Import/Trash & Analytics
  exportBtn.addEventListener('click', exportEntries);
  importBtn.addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', importEntries);
  trashBtn.addEventListener('click', openTrashModal);
  closeTrashBtn.addEventListener('click', () => trashModal.classList.remove('active'));
  undoBtn.addEventListener('click', processUndo);

  analyticsBtn.addEventListener('click', () => {
    analyticsModal.classList.add('active');
    renderAnalytics();
  });
  closeAnalyticsBtn.addEventListener('click', () => {
    analyticsModal.classList.remove('active');
  });

  timeFilterBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      timeFilterBtns.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      currentAnalyticsRange = e.target.dataset.range;
      renderAnalytics();
    });
  });

  // Search/Filter
  searchInput.addEventListener('input', (e) => {
    searchTerm = e.target.value;
    renderGrid();
  });
  
  moodFilter.addEventListener('change', (e) => {
    activeMoodFilter = e.target.value;
    renderGrid();
  });

  // FAB & Modal triggers
  addFab.addEventListener('click', () => openAddEditModal());
  closeAddEdit.addEventListener('click', closeModals);
  saveBtn.addEventListener('click', saveEntryData);
  
  closeView.addEventListener('click', closeModals);
  viewEditBtn.addEventListener('click', () => {
    const entry = entries.find(e => e.id === editingId);
    if (entry) {
        viewModal.classList.remove('active');
        // Small delay to allow transition before opening the other modal
        setTimeout(() => openAddEditModal(entry), 300);
    }
  });
  viewDeleteBtn.addEventListener('click', deleteCurrentEntry);
  
  // Mood Selection
  moodSelector.addEventListener('click', (e) => {
    const obj = e.target.closest('.mood-option');
    if (obj) setMood(obj.dataset.mood);
  });
  
  // Close modal on click outside
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeModals();
      }
    });
  });
}

// Start
init();
