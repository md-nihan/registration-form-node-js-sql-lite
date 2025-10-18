const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();
const port = 8081;
const saltRounds = 10;

// Middleware
app.use(bodyParser.json());
app.use(express.static('public'));

// Database setup
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error(err.message);
    }
    console.log('Connected to the SQLite database.');
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT NOT NULL UNIQUE,
        dob TEXT NOT NULL,
        password TEXT NOT NULL
    )`);
});

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/register', (req, res) => {
    const { name, email, phone, dob, password } = req.body;

    if (!name || !email || !phone || !dob || !password) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    const checkUserQuery = 'SELECT * FROM users WHERE email = ? OR phone = ?';
    db.get(checkUserQuery, [email, phone], (err, row) => {
        if (err) {
            return res.status(500).json({ message: 'Database error.', error: err.message });
        }
        if (row) {
            return res.status(409).json({ message: 'Email or phone number is already registered.' });
        }

        bcrypt.hash(password, saltRounds, (err, hash) => {
            if (err) {
                return res.status(500).json({ message: 'Error hashing password.', error: err.message });
            }

            const insertUserQuery = 'INSERT INTO users (name, email, phone, dob, password) VALUES (?, ?, ?, ?, ?)';
            db.run(insertUserQuery, [name, email, phone, dob, hash], function(err) {
                if (err) {
                    return res.status(500).json({ message: 'Database error.', error: err.message });
                }
                res.status(201).json({ message: 'Registration successful!' });
            });
        });
    });
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`)
});
