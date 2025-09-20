const { read, write } = require('../utilities/db-connection ');
const createMeeting = async (req, res) => {
    const { title, description, slot_start_time, slot_end_time, attendies } = req.body;
    const owner = req.user?.user_id; 
    if (!title || !slot_start_time || !slot_end_time || !owner) {
        return res.status(400).json({ message: 'Missing required fields.' });
    }
    try {
        const result = await write(`
            INSERT INTO meetings (title, description, slot_start_time, slot_end_time, attendies, owner)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [title,description || '',slot_start_time,slot_end_time,JSON.stringify(attendies || []),owner]);
        res.status(201).json({
            message: 'Meeting booked successfully.',
            meetingId: result.insertId
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error.' });
    }
};

const getMeetings = async (req, res) => {
    const { filter, start_date, end_date, limit = 40, offset = 0 } = req.query;
    let whereClause = '';
    let params = [];
    try {
        let query = '';
        switch (filter) {
            case 'day':
                whereClause = 'WHERE DATE(slot_start_time) = CURDATE()';
                break;
            case 'week':
                whereClause = 'WHERE YEARWEEK(slot_start_time, 1) = YEARWEEK(CURDATE(), 1)';
                break;
            case 'month':
                whereClause = 'WHERE MONTH(slot_start_time) = MONTH(CURDATE()) AND YEAR(slot_start_time) = YEAR(CURDATE())';
                break;
            case 'custom':
                if (!start_date || !end_date) {
                    return res.status(400).send({ status : false ,message: 'Start date and end date are required for custom filter.' });
                }
                whereClause = 'WHERE slot_start_time BETWEEN ? AND ?';
                params.push(start_date, end_date);
                break;
            default:
                break;
        }
        query = `
            SELECT id, title, description, slot_start_time, slot_end_time, attendies, owner, created_at , status
            FROM meetings
            ${whereClause}
            ORDER BY slot_start_time DESC
            LIMIT ? OFFSET ?
        `;
        params.push(parseInt(limit), parseInt(offset));
        const meetings = await read(query, params);
        res.status(200).send({data :  meetings , status :true });
    } catch (err) {
        console.error(err);
        res.status(500).send({status : false , message: 'Server error.' });
    }
};

const getMeetingById = async (req, res) => {
    const { id } = req.params;

    try {
        const meetings = await read(`SELECT * FROM meetings WHERE id = ?`, [id]);

        if (meetings.length === 0) {
            return res.status(404).json({ message: 'Meeting not found.' });
        }

        res.status(200).json(meetings[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error.' });
    }
};

const updateMeeting = async (req, res) => {
    const { id } = req.params;
    const { title, description, slot_start_time, slot_end_time, attendies, owner } = req.body;

    try {
        // First check if the meeting exists
        const meetings = await read(`SELECT * FROM meetings WHERE id = ?`, [id]);
        if (meetings.length === 0) {
            return res.status(404).json({ message: 'Meeting not found.' });
        }

        await write(`
            UPDATE meetings 
            SET title = ?, description = ?, slot_start_time = ?, slot_end_time = ?, attendies = ?, owner = ?
            WHERE id = ?
        `, [
            title || meetings[0].title,
            description || meetings[0].description,
            slot_start_time || meetings[0].slot_start_time,
            slot_end_time || meetings[0].slot_end_time,
            JSON.stringify(attendies || JSON.parse(meetings[0].attendies || '[]')),
            owner || meetings[0].owner,
            id
        ]);

        res.status(200).json({ message: 'Meeting updated successfully.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error.' });
    }
};

const deleteMeeting = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await write(`DELETE FROM meetings WHERE id = ?`, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Meeting not found.' });
        }

        res.status(200).json({ message: 'Meeting deleted successfully.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error.' });
    }
};


const checkMeeting = async (req, res) => {
    const { slot_start_time, slot_end_time } = req.query;
    try {
        // Mandatory check for both start and end time
        if (!slot_start_time || !slot_end_time) {
            return res.status(400).send({
                status: false,
                message: 'Both slot_start_time and slot_end_time are required.'
            });
        }
        // Directly embed the WHERE condition in the query
        const query = `
            SELECT id, title, slot_start_time, slot_end_time
            FROM meetings
            WHERE (
                (slot_start_time < ? AND slot_end_time > ?) OR
                (slot_start_time >= ? AND slot_start_time < ?)
            )
            ORDER BY slot_start_time ASC
            LIMIT 1
        `;
        const params = [slot_end_time, slot_start_time, slot_start_time, slot_end_time];
        const meetings = await read(query, params);
        if (meetings.length > 0) {
            // Slot is already booked
            return res.status(200).send({
                status: false,
                message: 'Slot already booked.',
                data: meetings
            });
        }

        // Slot is available
        res.status(200).send({
            status: true,
            message: 'Slot is available.'
        });

    } catch (err) {
        console.error(err);
        res.status(500).send({
            status: false,
            message: 'Server error.'
        });
    }
};

const updateMeetingStatus = async () => {
    try {
        const sql = `SELECT id, slot_start_time, slot_end_time FROM meetings WHERE created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)`;
        const meetings = await read(sql);
        const currentTime = new Date();
        for (const meeting of meetings) {
            let status;
            const startTime = new Date(meeting.slot_start_time);
            const endTime = new Date(meeting.slot_end_time);
            
            if (currentTime >= endTime) {
                status = 'completed';
            } else if (currentTime >= startTime && currentTime < endTime) {
                status = 'active';
            } else {
                status = 'upcoming';
            }
            
            const updateSql = `UPDATE meetings SET status = ? WHERE id = ?`;
            await write(updateSql, [status, meeting.id]);
        }
    } catch (err) {
        console.error(err);
    }
};


module.exports = {
    createMeeting,
    getMeetings,
    getMeetingById,
    updateMeeting,
    deleteMeeting,
    checkMeeting,
    updateMeetingStatus

};
