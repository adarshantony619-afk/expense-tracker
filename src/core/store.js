
const fs = require("fs/promises");
const path = require("path");
const config = require("../config");
const { eventBus, EVENTS } = require("./events");
const { randomUUID } = require("node:crypto");

// Write queue
let writeQueue = Promise.resolve();

function enqueueWrite(operation) {
    const result = writeQueue.then(operation);

    writeQueue = result.catch(() => {});

    return result;
}

// Wait for pending writes
function waitForWrites() {
    return writeQueue;
}

// Read expenses from JSON file
async function readExpenses() {
    try {
        const data = await fs.readFile(config.dataFile, "utf-8");
        return JSON.parse(data);
    } catch (error) {
        if (error.code === "ENOENT") {
            return [];
        }
        throw error;
    }
}

// Write expenses using atomic write
async function writeExpenses(expenses) {
    const directory = path.dirname(config.dataFile);

    await fs.mkdir(directory, { recursive: true });

    const tempFile = config.dataFile + ".tmp";

    await fs.writeFile(
        tempFile,
        JSON.stringify(expenses, null, 2),
        "utf-8"
    );

    await fs.rename(tempFile, config.dataFile);
}

// Add a new expense
async function addExpense(expense) {
    return enqueueWrite(async () => {
        const expenses = await readExpenses();

        const timestamp = new Date().toISOString();

        const newExpense = {
            ...expense,
            id: randomUUID(),
            createdAt: timestamp,
            updatedAt: timestamp
        };

        expenses.push(newExpense);

        await writeExpenses(expenses);

        eventBus.emit(EVENTS.EXPENSE_CREATED, newExpense);

        return newExpense;
    });
}


// Update an existing expense

async function updateExpense(id, updatedData) {
    return enqueueWrite(async () => {
        const expenses = await readExpenses();

        const index = expenses.findIndex(
            expense => expense.id === id
        );

        if (index === -1) {
            return null;
        }

        expenses[index] = {
            ...expenses[index],
            ...updatedData,
            id: expenses[index].id,
            createdAt: expenses[index].createdAt,
            updatedAt: new Date().toISOString()
        };

        await writeExpenses(expenses);

        eventBus.emit(
            EVENTS.EXPENSE_UPDATED,
            expenses[index]
        );

        return expenses[index];
    });
}


// Delete an expense
async function deleteExpense(id) {
    return enqueueWrite(async () => {
        const expenses = await readExpenses();

        const expense = expenses.find(
            expense => expense.id === id
        );

        if (!expense) {
            return false;
        }

        const filteredExpenses = expenses.filter(
            expense => expense.id !== id
        );

        await writeExpenses(filteredExpenses);

        eventBus.emit(EVENTS.EXPENSE_DELETED, expense);

        return true;
    });
}

module.exports = {
    readExpenses,
    writeExpenses,
    addExpense,
    updateExpense,
    deleteExpense,
    waitForWrites
};
