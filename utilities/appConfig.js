require('dotenv').config();

const {
    DB_HOST,
    DB_USER,
    DB_PASSWORD,
    DB_NAME,
    DB_PORT,
    DB_MAX_RETRIES,
    DB_RETRY_INTERVAL,
} = process.env;

const appConfig = {
    dbConfig: {
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        database: DB_NAME,
        port: DB_PORT,
        waitForConnections: true,
        connectionLimit: 50,
        queueLimit: 0
    },

    dbProps: {
        retries: +DB_MAX_RETRIES,
        interval: +DB_RETRY_INTERVAL
    }
};

module.exports = { appConfig };
