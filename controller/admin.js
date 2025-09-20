const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { write, read } = require('../utilities/db-connection '); // Assuming you have read/write functions
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret'; // Fallback if env not set

// Register API
const register = async (req, res) => {
    const { user_id, password , role , designation , name } = req.body;
    if (!user_id || !password || !role) {
        return res.status(400).send({  status :false,  message: 'user_id and password required.' });
    }
    try {
        const existingUsers = await read(`SELECT * FROM users WHERE user_id = ?`, [user_id]);
        if (existingUsers.length > 0) {
            return res.status(400).send({ status :false,  message: 'User already exists.' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        await write(
            `INSERT INTO users (user_id, password, user_name, designation, role) VALUES (?, ?, ?, ?, ?)`,
            [user_id, hashedPassword , name , designation , role]
        );
        res.status(201).send({ status :true, message: 'User registered successfully!' });
    } catch (err) {
        console.error(err);
        res.status(500).send({ status : false , message: 'Server error.' });
    }
};

// Login API
const login = async (req, res) => {
    const { user_id, password } = req.body;
    if (!user_id || !password) {
        return res.status(400).send({ status : false , message: 'user_id and password required.' });
    }
    try {
        const users = await read(`SELECT * FROM users WHERE user_id = ?`, [user_id]);
        if (users.length === 0) {
            return res.status(404).send({status : false , message: 'User not found.' });
        }
        const user = users[0];
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).send({ status : false , message: 'Invalid password.' });
        }
        const token = jwt.sign(
            { id: user.id, user_id: user.user_id },
            JWT_SECRET,
            { expiresIn: '1h' }
        );
        res.status(200).send({
            status: true,
            message: 'Login successful!',
            token
        });
    } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Server error.' });
    }
};

const getAllUser = async (req, res) => {
    try {
        const users = await read(`SELECT user_id , user_name FROM users`);
        if (users.length === 0) {
            return res.status(404).send({ status: false, message: 'No users found.' });
        }
        res.status(200).send({ status: true, data: users });
    } catch (err) {
        console.error(err);
        res.status(500).send({ status: false, message: 'Server error.' });
    }
};

const getAvailableUser = async (req, res) => {
    try {
        let { meeting_id } = req.body;
        if (!Array.isArray(meeting_id)) {
            meeting_id = [meeting_id];
        }
        const users = await read(`SELECT user_id, user_name, designation FROM users`);
        if (users.length === 0) {
            return res.status(404).send({ status: false, message: 'No users found.' });
        }
        if (!meeting_id || meeting_id.length === 0) {
            const updatedUsers = users.map(user => ({
                ...user,
                status: true
            }));
            return res.status(200).send({
                status: true,
                message: 'All users are available as no meeting_id is provided.',
                data: updatedUsers
            });
        }
        const meetings = await read("SELECT attendies FROM meetings WHERE id IN (?)", [meeting_id]);
        if (!meetings || meetings.length === 0) {
            return res.status(404).send({ status: false, message: 'Meetings not found.' });
        }
        const allAttendies = meetings.map(meeting => meeting.attendies).flat().map(attendee => attendee.user_id); // Extract user_id
        const updatedUsers = users.map(user => ({
            ...user,
            status: !allAttendies.includes(user.user_id.toString())
        }));

        res.status(200).send({
            status: true,
            message: `User availability based on meeting_id(s): ${meeting_id.join(", ")}`,
            data: updatedUsers
        });
    } catch (err) {
        console.error(err);
        res.status(500).send({ status: false, message: 'Server error.' });
    }
};



module.exports = {
    register,
    login,
    getAllUser,
    getAvailableUser
};
