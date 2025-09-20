require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createDatabasePool, checkDatabaseConnection } = require('./utilities/db-connection ');
const router = require('./routes');
const { updateMeetingStatus } = require('./controller/meeting');
const app = express();
const PORT = process.env.PORT || 5000;
app.use(cors());
app.use(express.json());
(async () => {
    try {
        await createDatabasePool();
        await checkDatabaseConnection();
await updateMeetingStatus()
        app.use(router);

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start the server:", error);
        process.exit(1);
    }
})();
