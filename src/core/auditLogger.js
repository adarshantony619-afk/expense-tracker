
const fs = require("node:fs/promises");
const path = require("node:path");
const { eventBus, EVENTS } = require("./events");

const logFile = path.join(__dirname, "../../logs/audit.log");

let logQueue = Promise.resolve();

function writeLog(action, expense) {
    const timestamp = new Date().toISOString();

    const logEntry =
        `${timestamp} ${action} ${expense.id} amount=${expense.amount}\n`;

    logQueue = logQueue.then(async () => {
        await fs.mkdir(path.dirname(logFile), { recursive: true });
        await fs.appendFile(logFile, logEntry, "utf-8");
    }).catch(error => {
        console.error("Audit log error:", error.message);
    });

    return logQueue;
}

eventBus.on(EVENTS.EXPENSE_CREATED, expense => {
    writeLog("CREATED", expense);
});

eventBus.on(EVENTS.EXPENSE_UPDATED, expense => {
    writeLog("UPDATED", expense);
});

eventBus.on(EVENTS.EXPENSE_DELETED, expense => {
    writeLog("DELETED", expense);
});

function waitForLogs() {
    return logQueue;
}

module.exports = { writeLog, waitForLogs };
