// API Base URL
const API_BASE_URL = '/api';

// Local storage keys
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_info';

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
        showDashboard();
        loadTasks();
    } else {
        showAuth();
    }
});

// Toggle between login and register
function toggleAuth() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    loginForm.classList.toggle('active');
    registerForm.classList.toggle('active');

    // Clear messages
    document.getElementById('loginMessage').textContent = '';
    document.getElementById('registerMessage').textContent = '';
}

// Show auth section
function showAuth() {
    document.getElementById('authContainer').style.display = 'block';
    document.getElementById('dashboardContainer').classList.remove('active');
}

// Show dashboard
function showDashboard() {
    document.getElementById('authContainer').style.display = 'none';
    document.getElementById('dashboardContainer').classList.add('active');

    const user = JSON.parse(localStorage.getItem(USER_KEY) || '{}');
    document.getElementById('userEmail').textContent = user.email || 'User';
}

// Handle registration
async function handleRegister() {
    const email = document.getElementById('registerEmail').value;
    const username = document.getElementById('registerUsername').value;
    const password = document.getElementById('registerPassword').value;
    const messageDiv = document.getElementById('registerMessage');

    if (!email || !username || !password) {
        showMessage(messageDiv, 'All fields are required', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                username: username,
                password: password
            })
        });

        if (!response.ok) {
            const error = await response.json();
            showMessage(messageDiv, error.detail || 'Registration failed', 'error');
            return;
        }

        showMessage(messageDiv, 'Registration successful! Please login.', 'success');
        setTimeout(() => toggleAuth(), 1500);

        // Clear form
        document.getElementById('registerEmail').value = '';
        document.getElementById('registerUsername').value = '';
        document.getElementById('registerPassword').value = '';
    } catch (error) {
        showMessage(messageDiv, 'Network error: ' + error.message, 'error');
    }
}

// Handle login
async function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const messageDiv = document.getElementById('loginMessage');

    if (!email || !password) {
        showMessage(messageDiv, 'Email and password are required', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        if (!response.ok) {
            const error = await response.json();
            showMessage(messageDiv, error.detail || 'Login failed', 'error');
            return;
        }

        const data = await response.json();
        localStorage.setItem(TOKEN_KEY, data.access_token);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));

        showMessage(messageDiv, 'Login successful!', 'success');
        setTimeout(showDashboard, 500);
        setTimeout(loadTasks, 600);
    } catch (error) {
        showMessage(messageDiv, 'Network error: ' + error.message, 'error');
    }
}

// Handle logout
function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    showAuth();
    document.getElementById('loginEmail').value = '';
    document.getElementById('loginPassword').value = '';
}

// Load tasks
async function loadTasks() {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
        showAuth();
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/tasks`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                handleLogout();
                return;
            }
            throw new Error('Failed to load tasks');
        }

        const data = await response.json();
        displayTasks(data);
    } catch (error) {
        showMessage(document.getElementById('dashboardMessage'), 'Error loading tasks: ' + error.message, 'error');
    }
}

// Display tasks - using textContent to prevent XSS
function displayTasks(data) {
    const tasksList = document.getElementById('tasksList');
    document.getElementById('totalTasks').textContent = data.total;
    document.getElementById('completedTasks').textContent = data.completed;

    if (data.tasks.length === 0) {
        tasksList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><p>No tasks yet. Create one to get started!</p></div>';
        return;
    }

    // Build task HTML safely
    const tasksHtml = data.tasks.map(task => {
        const taskDiv = document.createElement('div');
        taskDiv.className = `task-item ${task.is_completed ? 'completed' : ''}`;

        const contentDiv = document.createElement('div');
        contentDiv.className = 'task-content';

        const titleDiv = document.createElement('div');
        titleDiv.className = 'task-title';
        titleDiv.textContent = task.title; // Safe: uses textContent

        contentDiv.appendChild(titleDiv);

        if (task.description) {
            const descDiv = document.createElement('div');
            descDiv.className = 'task-description';
            descDiv.textContent = task.description; // Safe: uses textContent
            contentDiv.appendChild(descDiv);
        }

        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'task-actions';

        if (task.is_completed) {
            const undoBtn = document.createElement('button');
            undoBtn.className = 'btn-secondary';
            undoBtn.textContent = 'Undo';
            undoBtn.onclick = () => toggleTaskStatus(task.id, false);
            actionsDiv.appendChild(undoBtn);
        } else {
            const doneBtn = document.createElement('button');
            doneBtn.className = 'btn-success';
            doneBtn.textContent = '✓ Done';
            doneBtn.onclick = () => toggleTaskStatus(task.id, true);
            actionsDiv.appendChild(doneBtn);
        }

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-danger';
        deleteBtn.textContent = 'Delete';
        deleteBtn.onclick = () => deleteTask(task.id);
        actionsDiv.appendChild(deleteBtn);

        taskDiv.appendChild(contentDiv);
        taskDiv.appendChild(actionsDiv);

        return taskDiv;
    });

    tasksList.innerHTML = ''; // Clear existing
    tasksHtml.forEach(taskDiv => tasksList.appendChild(taskDiv));
}

// Create task
async function handleCreateTask() {
    const title = document.getElementById('taskTitle').value;
    const description = document.getElementById('taskDescription').value;
    const token = localStorage.getItem(TOKEN_KEY);
    const messageDiv = document.getElementById('dashboardMessage');

    if (!title) {
        showMessage(messageDiv, 'Task title is required', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/tasks`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: title,
                description: description || null
            })
        });

        if (!response.ok) {
            throw new Error('Failed to create task');
        }

        showMessage(messageDiv, 'Task created successfully!', 'success');
        document.getElementById('taskTitle').value = '';
        document.getElementById('taskDescription').value = '';

        setTimeout(loadTasks, 500);
    } catch (error) {
        showMessage(messageDiv, 'Error creating task: ' + error.message, 'error');
    }
}

// Toggle task status
async function toggleTaskStatus(taskId, isCompleted) {
    const token = localStorage.getItem(TOKEN_KEY);
    const messageDiv = document.getElementById('dashboardMessage');

    try {
        const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                is_completed: isCompleted
            })
        });

        if (!response.ok) {
            throw new Error('Failed to update task');
        }

        loadTasks();
    } catch (error) {
        showMessage(messageDiv, 'Error updating task: ' + error.message, 'error');
    }
}

// Delete task
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }

    const token = localStorage.getItem(TOKEN_KEY);
    const messageDiv = document.getElementById('dashboardMessage');

    try {
        const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to delete task');
        }

        showMessage(messageDiv, 'Task deleted', 'success');
        setTimeout(loadTasks, 500);
    } catch (error) {
        showMessage(messageDiv, 'Error deleting task: ' + error.message, 'error');
    }
}

// Show message
function showMessage(element, message, type) {
    element.textContent = message;
    element.className = `message ${type}`;
    setTimeout(() => {
        element.className = 'message';
    }, 5000);
}
