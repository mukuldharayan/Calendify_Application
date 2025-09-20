const { createPool, format } = require('mysql2/promise');
const { appConfig } = require('./appConfig');

const {
    dbConfig,
    dbProps: { retries, interval }
} = appConfig;

const maxRetries = +retries || 3;      
const retryInterval = +interval || 1000; 
let pool;    
let readpool;  
const createDatabasePool = async () => {
    let attempts = 0;
    while (attempts < maxRetries) {
        try {
            pool = createPool(dbConfig);
            readpool = createPool(dbConfig);
            console.log("DATABASE WRITE AND READ POOLS CREATED AND EXPORTED");
            return;
        } catch (err) {
            attempts += 1;
            console.error(`DATABASE CONNECTION FAILED. Retry ${attempts}/${maxRetries}. Error: ${err.message}`);
            if (attempts >= maxRetries) {
                console.error("Maximum retries reached. Could not connect to the database.");
                process.exit(1);
            }
            await new Promise(resolve => setTimeout(resolve, retryInterval));
        }
    }
};


const read = async (query, params = [], attempts = 0) => {
    if (!readpool) throw new Error('Read Database pool is not initialized');
    const connection = await readpool.getConnection();
    try {
        const finalQuery = format(query, params);
        const [results] = await connection.query(finalQuery);
        connection.release();
        return results;
    } catch (err) {
        console.error(`Read Query failed. Retry ${attempts}/${maxRetries}. Error: ${err.message}`);
        connection.destroy();
        if (attempts >= maxRetries) throw err;
        await new Promise(resolve => setTimeout(resolve, retryInterval));
        return read(query, params, attempts + 1);
    }
};

const write = async (query, params = [], attempts = 0) => {
    if (!pool) throw new Error('Write Database pool is not initialized');
    const connection = await pool.getConnection();
    try {
        const undefinedIndex = params.findIndex(e => e === undefined);
        if (undefinedIndex !== -1) {
            console.error(`Undefined parameter at index ${undefinedIndex} in query:`, query, params);
        }
        const finalQuery = format(query, params);
        const [results] = await connection.query(finalQuery);
        connection.release();
        return results;
    } catch (err) {
        console.error(`Write Query failed. Retry ${attempts}/${maxRetries}. Error: ${err.message}`);
        connection.destroy();
        if (attempts >= maxRetries) throw err;
        await new Promise(resolve => setTimeout(resolve, retryInterval));
        return write(query, params, attempts + 1);
    }
};


const checkDatabaseConnection = async () => {
    if (!pool || !readpool) {
        await createDatabasePool();
    }
    console.log("DATABASE CONNECTION CHECK PASSED");
};

// Exports
module.exports = {
    createDatabasePool,
    checkDatabaseConnection,
    read,
    write
};
