let tasks = [];
let teamMembers = [];
let meetings = [];
let deletedTask = null;
let currentEditingTask = null;
let currentViewingTask = null;
let selectedFiles = [];

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    // Load data from localStorage
    loadFromStorage();
    
    // Initialize event listeners
    initializeEventListeners();
    
    // Render initial view
    renderDashboard();
    renderTasks();
    renderTeam();
    renderMeetings();
    checkNotifications();
});

// ==================== LOCAL STORAGE ====================
function loadFromStorage() {
    try {
        const storedTasks = localStorage.getItem('tasks');
        const storedTeam = localStorage.getItem('teamMembers');
        const storedMeetings = localStorage.getItem('meetings');
        const storedTheme = localStorage.getItem('theme');
        
        if (storedTasks) tasks = JSON.parse(storedTasks);
        if (storedTeam) teamMembers = JSON.parse(storedTeam);
        if (storedMeetings) meetings = JSON.parse(storedMeetings);
        if (storedTheme) document.documentElement.setAttribute('data-theme', storedTheme);
    } catch (error) {
        console.error('Error loading from storage:', error);
    }
}

function saveToStorage() {
    try {
        localStorage.setItem('tasks', JSON.stringify(tasks));
        localStorage.setItem('teamMembers', JSON.stringify(teamMembers));
        localStorage.setItem('meetings', JSON.stringify(meetings));
    } catch (error) {
        console.error('Error saving to storage:', error);
    }
}

// ==================== EVENT LISTENERS ====================
function initializeEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', handleNavigation);
    });
    
    // Theme toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    
    // Menu toggle (mobile)
    document.getElementById('menuToggle').addEventListener('click', toggleSidebar);
    
    // Search
    document.getElementById('searchInput').addEventListener('input', handleSearch);
    
    // Filters
    document.getElementById('filterPriority').addEventListener('change', applyFilters);
    document.getElementById('filterStatus').addEventListener('change', applyFilters);
    document.getElementById('filterDueDate').addEventListener('change', applyFilters);
    
    // Notifications
    document.getElementById('notificationBtn').addEventListener('click', toggleNotifications);
    document.getElementById('closeNotifications').addEventListener('click', closeNotifications);
    
    // Task Modal
    document.getElementById('addTaskBtn').addEventListener('click', () => openTaskModal());
    document.getElementById('closeTaskModal').addEventListener('click', closeTaskModal);
    document.getElementById('cancelTaskBtn').addEventListener('click', closeTaskModal);
    document.getElementById('taskForm').addEventListener('submit', handleTaskSubmit);
    document.getElementById('taskFiles').addEventListener('change', handleFileSelect);
    
    // Task Details Modal
    document.getElementById('closeDetailsModal').addEventListener('click', closeDetailsModal);
    document.getElementById('editTaskFromDetails').addEventListener('click', editFromDetails);
    document.getElementById('deleteTaskFromDetails').addEventListener('click', deleteFromDetails);
    
    // Team Modal
    document.getElementById('addTeamMemberBtn').addEventListener('click', openTeamModal);
    document.getElementById('closeTeamModal').addEventListener('click', closeTeamModal);
    document.getElementById('cancelTeamBtn').addEventListener('click', closeTeamModal);
    document.getElementById('teamForm').addEventListener('submit', handleTeamSubmit);
    
    // Meeting Modal
    document.getElementById('addMeetingBtn').addEventListener('click', openMeetingModal);
    document.getElementById('closeMeetingModal').addEventListener('click', closeMeetingModal);
    document.getElementById('cancelMeetingBtn').addEventListener('click', closeMeetingModal);
    document.getElementById('meetingForm').addEventListener('submit', handleMeetingSubmit);
    
    // Undo button
    document.getElementById('undoBtn').addEventListener('click', undoDelete);
    
    // Close modals on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
            }
        });
    });
}

// ==================== NAVIGATION ====================
function handleNavigation(e) {
    e.preventDefault();
    const section = e.currentTarget.dataset.section;
    
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    e.currentTarget.classList.add('active');
    
    // Show corresponding section
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    document.getElementById(`section-${section}`).classList.add('active');
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('show');
}

// ==================== THEME ====================
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    const icon = document.querySelector('#themeToggle i');
    icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

// ==================== SEARCH & FILTERS ====================
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    const taskCards = document.querySelectorAll('.task-card');
    
    taskCards.forEach(card => {
        const title = card.querySelector('.task-card-title')?.textContent.toLowerCase() || '';
        const description = card.querySelector('.task-description')?.textContent.toLowerCase() || '';

        if (title.includes(searchTerm) || description.includes(searchTerm)) {
            card.style.display = '';
        } else {
            card.style.display = 'none';
        }
    });
}

function applyFilters() {
    const priority = document.getElementById('filterPriority').value;
    const status = document.getElementById('filterStatus').value;
    const dueDate = document.getElementById('filterDueDate').value;
    
    let filteredTasks = [...tasks];
    
    if (priority !== 'all') {
        filteredTasks = filteredTasks.filter(task => task.priority === priority);
    }
    
    if (status !== 'all') {
        filteredTasks = filteredTasks.filter(task => task.status === status);
    }
    
    if (dueDate !== 'all') {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        filteredTasks = filteredTasks.filter(task => {
            const taskDate = new Date(task.dueDate);
            taskDate.setHours(0, 0, 0, 0);
            
            switch (dueDate) {
                case 'today':
                    return taskDate.getTime() === today.getTime();
                case 'week':
                    const weekFromNow = new Date(today);
                    weekFromNow.setDate(today.getDate() + 7);
                    return taskDate >= today && taskDate <= weekFromNow;
                case 'overdue':
                    return taskDate < today;
                default:
                    return true;
            }
        });
    }
    
    renderTasksFiltered(filteredTasks);
}

function renderTasksFiltered(filteredTasks) {
    ['todo', 'inprogress', 'done'].forEach(status => {
        const column = document.getElementById(`${status}Column`);
        column.innerHTML = '';
        
        const statusTasks = filteredTasks.filter(task => task.status === status);
        statusTasks.forEach(task => {
            column.appendChild(createTaskCard(task));
        });
        
        document.getElementById(`${status}Count`).textContent = statusTasks.length;
    });
}

// ==================== NOTIFICATIONS ====================
function toggleNotifications() {
    const dropdown = document.getElementById('notificationDropdown');
    dropdown.classList.toggle('show');
}

function closeNotifications() {
    document.getElementById('notificationDropdown').classList.remove('show');
}

function checkNotifications() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const tomorrowTasks = tasks.filter(task => {
        const taskDate = new Date(task.dueDate);
        taskDate.setHours(0, 0, 0, 0);
        return taskDate.getTime() === tomorrow.getTime() && task.status !== 'done';
    });
    
    const badge = document.getElementById('notificationBadge');
    const content = document.getElementById('notificationContent');
    
    if (tomorrowTasks.length > 0) {
        badge.textContent = tomorrowTasks.length;
        badge.classList.add('show');
        
        content.innerHTML = tomorrowTasks.map(task => `
            <div class="notification-item">
                <h4>${task.title}</h4>
                <p>Due tomorrow - ${task.priority.toUpperCase()} priority</p>
            </div>
        `).join('');
    } else {
        badge.classList.remove('show');
        content.innerHTML = '<p class="no-notifications">No tasks scheduled for tomorrow</p>';
    }
}

// ==================== DASHBOARD ====================
function renderDashboard() {
    // Update stats
    document.getElementById('totalTasks').textContent = tasks.length;
    document.getElementById('completedTasks').textContent = tasks.filter(t => t.status === 'done').length;
    document.getElementById('pendingTasks').textContent = tasks.filter(t => t.status !== 'done').length;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekFromNow = new Date(today);
    weekFromNow.setDate(today.getDate() + 7);
    
    const upcomingTasks = tasks.filter(task => {
        const taskDate = new Date(task.dueDate);
        taskDate.setHours(0, 0, 0, 0);
        return taskDate >= today && taskDate <= weekFromNow && task.status !== 'done';
    });
    
    document.getElementById('upcomingTasks').textContent = upcomingTasks.length;
    
    // Next priority task
    const priorityOrder = { high: 1, medium: 2, low: 3 };
    const nextTask = tasks
        .filter(t => t.status !== 'done')
        .sort((a, b) => {
            const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
            if (priorityDiff !== 0) return priorityDiff;
            return new Date(a.dueDate) - new Date(b.dueDate);
        })[0];
    
    const nextPriorityDiv = document.getElementById('nextPriorityTask');
    if (nextTask) {
        const assignee = teamMembers.find(m => m.id === nextTask.assignee);
        nextPriorityDiv.innerHTML = `
            <div class="priority-task">
                <h3>${nextTask.title}</h3>
                <p>${nextTask.description || 'No description'}</p>
                <div class="task-meta">
                    <span class="priority-badge ${nextTask.priority}">${nextTask.priority}</span>
                    <span><i class="fas fa-calendar"></i> ${formatDate(nextTask.dueDate)}</span>
                    ${assignee ? `<span><i class="fas fa-user"></i> ${assignee.name}</span>` : ''}
                </div>
            </div>
        `;
    } else {
        nextPriorityDiv.innerHTML = '<p class="empty-state">No priority tasks available</p>';
    }
    
    // Recent activity
    const recentActivityDiv = document.getElementById('recentActivity');
    if (tasks.length > 0) {
        const recentTasks = [...tasks]
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
            .slice(0, 5);
        
        recentActivityDiv.innerHTML = recentTasks.map(task => `
            <div class="activity-item">
                <p><strong>${task.title}</strong> - ${task.status.replace('inprogress', 'In Progress').replace('todo', 'To-Do').replace('done', 'Done')}</p>
                <small>${task.createdAt ? new Date(task.createdAt).toLocaleString() : 'Recently added'}</small>
            </div>
        `).join('');
    } else {
        recentActivityDiv.innerHTML = '<p class="empty-state">No recent activity</p>';
    }
}

// ==================== TASKS ====================
function renderTasks() {
    ['todo', 'inprogress', 'done'].forEach(status => {
        const column = document.getElementById(`${status}Column`);
        column.innerHTML = '';
        
        const statusTasks = tasks.filter(task => task.status === status);
        statusTasks.forEach(task => {
            column.appendChild(createTaskCard(task));
        });
        
        document.getElementById(`${status}Count`).textContent = statusTasks.length;
    });
    
    updateTeamAssigneeOptions();
}

function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.dataset.taskId = task.id;
    
    const assignee = teamMembers.find(m => m.id === task.assignee);
    const hasFiles = task.files && task.files.length > 0;
    
    card.innerHTML = `
        <div class="task-card-header">
            <div style="flex: 1;">
                <h3 class="task-card-title">${task.title}</h3>
            </div>
            <div class="task-card-actions">
                <button onclick="editTask('${task.id}')" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="delete" onclick="deleteTask('${task.id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
        ${task.description ? `<p class="task-description">${task.description}</p>` : ''}
        <div class="task-meta">
            <span class="priority-badge ${task.priority}">${task.priority}</span>
            <span class="status-badge ${task.status}">${task.status.replace('inprogress', 'In Progress').replace('todo', 'To-Do')}</span>
            ${hasFiles ? `<span class="task-files-count"><i class="fas fa-paperclip"></i> ${task.files.length}</span>` : ''}
        </div>
        <div class="task-footer">
            <span class="task-date">
                <i class="fas fa-calendar"></i>
                ${formatDate(task.dueDate)}
            </span>
            <span class="task-assignee">
                <i class="fas fa-user"></i>
                ${assignee ? assignee.name : 'Unassigned'}
            </span>
        </div>
        <div class="move-buttons">
            <button class="move-btn" onclick="moveTask('${task.id}', 'todo')" ${task.status === 'todo' ? 'disabled' : ''}>
                <i class="fas fa-arrow-left"></i> To-Do
            </button>
            <button class="move-btn" onclick="moveTask('${task.id}', 'inprogress')" ${task.status === 'inprogress' ? 'disabled' : ''}>
                In Progress
            </button>
            <button class="move-btn" onclick="moveTask('${task.id}', 'done')" ${task.status === 'done' ? 'disabled' : ''}>
                Done <i class="fas fa-arrow-right"></i>
            </button>
        </div>
    `;
    
    // Click to view details
    card.addEventListener('click', (e) => {
        if (!e.target.closest('button') && !e.target.closest('.move-buttons')) {
            viewTaskDetails(task.id);
        }
    });
    
    return card;
}

function moveTask(taskId, newStatus) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.status = newStatus;
        saveToStorage();
        renderTasks();
        renderDashboard();
        checkNotifications();
        showToast(`Task moved to ${newStatus.replace('inprogress', 'In Progress').replace('todo', 'To-Do').replace('done', 'Done')}`);
    }
}

function viewTaskDetails(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    currentViewingTask = task;
    
    const assignee = teamMembers.find(m => m.id === task.assignee);
    
    document.getElementById('detailsTaskTitle').textContent = task.title;
    document.getElementById('detailsDescription').textContent = task.description || 'No description';
    document.getElementById('detailsPriority').textContent = task.priority;
    document.getElementById('detailsPriority').className = `priority-badge ${task.priority}`;
    document.getElementById('detailsStatus').textContent = task.status.replace('inprogress', 'In Progress').replace('todo', 'To-Do');
    document.getElementById('detailsStatus').className = `status-badge ${task.status}`;
    document.getElementById('detailsDueDate').textContent = formatDate(task.dueDate);
    document.getElementById('detailsAssignee').textContent = assignee ? assignee.name : 'Unassigned';
    
    // Files
    const filesDiv = document.getElementById('detailsFiles');
    if (task.files && task.files.length > 0) {
        filesDiv.innerHTML = task.files.map((file, index) => `
            <div class="attached-file">
                <div class="attached-file-info">
                    <i class="fas fa-file"></i>
                    <span class="attached-file-name">${file.name}</span>
                </div>
                <div class="file-actions">
                    <button onclick="viewFile('${task.id}', ${index})">
                        <i class="fas fa-eye"></i> View
                    </button>
                    <button onclick="downloadFile('${task.id}', ${index})">
                        <i class="fas fa-download"></i> Download
                    </button>
                </div>
            </div>
        `).join('');
    } else {
        filesDiv.innerHTML = '<p class="empty-state">No files attached</p>';
    }
    
    document.getElementById('taskDetailsModal').classList.add('show');
}

function closeDetailsModal() {
    document.getElementById('taskDetailsModal').classList.remove('show');
    currentViewingTask = null;
}

function editFromDetails() {
    if (currentViewingTask) {
        closeDetailsModal();
        editTask(currentViewingTask.id);
    }
}

function deleteFromDetails() {
    if (currentViewingTask) {
        closeDetailsModal();
        deleteTask(currentViewingTask.id);
    }
}

function viewFile(taskId, fileIndex) {
    const task = tasks.find(t => t.id === taskId);
    if (task && task.files && task.files[fileIndex]) {
        const file = task.files[fileIndex];
        window.open(file.data, '_blank');
    }
}

function downloadFile(taskId, fileIndex) {
    const task = tasks.find(t => t.id === taskId);
    if (task && task.files && task.files[fileIndex]) {
        const file = task.files[fileIndex];
        const link = document.createElement('a');
        link.href = file.data;
        link.download = file.name;
        link.click();
    }
}

function openTaskModal(taskId = null) {
    currentEditingTask = taskId;
    selectedFiles = [];
    
    if (taskId) {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            document.getElementById('taskModalTitle').textContent = 'Edit Task';
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDescription').value = task.description || '';
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskStatus').value = task.status;
            document.getElementById('taskDueDate').value = task.dueDate;
            document.getElementById('taskAssignee').value = task.assignee || '';
            document.getElementById('editTaskId').value = task.id;
            
            // Show existing files
            const filePreview = document.getElementById('filePreview');
            if (task.files && task.files.length > 0) {
                filePreview.innerHTML = task.files.map((file, index) => `
                    <div class="file-item">
                        <i class="fas fa-file"></i>
                        <span>${file.name}</span>
                    </div>
                `).join('');
            } else {
                filePreview.innerHTML = '';
            }
        }
    } else {
        document.getElementById('taskModalTitle').textContent = 'Add New Task';
        document.getElementById('taskForm').reset();
        document.getElementById('editTaskId').value = '';
        document.getElementById('filePreview').innerHTML = '';
    }
    
    updateTeamAssigneeOptions();
    document.getElementById('taskModal').classList.add('show');
}

function closeTaskModal() {
    document.getElementById('taskModal').classList.remove('show');
    document.getElementById('taskForm').reset();
    currentEditingTask = null;
    selectedFiles = [];
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    
    // Read files as base64
    const filePromises = files.map(file => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                resolve({
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    data: event.target.result
                });
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    });
    
    Promise.all(filePromises).then(fileData => {
        selectedFiles = fileData;
        displayFilePreview();
    });
}

function displayFilePreview() {
    const preview = document.getElementById('filePreview');
    preview.innerHTML = selectedFiles.map((file, index) => `
        <div class="file-item">
            <i class="fas fa-file"></i>
            <span>${file.name}</span>
            <button type="button" onclick="removeFile(${index})">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `).join('');
}

function removeFile(index) {
    selectedFiles.splice(index, 1);
    displayFilePreview();
}

function handleTaskSubmit(e) {
    e.preventDefault();
    
    const taskData = {
        title: document.getElementById('taskTitle').value,
        description: document.getElementById('taskDescription').value,
        priority: document.getElementById('taskPriority').value,
        status: document.getElementById('taskStatus').value,
        dueDate: document.getElementById('taskDueDate').value,
        assignee: document.getElementById('taskAssignee').value || null,
        files: selectedFiles
    };
    
    const editId = document.getElementById('editTaskId').value;
    
    if (editId) {
        // Edit existing task
        const task = tasks.find(t => t.id === editId);
        if (task) {
            Object.assign(task, taskData);
            showToast('Task updated successfully');
        }
    } else {
        // Create new task
        const newTask = {
            id: Date.now().toString(),
            ...taskData,
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
        showToast('Task created successfully');
    }
    
    saveToStorage();
    renderTasks();
    renderDashboard();
    checkNotifications();
    closeTaskModal();
}

function editTask(taskId) {
    openTaskModal(taskId);
}

function deleteTask(taskId) {
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
        deletedTask = tasks[taskIndex];
        tasks.splice(taskIndex, 1);
        
        saveToStorage();
        renderTasks();
        renderDashboard();
        checkNotifications();
        
        showUndoNotification('Task deleted');
    }
}

function undoDelete() {
    if (deletedTask) {
        tasks.push(deletedTask);
        saveToStorage();
        renderTasks();
        renderDashboard();
        checkNotifications();
        
        hideUndoNotification();
        showToast('Task restored');
        
        deletedTask = null;
    }
}

// ==================== TEAM ====================
function renderTeam() {
    const teamGrid = document.getElementById('teamGrid');
    
    if (teamMembers.length === 0) {
        teamGrid.innerHTML = `
            <div class="empty-state-large">
                <i class="fas fa-users"></i>
                <p>No team members yet</p>
                <small>Add your first team member to get started</small>
            </div>
        `;
        return;
    }
    
    teamGrid.innerHTML = teamMembers.map(member => `
        <div class="team-card">
            <div class="team-card-avatar">${member.name.charAt(0).toUpperCase()}</div>
            <h3>${member.name}</h3>
            <p class="role">${member.role}</p>
            <p class="email">${member.email}</p>
            <button class="remove-member-btn" onclick="removeMember('${member.id}')">
                <i class="fas fa-trash"></i> Remove
            </button>
        </div>
    `).join('');
}

function openTeamModal() {
    document.getElementById('teamForm').reset();
    document.getElementById('teamModal').classList.add('show');
}

function closeTeamModal() {
    document.getElementById('teamModal').classList.remove('show');
}

function handleTeamSubmit(e) {
    e.preventDefault();
    
    const newMember = {
        id: Date.now().toString(),
        name: document.getElementById('memberName').value,
        role: document.getElementById('memberRole').value,
        email: document.getElementById('memberEmail').value
    };
    
    teamMembers.push(newMember);
    saveToStorage();
    renderTeam();
    updateTeamAssigneeOptions();
    closeTeamModal();
    showToast('Team member added successfully');
}

function removeMember(memberId) {
    if (confirm('Are you sure you want to remove this team member?')) {
        const index = teamMembers.findIndex(m => m.id === memberId);
        if (index !== -1) {
            teamMembers.splice(index, 1);
            saveToStorage();
            renderTeam();
            updateTeamAssigneeOptions();
            showToast('Team member removed');
        }
    }
}

function updateTeamAssigneeOptions() {
    const select = document.getElementById('taskAssignee');
    const currentValue = select.value;
    
    select.innerHTML = '<option value="">Unassigned</option>' + 
        teamMembers.map(member => 
            `<option value="${member.id}">${member.name}</option>`
        ).join('');
    
    if (currentValue) {
        select.value = currentValue;
    }
}

// ==================== MEETINGS ====================
function renderMeetings() {
    const meetingsList = document.getElementById('meetingsList');
    
    if (meetings.length === 0) {
        meetingsList.innerHTML = `
            <div class="empty-state-large">
                <i class="fas fa-video"></i>
                <p>No meetings scheduled</p>
                <small>Schedule your first meeting</small>
            </div>
        `;
        return;
    }
    
    meetingsList.innerHTML = meetings.map(meeting => `
        <div class="meeting-card ${meeting.completed ? 'completed' : ''}">
            <div class="meeting-info">
                <h3>${meeting.title}</h3>
                <div class="meeting-details">
                    <span class="meeting-detail">
                        <i class="fas fa-calendar"></i>
                        ${formatDate(meeting.date)}
                    </span>
                    <span class="meeting-detail">
                        <i class="fas fa-clock"></i>
                        ${meeting.time}
                    </span>
                    <span class="meeting-detail">
                        <i class="fas fa-video"></i>
                        ${meeting.platform}
                    </span>
                    <span class="meeting-detail">
                        <i class="fas fa-link"></i>
                        <a href="${meeting.link}" target="_blank" class="meeting-link">Join Meeting</a>
                    </span>
                </div>
            </div>
            <div class="meeting-actions">
                ${!meeting.completed ? `
                    <button class="complete-meeting-btn" onclick="completeMeeting('${meeting.id}')">
                        <i class="fas fa-check"></i> Complete
                    </button>
                ` : ''}
                <button class="delete-meeting-btn" onclick="deleteMeeting('${meeting.id}')">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>
    `).join('');
}

function openMeetingModal() {
    document.getElementById('meetingForm').reset();
    document.getElementById('meetingModal').classList.add('show');
}

function closeMeetingModal() {
    document.getElementById('meetingModal').classList.remove('show');
}

function handleMeetingSubmit(e) {
    e.preventDefault();
    
    const newMeeting = {
        id: Date.now().toString(),
        title: document.getElementById('meetingTitle').value,
        date: document.getElementById('meetingDate').value,
        time: document.getElementById('meetingTime').value,
        platform: document.getElementById('meetingPlatform').value,
        link: document.getElementById('meetingLink').value,
        completed: false
    };
    
    meetings.push(newMeeting);
    saveToStorage();
    renderMeetings();
    closeMeetingModal();
    showToast('Meeting scheduled successfully');
}

function completeMeeting(meetingId) {
    const meeting = meetings.find(m => m.id === meetingId);
    if (meeting) {
        meeting.completed = true;
        saveToStorage();
        renderMeetings();
        showToast('Meeting marked as completed');
    }
}

function deleteMeeting(meetingId) {
    if (confirm('Are you sure you want to delete this meeting?')) {
        const index = meetings.findIndex(m => m.id === meetingId);
        if (index !== -1) {
            meetings.splice(index, 1);
            saveToStorage();
            renderMeetings();
            showToast('Meeting deleted');
        }
    }
}

// ==================== UTILITIES ====================
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function showUndoNotification(message) {
    const notification = document.getElementById('undoNotification');
    const undoMessage = document.getElementById('undoMessage');
    
    undoMessage.textContent = message;
    notification.classList.add('show');
    
    setTimeout(() => {
        hideUndoNotification();
    }, 5000);
}

function hideUndoNotification() {
    document.getElementById('undoNotification').classList.remove('show');
}