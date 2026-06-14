// TaskMaster Application Logic

// Initial Application State (fallback if localStorage is empty)
const DEFAULT_COLLECTIONS = [
  { id: 'col-personal', name: 'Personal', color: '#316342' },
  { id: 'col-work', name: 'Work', color: '#4e5c53' },
  { id: 'col-fitness', name: 'Fitness', color: '#506356' }
];

const DEFAULT_TASKS = [
  {
    id: 'task-1',
    title: 'Finalize Q3 Marketing Strategy Presentation',
    collectionId: 'col-work',
    dueDate: new Date().toISOString().split('T')[0], // Today
    priority: false,
    completed: false,
    order: 0
  },
  {
    id: 'task-2',
    title: 'Schedule dentist appointment',
    collectionId: 'col-personal',
    dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
    priority: true,
    completed: false,
    order: 1
  },
  {
    id: 'task-3',
    title: 'Morning 5K Run',
    collectionId: 'col-fitness',
    dueDate: '',
    priority: false,
    completed: true,
    order: 2
  }
];

// App state variables
let state = {
  tasks: [],
  collections: [],
  activeFilter: { type: 'all', value: null }, // 'all', 'important', 'collection'
  searchQuery: '',
  theme: 'light',
  taskFormPriority: false
};

// DOM elements cache
const el = {
  html: document.documentElement,
  themeToggle: document.getElementById('theme-toggle'),
  sidebar: document.getElementById('sidebar'),
  mobileMenuToggle: document.getElementById('mobile-menu-toggle'),
  sidebarOverlay: document.getElementById('sidebar-overlay'),
  
  // Navigation filters
  filterAll: document.getElementById('filter-all'),
  filterImportant: document.getElementById('filter-important'),
  collectionsList: document.getElementById('collections-list'),
  allTasksCount: document.getElementById('all-tasks-count'),
  importantTasksCount: document.getElementById('important-tasks-count'),
  
  // Page headers
  currentListTitle: document.getElementById('current-list-title'),
  currentListSubtitle: document.getElementById('current-list-subtitle'),
  clearCompletedBtn: document.getElementById('clear-completed-btn'),
  clearCompletedMain: document.getElementById('clear-completed-main'),
  
  // Quick Actions & Forms
  quickAddBtn: document.getElementById('quick-add-btn'),
  addTaskForm: document.getElementById('add-task-form'),
  taskInput: document.getElementById('task-input'),
  taskCollectionSelect: document.getElementById('task-collection-select'),
  taskDateInput: document.getElementById('task-date-input'),
  taskPriorityToggle: document.getElementById('task-priority-toggle'),
  
  // Search
  searchInput: document.getElementById('search-input'),
  
  // Tasks list
  tasksList: document.getElementById('tasks-list'),
  emptyState: document.getElementById('empty-state'),
  
  // Modals
  collectionModal: document.getElementById('collection-modal'),
  newCollectionBtn: document.getElementById('new-collection-btn'),
  createCollectionForm: document.getElementById('create-collection-form'),
  collectionNameInput: document.getElementById('collection-name'),
  
  editTaskModal: document.getElementById('edit-task-modal'),
  editTaskForm: document.getElementById('edit-task-form'),
  editTaskIdInput: document.getElementById('edit-task-id'),
  editTaskTitleInput: document.getElementById('edit-task-title'),
  editTaskCollectionSelect: document.getElementById('edit-task-collection'),
  editTaskDateInput: document.getElementById('edit-task-date'),
  editTaskPriorityCheck: document.getElementById('edit-task-priority')
};

// --- INITIALIZATION ---
function init() {
  loadState();
  setupEventListeners();
  applyTheme();
  render();
}

// --- STATE MANAGEMENT ---
function loadState() {
  // Load tasks
  const storedTasks = localStorage.getItem('tm_tasks');
  if (storedTasks) {
    state.tasks = JSON.parse(storedTasks);
  } else {
    state.tasks = [...DEFAULT_TASKS];
    saveTasks();
  }

  // Load collections
  const storedCollections = localStorage.getItem('tm_collections');
  if (storedCollections) {
    state.collections = JSON.parse(storedCollections);
  } else {
    state.collections = [...DEFAULT_COLLECTIONS];
    saveCollections();
  }

  // Load theme
  const storedTheme = localStorage.getItem('tm_theme');
  if (storedTheme) {
    state.theme = storedTheme;
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    state.theme = 'dark';
  } else {
    state.theme = 'light';
  }
}

function saveTasks() {
  localStorage.setItem('tm_tasks', JSON.stringify(state.tasks));
}

function saveCollections() {
  localStorage.setItem('tm_collections', JSON.stringify(state.collections));
}

// --- RENDERING PIPELINE ---
function render() {
  renderCollectionFilters();
  renderTaskCollectionSelects();
  renderTasksList();
  updateSidebarCounts();
}

// Render the sidebar collections lists
function renderCollectionFilters() {
  el.collectionsList.innerHTML = '';
  
  state.collections.forEach(col => {
    const isCurrentActive = state.activeFilter.type === 'collection' && state.activeFilter.value === col.id;
    
    // Calculate count of active tasks in this collection
    const count = state.tasks.filter(t => t.collectionId === col.id && !t.completed).length;
    
    const a = document.createElement('a');
    a.href = '#';
    a.className = `nav-item ${isCurrentActive ? 'active' : ''}`;
    a.dataset.id = col.id;
    
    a.innerHTML = `
      <span class="collection-dot" style="background-color: ${col.color || '#316342'}"></span>
      <span class="nav-label">${col.name}</span>
      ${count > 0 ? `<span class="nav-badge">${count}</span>` : ''}
    `;
    
    a.addEventListener('click', (e) => {
      e.preventDefault();
      setActiveFilter('collection', col.id);
      closeMobileMenu();
    });
    
    el.collectionsList.appendChild(a);
  });
}

// Populate the task form dropdown lists
function renderTaskCollectionSelects() {
  const populateSelect = (selectEl) => {
    const currentVal = selectEl.value;
    selectEl.innerHTML = '';
    state.collections.forEach(col => {
      const option = document.createElement('option');
      option.value = col.id;
      option.textContent = col.name;
      selectEl.appendChild(option);
    });
    // Restore value if it still exists
    if (currentVal && state.collections.some(c => c.id === currentVal)) {
      selectEl.value = currentVal;
    }
  };

  populateSelect(el.taskCollectionSelect);
  populateSelect(el.editTaskCollectionSelect);
}

// Render the list of tasks based on filters and search
function renderTasksList() {
  el.tasksList.innerHTML = '';
  
  // 1. Filter tasks
  let filtered = [...state.tasks];
  
  if (state.activeFilter.type === 'important') {
    filtered = filtered.filter(t => t.priority);
  } else if (state.activeFilter.type === 'collection') {
    filtered = filtered.filter(t => t.collectionId === state.activeFilter.value);
  }
  
  if (state.searchQuery.trim() !== '') {
    const q = state.searchQuery.toLowerCase();
    filtered = filtered.filter(t => t.title.toLowerCase().includes(q));
  }
  
  // 2. Sort tasks: Uncompleted first (by drag-and-drop order), Completed last
  filtered.sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    return (a.order || 0) - (b.order || 0);
  });
  
  // 3. Display empty state if needed
  if (filtered.length === 0) {
    el.emptyState.style.display = 'flex';
    el.tasksList.appendChild(el.emptyState);
    return;
  } else {
    el.emptyState.style.display = 'none';
  }
  
  // 4. Render items
  filtered.forEach(task => {
    const col = state.collections.find(c => c.id === task.collectionId) || { name: 'None', color: '#717971' };
    const taskItem = document.createElement('div');
    taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
    taskItem.draggable = !task.completed;
    taskItem.dataset.id = task.id;
    
    // Set left accent bar color dynamically
    taskItem.style.setProperty('--border-left-color', col.color);
    taskItem.style.borderLeft = `4px solid ${col.color}`;
    
    // Format date text
    let dateHtml = '';
    if (task.dueDate) {
      const todayStr = new Date().toISOString().split('T')[0];
      const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      
      let dateLabel = task.dueDate;
      let isUrgent = false;
      
      if (task.dueDate === todayStr) {
        dateLabel = 'Today';
        isUrgent = true;
      } else if (task.dueDate === tomorrowStr) {
        dateLabel = 'Tomorrow';
      } else {
        const parts = task.dueDate.split('-');
        if (parts.length === 3) {
          const dateObj = new Date(parts[0], parts[1]-1, parts[2]);
          dateLabel = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          if (dateObj < new Date() && !task.completed) {
            isUrgent = true;
          }
        }
      }
      
      dateHtml = `
        <span class="date-badge ${isUrgent ? 'urgent' : ''}" title="Due Date">
          <span class="material-symbols-outlined">event</span>
          ${dateLabel}
        </span>
      `;
    }
    
    taskItem.innerHTML = `
      <span class="material-symbols-outlined drag-handle" title="Drag to reorder" style="${task.completed ? 'display:none' : ''}">drag_indicator</span>
      
      <label class="checkbox-container">
        <input type="checkbox" ${task.completed ? 'checked' : ''} data-toggle-id="${task.id}"/>
        <span class="checkmark"></span>
      </label>
      
      <div class="task-content">
        <h3 class="task-title" title="${task.title}">${task.title}</h3>
        <div class="task-meta">
          <span class="tag-badge" style="background-color: ${col.color}15; color: ${col.color};">
            ${col.name}
          </span>
          ${dateHtml}
        </div>
      </div>
      
      <button class="task-star-btn ${task.priority ? 'active' : ''}" data-star-id="${task.id}" aria-label="Important toggle">
        <span class="material-symbols-outlined">grade</span>
      </button>
      
      <div class="task-actions">
        <button class="icon-btn edit-task-btn" data-edit-id="${task.id}" aria-label="Edit task">
          <span class="material-symbols-outlined" style="font-size:18px;">edit</span>
        </button>
        <button class="icon-btn delete-task-btn" data-delete-id="${task.id}" aria-label="Delete task">
          <span class="material-symbols-outlined" style="font-size:18px;">delete</span>
        </button>
      </div>
    `;
    
    if (!task.completed) {
      taskItem.addEventListener('dragstart', handleDragStart);
      taskItem.addEventListener('dragover', handleDragOver);
      taskItem.addEventListener('dragenter', handleDragEnter);
      taskItem.addEventListener('dragleave', handleDragLeave);
      taskItem.addEventListener('drop', handleDrop);
      taskItem.addEventListener('dragend', handleDragEnd);
    }
    
    el.tasksList.appendChild(taskItem);
  });
  
  el.filterAll.classList.toggle('active', state.activeFilter.type === 'all');
  el.filterImportant.classList.toggle('active', state.activeFilter.type === 'important');
}

function updateSidebarCounts() {
  const allCount = state.tasks.filter(t => !t.completed).length;
  el.allTasksCount.textContent = allCount;
  
  const impCount = state.tasks.filter(t => t.priority && !t.completed).length;
  el.importantTasksCount.textContent = impCount;
}

// --- DRAG AND DROP HANDLERS ---
let draggedItemId = null;

function handleDragStart(e) {
  draggedItemId = this.dataset.id;
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', draggedItemId);
}

function handleDragOver(e) {
  e.preventDefault();
  return false;
}

function handleDragEnter(e) {
  if (this.dataset.id !== draggedItemId) {
    this.style.borderTop = '2px solid var(--primary)';
  }
}

function handleDragLeave(e) {
  this.style.borderTop = '';
}

function handleDragEnd() {
  this.classList.remove('dragging');
  document.querySelectorAll('.task-item').forEach(item => {
    item.style.borderTop = '';
  });
}

function handleDrop(e) {
  e.preventDefault();
  this.style.borderTop = '';
  
  const targetId = this.dataset.id;
  if (draggedItemId === targetId) return;
  
  const draggedIndex = state.tasks.findIndex(t => t.id === draggedItemId);
  const targetIndex = state.tasks.findIndex(t => t.id === targetId);
  
  if (draggedIndex > -1 && targetIndex > -1) {
    const [draggedTask] = state.tasks.splice(draggedIndex, 1);
    state.tasks.splice(targetIndex, 0, draggedTask);
    
    state.tasks.forEach((t, index) => {
      t.order = index;
    });
    
    saveTasks();
    renderTasksList();
  }
}

// --- FILTER & NAVIGATION LOGIC ---
function setActiveFilter(type, value = null) {
  state.activeFilter = { type, value };
  
  if (type === 'all') {
    el.currentListTitle.textContent = 'All Tasks';
    el.currentListSubtitle.textContent = "Here's an overview of everything you need to do.";
  } else if (type === 'important') {
    el.currentListTitle.textContent = 'Important';
    el.currentListSubtitle.textContent = 'Priority tasks requiring your attention.';
  } else if (type === 'collection') {
    const col = state.collections.find(c => c.id === value);
    el.currentListTitle.textContent = col ? col.name : 'Collection';
    el.currentListSubtitle.textContent = `Tasks grouped in ${col ? col.name : 'this category'}.`;
  }
  
  render();
}

// --- TASK OPERATIONS ---
function addTask(title, collectionId, dueDate, priority) {
  const maxOrder = state.tasks.reduce((max, t) => t.order > max ? t.order : max, -1);
  
  const newTask = {
    id: 'task-' + Date.now(),
    title: title.trim(),
    collectionId: collectionId,
    dueDate: dueDate || '',
    priority: priority,
    completed: false,
    order: maxOrder + 1
  };
  
  state.tasks.unshift(newTask);
  state.tasks.forEach((t, idx) => {
    t.order = idx;
  });
  
  saveTasks();
  render();
}

// --- COMPLETE & STAR OPERATORS ---
function toggleTaskComplete(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    render();
  }
}

function toggleTaskPriority(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.priority = !task.priority;
    saveTasks();
    render();
  }
}

function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveTasks();
  render();
}

function saveEditTask(id, title, collectionId, dueDate, priority) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.title = title.trim();
    task.collectionId = collectionId;
    task.dueDate = dueDate || '';
    task.priority = priority;
    saveTasks();
    render();
  }
}

function clearCompleted() {
  state.tasks = state.tasks.filter(t => !t.completed);
  saveTasks();
  render();
}

// --- COLLECTION OPERATIONS ---
function createCollection(name, color) {
  const newId = 'col-' + Date.now();
  const newCol = {
    id: newId,
    name: name.trim(),
    color: color
  };
  state.collections.push(newCol);
  saveCollections();
  render();
  setActiveFilter('collection', newId);
}

// --- THEME & STYLING LOGIC ---
function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  localStorage.setItem('tm_theme', state.theme);
  applyTheme();
}

function applyTheme() {
  if (state.theme === 'dark') {
    el.html.classList.add('dark');
    el.html.classList.remove('light');
    el.themeToggle.querySelector('.material-symbols-outlined').textContent = 'light_mode';
  } else {
    el.html.classList.add('light');
    el.html.classList.remove('dark');
    el.themeToggle.querySelector('.material-symbols-outlined').textContent = 'dark_mode';
  }
}

// --- MODAL UTILITIES ---
function openModal(modalEl) {
  modalEl.classList.add('open');
}

function closeModal(modalEl) {
  modalEl.classList.remove('open');
}

// --- MOBILE SIDEBAR HANDLERS ---
function toggleMobileMenu() {
  el.sidebar.classList.toggle('open');
  el.sidebarOverlay.classList.toggle('open');
}

function closeMobileMenu() {
  el.sidebar.classList.remove('open');
  el.sidebarOverlay.classList.remove('open');
}

// --- EVENT LISTENERS REGISTRATION ---
function setupEventListeners() {
  el.themeToggle.addEventListener('click', toggleTheme);
  el.mobileMenuToggle.addEventListener('click', toggleMobileMenu);
  el.sidebarOverlay.addEventListener('click', closeMobileMenu);
  
  el.filterAll.addEventListener('click', (e) => {
    e.preventDefault();
    setActiveFilter('all');
    closeMobileMenu();
  });
  
  el.filterImportant.addEventListener('click', (e) => {
    e.preventDefault();
    setActiveFilter('important');
    closeMobileMenu();
  });
  
  el.taskPriorityToggle.addEventListener('click', function() {
    state.taskFormPriority = !state.taskFormPriority;
    this.classList.toggle('active', state.taskFormPriority);
  });
  
  el.addTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = el.taskInput.value;
    const colId = el.taskCollectionSelect.value;
    const date = el.taskDateInput.value;
    const prio = state.taskFormPriority;
    
    if (title.trim() === '') return;
    
    addTask(title, colId, date, prio);
    
    el.taskInput.value = '';
    el.taskDateInput.value = '';
    state.taskFormPriority = false;
    el.taskPriorityToggle.classList.remove('active');
  });
  
  el.quickAddBtn.addEventListener('click', () => {
    el.taskInput.focus();
    el.addTaskForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  el.clearCompletedBtn.addEventListener('click', clearCompleted);
  el.clearCompletedMain.addEventListener('click', clearCompleted);
  
  el.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderTasksList();
  });
  
  el.tasksList.addEventListener('click', (e) => {
    const chk = e.target.closest('input[type="checkbox"]');
    if (chk && chk.dataset.toggleId) {
      toggleTaskComplete(chk.dataset.toggleId);
      return;
    }
    
    const starBtn = e.target.closest('.task-star-btn');
    if (starBtn && starBtn.dataset.starId) {
      toggleTaskPriority(starBtn.dataset.starId);
      return;
    }
    
    const deleteBtn = e.target.closest('.delete-task-btn');
    if (deleteBtn && deleteBtn.dataset.deleteId) {
      deleteTask(deleteBtn.dataset.deleteId);
      return;
    }
    
    const editBtn = e.target.closest('.edit-task-btn');
    if (editBtn && editBtn.dataset.editId) {
      const task = state.tasks.find(t => t.id === editBtn.dataset.editId);
      if (task) {
        el.editTaskIdInput.value = task.id;
        el.editTaskTitleInput.value = task.title;
        el.editTaskCollectionSelect.value = task.collectionId;
        el.editTaskDateInput.value = task.dueDate;
        el.editTaskPriorityCheck.checked = task.priority;
        openModal(el.editTaskModal);
      }
      return;
    }
  });
  
  el.newCollectionBtn.addEventListener('click', () => {
    el.collectionNameInput.value = '';
    const swatches = el.createCollectionForm.querySelectorAll('input[name="collection-color"]');
    if (swatches.length > 0) swatches[0].checked = true;
    openModal(el.collectionModal);
  });
  
  el.createCollectionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = el.collectionNameInput.value;
    const colorEl = el.createCollectionForm.querySelector('input[name="collection-color"]:checked');
    const color = colorEl ? colorEl.value : '#316342';
    
    if (name.trim() === '') return;
    
    createCollection(name, color);
    closeModal(el.collectionModal);
  });
  
  document.querySelectorAll('.modal-cancel-btn, .modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal(el.collectionModal);
      closeModal(el.editTaskModal);
    });
  });
  
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        closeModal(backdrop);
      }
    });
  });
  
  el.editTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = el.editTaskIdInput.value;
    const title = el.editTaskTitleInput.value;
    const colId = el.editTaskCollectionSelect.value;
    const date = el.editTaskDateInput.value;
    const prio = el.editTaskPriorityCheck.checked;
    
    if (title.trim() === '') return;
    
    saveEditTask(id, title, colId, date, prio);
    closeModal(el.editTaskModal);
  });
}

// Run application on load
window.addEventListener('DOMContentLoaded', init);
