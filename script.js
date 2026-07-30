const API_BASE = '/api/tasks';

const columns = {
    todo: document.getElementById('todo-tasks'),
    doing: document.getElementById('doing-tasks'),
    done: document.getElementById('done-tasks'),
};

const inputs = {
    todo: document.getElementById('todo-input'),
    doing: document.getElementById('doing-input'),
    done: document.getElementById('done-input'),
};

function createCard(task) {
    const card = document.createElement('div');
    card.className = 'card';
    card.draggable = true;
    card.dataset.id = task.id;

    const text = document.createElement('span');
    text.className = 'card-text';
    text.textContent = task.title;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-task';
    deleteBtn.textContent = '×';
    deleteBtn.addEventListener('click', () => deleteTask(task.id, card));

    card.append(text, deleteBtn);

    card.addEventListener('dragstart', () => {
        card.classList.add('dragging');
    });
    card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
    });

    return card;
}

async function loadTasks() {
    const res = await fetch(API_BASE);
    if (!res.ok) {
        console.error('Failed to load tasks');
        return;
    }
    const tasks = await res.json();

    Object.values(columns).forEach((col) => (col.innerHTML = ''));
    tasks.forEach((task) => {
        const container = columns[task.status];
        if (container) container.appendChild(createCard(task));
    });
}

async function addTask(columnId) {
    const input = inputs[columnId];
    const title = input.value.trim();
    if (!title) return;

    const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, status: columnId }),
    });

    if (!res.ok) {
        console.error('Failed to add task');
        return;
    }

    const task = await res.json();
    columns[columnId].appendChild(createCard(task));
    input.value = '';
}

async function deleteTask(id, card) {
    const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
    if (!res.ok) {
        console.error('Failed to delete task');
        return;
    }
    card.remove();
}

async function moveTask(id, status) {
    const res = await fetch(`${API_BASE}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
    });
    if (!res.ok) {
        console.error('Failed to move task');
    }
}

Object.entries(columns).forEach(([status, container]) => {
    container.addEventListener('dragover', (e) => {
        e.preventDefault();
        container.classList.add('drag-over');
    });
    container.addEventListener('dragleave', () => {
        container.classList.remove('drag-over');
    });
    container.addEventListener('drop', (e) => {
        e.preventDefault();
        container.classList.remove('drag-over');

        const dragging = document.querySelector('.card.dragging');
        if (!dragging) return;

        const id = dragging.dataset.id;
        container.appendChild(dragging);
        moveTask(id, status);
    });
});

Object.entries(inputs).forEach(([columnId, input]) => {
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') addTask(columnId);
    });
});

loadTasks();
