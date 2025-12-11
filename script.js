// ===== DOM ELEMENTS =====
const todoForm = document.getElementById('todoForm');
const taskInput = document.getElementById('taskInput');
const dateInput = document.getElementById('dateInput');
const taskError = document.getElementById('taskError');
const dateError = document.getElementById('dateError');
const taskTableBody = document.getElementById('taskTableBody');
const filterButtons = document.querySelectorAll('.filter-btn');
const deleteAllBtn = document.getElementById('deleteAllBtn');
const totalTasksEl = document.getElementById('totalTasks');
const pendingTasksEl = document.getElementById('pendingTasks');
const completedTasksEl = document.getElementById('completedTasks');
const currentYearEl = document.getElementById('currentYear');

// ===== APP STATE =====
let tasks = JSON.parse(localStorage.getItem('todoTasks')) || [];
let currentFilter = 'all';

// ===== INITIALIZE APP =====
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    // Set current year
    currentYearEl.textContent = new Date().getFullYear();
    
    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    
    // Load tasks from localStorage
    loadTasks();
    
    // Setup event listeners
    setupEventListeners();
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    // Form submission
    todoForm.addEventListener('submit', handleAddTask);
    
    // Filter buttons
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Update active button
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // Update filter
            currentFilter = button.dataset.filter;
            renderTasks();
        });
    });
    
    // Delete All button
    deleteAllBtn.addEventListener('click', handleDeleteAll);
}

// ===== TASK MANAGEMENT =====
function handleAddTask(e) {
    e.preventDefault();
    
    // Validate form
    if (!validateForm()) {
        return;
    }
    
    // Create new task
    const newTask = {
        id: Date.now(), // Unique ID
        title: taskInput.value.trim(),
        date: dateInput.value,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    // Add to tasks array
    tasks.push(newTask);
    
    // Save to localStorage
    saveTasks();
    
    // Update UI
    renderTasks();
    updateStats();
    
    // Reset form
    todoForm.reset();
    clearErrors();
    
    // Show success message
    showMessage('Task added successfully!', 'success');
}

function validateForm() {
    let isValid = true;
    clearErrors();
    
    // Validate task title
    if (!taskInput.value.trim()) {
        taskError.textContent = 'Task description is required';
        taskInput.style.borderColor = '#f72585';
        isValid = false;
    } else if (taskInput.value.trim().length < 3) {
        taskError.textContent = 'Task must be at least 3 characters';
        taskInput.style.borderColor = '#f72585';
        isValid = false;
    }
    
    // Validate date
    if (!dateInput.value) {
        dateError.textContent = 'Due date is required';
        dateInput.style.borderColor = '#f72585';
        isValid = false;
    }
    
    return isValid;
}

function clearErrors() {
    taskError.textContent = '';
    dateError.textContent = '';
    taskInput.style.borderColor = '#dee2e6';
    dateInput.style.borderColor = '#dee2e6';
}

// ===== RENDER TASKS =====
function renderTasks() {
    const filteredTasks = getFilteredTasks();
    
    // Clear table body
    taskTableBody.innerHTML = '';
    
    // If no tasks, show empty state
    if (filteredTasks.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.innerHTML = `
            <div class="empty-icon">
                <i class="fas fa-clipboard-list"></i>
            </div>
            <h3>No task found</h3>
            <p>${getEmptyStateMessage()}</p>
        `;
        taskTableBody.appendChild(emptyState);
        return;
    }
    
    // Render each task
    filteredTasks.forEach(task => {
        const taskRow = createTaskRow(task);
        taskTableBody.appendChild(taskRow);
    });
}

function getFilteredTasks() {
    const today = new Date().toISOString().split('T')[0];
    
    switch(currentFilter) {
        case 'pending':
            return tasks.filter(task => !task.completed);
        case 'completed':
            return tasks.filter(task => task.completed);
        case 'today':
            return tasks.filter(task => task.date === today);
        default:
            return tasks; // 'all'
    }
}

function createTaskRow(task) {
    const row = document.createElement('div');
    row.className = 'table-row task-row';
    row.dataset.id = task.id;
    
    const formattedDate = formatDate(task.date);
    const isOverdue = task.date < new Date().toISOString().split('T')[0] && !task.completed;
    
    row.innerHTML = `
        <div class="table-cell task-cell task-content" style="flex: 3;">
            ${task.completed ? '<s>' : ''}
            ${escapeHTML(task.title)}
            ${task.completed ? '</s>' : ''}
            ${isOverdue ? '<span style="color: #f72585; font-weight: 600; margin-left: 8px;">(OVERDUE)</span>' : ''}
        </div>
        <div class="table-cell task-cell date-content" style="flex: 2;">
            <i class="fas fa-calendar"></i>
            ${formattedDate}
        </div>
        <div class="table-cell task-cell status-content" style="flex: 1.5;">
            <span class="status-badge ${task.completed ? 'status-completed' : 'status-pending'}">
                ${task.completed ? 'Completed' : 'Pending'}
            </span>
        </div>
        <div class="table-cell task-cell actions-content" style="flex: 1.5;">
            <button class="action-btn complete-btn" onclick="toggleTask(${task.id})" 
                    title="${task.completed ? 'Mark as Pending' : 'Mark as Complete'}">
                <i class="fas fa-${task.completed ? 'undo' : 'check'}"></i>
            </button>
            <button class="action-btn delete-btn" onclick="deleteTask(${task.id})" title="Delete Task">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    return row;
}

function getEmptyStateMessage() {
    const messages = {
        all: 'Start by adding your first task above',
        pending: 'No pending tasks. Great job!',
        completed: 'No completed tasks yet',
        today: 'No tasks due today'
    };
    return messages[currentFilter] || messages.all;
}

// ===== TASK ACTIONS =====
function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
        updateStats();
        
        const message = task.completed 
            ? 'Task marked as complete!' 
            : 'Task marked as pending';
        showMessage(message, 'info');
    }
}

function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(task => task.id !== id);
        saveTasks();
        renderTasks();
        updateStats();
        showMessage('Task deleted!', 'warning');
    }
}

function handleDeleteAll() {
    if (tasks.length === 0) {
        showMessage('No tasks to delete!', 'warning');
        return;
    }
    
    if (confirm('Are you sure you want to delete ALL tasks? This action cannot be undone.')) {
        tasks = [];
        saveTasks();
        renderTasks();
        updateStats();
        showMessage('All tasks deleted!', 'warning');
    }
}

// ===== LOCAL STORAGE =====
function saveTasks() {
    localStorage.setItem('todoTasks', JSON.stringify(tasks));
}

function loadTasks() {
    const savedTasks = localStorage.getItem('todoTasks');
    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
        renderTasks();
        updateStats();
    }
}

// ===== STATISTICS =====
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    
    totalTasksEl.textContent = total;
    pendingTasksEl.textContent = pending;
    completedTasksEl.textContent = completed;
}

// ===== HELPER FUNCTIONS =====
function formatDate(dateString) {
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

function escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showMessage(message, type = 'info') {
    // Create message element
    const messageEl = document.createElement('div');
    messageEl.className = `message ${type}`;
    messageEl.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 
                         type === 'warning' ? 'exclamation-triangle' : 
                         'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Add styles if not exists
    if (!document.querySelector('#message-styles')) {
        const style = document.createElement('style');
        style.id = 'message-styles';
        style.textContent = `
            .message {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 15px 25px;
                border-radius: 10px;
                color: white;
                font-weight: 600;
                display: flex;
                align-items: center;
                gap: 12px;
                z-index: 9999;
                box-shadow: 0 5px 15px rgba(0,0,0,0.2);
                animation: slideIn 0.3s ease, fadeOut 0.3s ease 2.7s;
                animation-fill-mode: forwards;
            }
            
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            
            @keyframes fadeOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
            
            .message.success {
                background: linear-gradient(135deg, #4cc9f0 0%, #4895ef 100%);
            }
            
            .message.warning {
                background: linear-gradient(135deg, #f8961e 0%, #f3722c 100%);
            }
            
            .message.info {
                background: linear-gradient(135deg, #4361ee 0%, #3a0ca3 100%);
            }
        `;
        document.head.appendChild(style);
    }
    
    // Add to page
    document.body.appendChild(messageEl);
    
    // Remove after 3 seconds
    setTimeout(() => {
        if (messageEl.parentNode) {
            messageEl.parentNode.removeChild(messageEl);
        }
    }, 3000);
}

// ===== GLOBAL FUNCTIONS (for onclick) =====
window.toggleTask = toggleTask;
window.deleteTask = deleteTask;