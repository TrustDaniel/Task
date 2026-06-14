const taskForm = document.getElementById('task-form');
const titleInput = document.getElementById('title');
const descriptionInput = document.getElementById('description');
const dueDateInput = document.getElementById('dueDate');
const taskIdInput = document.getElementById('task-id');
const saveButton = document.getElementById('save-button');
const cancelButton = document.getElementById('cancel-button');
const messageEl = document.getElementById('message');
const tasksContainer = document.getElementById('tasks');
const formTitle = document.getElementById('form-title');

let tasks = [];

const showMessage = (text, type = 'error') => {
  messageEl.textContent = text;
  messageEl.style.color = type === 'error' ? '#ef4444' : '#16a34a';
};

const resetForm = () => {
  taskIdInput.value = '';
  titleInput.value = '';
  descriptionInput.value = '';
  dueDateInput.value = '';
  formTitle.textContent = 'Add a new task';
  saveButton.textContent = 'Save task';
  cancelButton.classList.add('hidden');
  showMessage('');
};

const loadTasks = async () => {
  try {
    const response = await fetch('/api/tasks');
    tasks = await response.json();
    renderTasks();
  } catch (error) {
    showMessage('Unable to load tasks.');
  }
};

const renderTasks = () => {
  if (!tasks.length) {
    tasksContainer.innerHTML = '<p>No tasks yet. Add one to get started.</p>';
    return;
  }

  tasksContainer.innerHTML = tasks
    .map((task) => {
      return `
        <article class="task-card ${task.completed ? 'completed' : ''}">
          <header>
            <div>
              <h3 class="task-title">${escapeHtml(task.title)}</h3>
              <div class="status-tag ${task.completed ? '' : 'incomplete'}">
                ${task.completed ? 'Completed' : 'Incomplete'}
              </div>
            </div>
            <div>
              <button class="edit" data-id="${task.id}">Edit</button>
              <button class="delete" data-id="${task.id}">Delete</button>
            </div>
          </header>
          <p class="task-meta">Due on <strong>${escapeHtml(task.dueDate)}</strong></p>
          <p class="task-meta">${escapeHtml(task.description || 'No description')}</p>
        </article>
      `;
    })
    .join('');

  attachTaskListeners();
};

const attachTaskListeners = () => {
  document.querySelectorAll('button.edit').forEach((button) => {
    button.addEventListener('click', () => {
      const task = tasks.find((item) => item.id === Number(button.dataset.id));
      if (!task) return;
      taskIdInput.value = task.id;
      titleInput.value = task.title;
      descriptionInput.value = task.description;
      dueDateInput.value = task.dueDate;
      formTitle.textContent = 'Edit task';
      saveButton.textContent = 'Update task';
      cancelButton.classList.remove('hidden');
      showMessage('');
    });
  });

  document.querySelectorAll('button.delete').forEach((button) => {
    button.addEventListener('click', async () => {
      const taskId = button.dataset.id;
      if (!confirm('Delete this task?')) return;
      try {
        const response = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Delete failed');
        tasks = tasks.filter((task) => task.id !== Number(taskId));
        renderTasks();
        showMessage('Task deleted successfully.', 'success');
      } catch (error) {
        showMessage('Unable to delete task.');
      }
    });
  });
};

const escapeHtml = (unsafe) => {
  return String(unsafe)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
};

const submitTask = async (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const dueDate = dueDateInput.value;
  const taskId = taskIdInput.value;

  if (!title || !dueDate) {
    showMessage('Please enter a title and due date.');
    return;
  }

  const payload = { title, description, dueDate };
  const url = taskId ? `/api/tasks/${taskId}` : '/api/tasks';
  const method = taskId ? 'PUT' : 'POST';

  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Unknown error');
    }

    const savedTask = await response.json();
    if (taskId) {
      tasks = tasks.map((task) => (task.id === savedTask.id ? savedTask : task));
      showMessage('Task updated successfully.', 'success');
    } else {
      tasks.unshift(savedTask);
      showMessage('Task created successfully.', 'success');
    }

    renderTasks();
    resetForm();
  } catch (error) {
    showMessage(error.message || 'Unable to save task.');
  }
};

taskForm.addEventListener('submit', submitTask);
cancelButton.addEventListener('click', resetForm);

loadTasks();
