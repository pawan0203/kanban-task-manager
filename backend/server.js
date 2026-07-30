require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const tasksRouter = require('./routes/tasks');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/api/tasks', tasksRouter);

app.use(express.static(path.join(__dirname, '..')));

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'internal server error' });
});

app.listen(PORT, () => {
    console.log(`Kanban server running at http://localhost:${PORT}`);
});
