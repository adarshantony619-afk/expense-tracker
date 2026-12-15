
const fs = require("fs/promises");
const path = require("path");
const config = require("../config");
const { eventBus, EVENTS } = require("./events");
const { randomUUID } = require("node:crypto");
const { validateExpense } = require("./validators");

function checkExpense(expense, partial = false) {
    const errors = validateExpense(expense, partial);

    if (errors.length > 0) {
        const error = new Error("Expense validation failed");
        error.code = "VALIDATION_ERROR";
        error.details = errors;

        throw error;
    }
}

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
        const data = await fs.readFile(
            config.dataFile,
            "utf-8"
        );

        const expenses = JSON.parse(data);

        if (!Array.isArray(expenses)) {
            throw new Error("Expense data must be an array");
        }

        return expenses;

    } catch (error) {
        if (error.code === "ENOENT") {
            return [];
        }

        throw new Error(
            `Failed to read expenses file: ${error.message}`
        );
    }
}

async function initializeStore() {
    return enqueueWrite(async () => {
        try {
            await fs.access(config.dataFile);
        } catch (error) {
            if (error.code !== "ENOENT") {
                throw error;
            }

            const seedExpenses = [
                { title: "Breakfast", amount: 80, category: "food", date: "2026-10-05" },
                { title: "Bus ticket", amount: 50, category: "travel", date: "2026-10-10" },
                { title: "Electricity bill", amount: 850, category: "bills", date: "2026-10-15" },
                { title: "Shoes", amount: 1200, category: "shopping", date: "2026-11-02" },
                { title: "Lunch", amount: 150, category: "food", date: "2026-11-08" },
                { title: "Medicine", amount: 350, category: "health", date: "2026-11-12" },
                { title: "Internet bill", amount: 599, category: "bills", date: "2026-11-20" },
                { title: "Train ticket", amount: 450, category: "travel", date: "2026-12-01" },
                { title: "Groceries", amount: 750, category: "food", date: "2026-12-05" },
                { title: "Stationery", amount: 200, category: "other", date: "2026-12-10" }
            ];

            const timestamp = new Date().toISOString();

            const expenses = seedExpenses.map(expense => ({
                ...expense,
                id: randomUUID(),
                createdAt: timestamp,
                updatedAt: timestamp
            }));

            await writeExpenses(expenses);

            console.log("Seed data created successfully");
            return;
        }

        await readExpenses();
    });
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
        checkExpense(expense);

        const expenses = await readExpenses();

        const timestamp = new Date().toISOString();

        const newExpense = {
            ...expense,
            title: expense.title.trim(),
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
        checkExpense(updatedData, true);

        const expenses = await readExpenses();

        const index = expenses.findIndex(
            expense => expense.id === id
        );

        if (index === -1) {
            return null;
        }

        if (Object.hasOwn(updatedData, "title")) {
            updatedData = {
                ...updatedData,
                title: updatedData.title.trim()
            };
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
    waitForWrites,
    initializeStore
};
