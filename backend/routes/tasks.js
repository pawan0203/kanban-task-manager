const express = require('express');
const pool = require('../db');

const router = express.Router();
const VALID_STATUSES = ['todo', 'doing', 'done'];

const asyncHandler = (fn) => (req, res, next) => fn(req, res, next).catch(next);

router.get('/', asyncHandler(async (req, res) => {
    const result = await pool.query(
        'SELECT * FROM tasks ORDER BY status, position, id'
    );
    res.json(result.rows);
}));

router.post('/', asyncHandler(async (req, res) => {
    const { title, status } = req.body;

    if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'title is required' });
    }
    if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'status must be one of todo, doing, done' });
    }

    const { rows } = await pool.query(
        `INSERT INTO tasks (title, status, position)
         VALUES ($1, $2, COALESCE((SELECT MAX(position) + 1 FROM tasks WHERE status = $2), 0))
         RETURNING *`,
        [title.trim(), status]
    );
    res.status(201).json(rows[0]);
}));

router.patch('/:id', asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { title, status } = req.body;

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'status must be one of todo, doing, done' });
    }
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
        return res.status(400).json({ error: 'title must be a non-empty string' });
    }

    const existing = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
        return res.status(404).json({ error: 'task not found' });
    }
    const task = existing.rows[0];

    const newTitle = title !== undefined ? title.trim() : task.title;
    const newStatus = status !== undefined ? status : task.status;
    let newPosition = task.position;

    if (newStatus !== task.status) {
        const { rows } = await pool.query(
            'SELECT COALESCE(MAX(position) + 1, 0) AS next_position FROM tasks WHERE status = $1',
            [newStatus]
        );
        newPosition = rows[0].next_position;
    }

    const { rows } = await pool.query(
        `UPDATE tasks SET title = $1, status = $2, position = $3 WHERE id = $4 RETURNING *`,
        [newTitle, newStatus, newPosition, id]
    );
    res.json(rows[0]);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'task not found' });
    }
    res.status(204).end();
}));

module.exports = router;
