
const fs = require("fs/promises");
const path = require("path");
const config = require("../config");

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
    const expenses = await readExpenses();

    expenses.push(expense);

    await writeExpenses(expenses);

    return expense;
}

// Update an existing expense
async function updateExpense(id, updatedData) {
    const expenses = await readExpenses();

    const index = expenses.findIndex(
        expense => expense.id === id
    );

    if (index === -1) {
        return null;
    }

    expenses[index] = {
        ...expenses[index],
        ...updatedData
    };

    await writeExpenses(expenses);

    return expenses[index];
}

// Delete an expense
async function deleteExpense(id) {
    const expenses = await readExpenses();

    const filteredExpenses = expenses.filter(
        expense => expense.id !== id
    );

    if (filteredExpenses.length === expenses.length) {
        return false;
    }

    await writeExpenses(filteredExpenses);

    return true;
}

module.exports = {
    readExpenses,
    writeExpenses,
    addExpense,
    updateExpense,
    deleteExpense
};