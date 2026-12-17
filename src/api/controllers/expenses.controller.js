const { Readable } = require("node:stream");
const { exportCSV, importCSV } = require("../../core/csv");
const { pipeline } = require("node:stream/promises");

const {
    readExpenses,
    addExpense,
    updateExpense,
    deleteExpense
} = require("../../core/store");

const ApiError = require("../../utils/ApiError");

// Get all expenses
async function getExpenses(req, res) {
    const expenses = await readExpenses();

    res.status(200).json(expenses);
}

// Get a single expense by ID
async function getExpenseById(req, res) {
    const expenses = await readExpenses();

    const expense = expenses.find(
        expense => expense.id === req.params.id
    );

    if (!expense) {
        throw new ApiError(404, "Expense not found");
    }

    res.status(200).json(expense);
}

// Create a new expense
async function createExpense(req, res) {
    const expense = await addExpense(req.body);

    res.status(201).json(expense);
}

// Update an existing expense
async function patchExpense(req, res) {
    const expense = await updateExpense(
        req.params.id,
        req.body
    );

    if (!expense) {
        throw new ApiError(404, "Expense not found");
    }

    res.status(200).json(expense);
}

// Delete an expense
async function removeExpense(req, res) {
    const deleted = await deleteExpense(req.params.id);

    if (!deleted) {
        throw new ApiError(404, "Expense not found");
    }

    res.status(204).end();
}

// Export expenses as a CSV file
async function exportExpenses(req, res) {
    const expenses = await readExpenses();

    res.setHeader("Content-Type", "text/csv; charset=utf-8");

    res.setHeader(
        "Content-Disposition",
        'attachment; filename="expenses.csv"'
    );

    await pipeline(exportCSV(expenses), res);
}

// Import expenses from CSV
async function importExpenses(req, res) {
    // Check content type
    if (!req.is("text/csv")) {
        throw new ApiError(415, "Content-Type must be text/csv");
    }

    // Check for empty CSV data
    if (typeof req.body !== "string" || !req.body.trim()) {
        throw new ApiError(400, "CSV file is empty");
    }

    // Convert CSV text into a readable stream
    const inputStream = Readable.from([req.body]);

    let result;

    try {
        result = await importCSV(inputStream);
    } catch (error) {
        if (
            error.message === "Invalid CSV header" ||
            error.message === "CSV file is empty"
        ) {
            throw new ApiError(400, error.message);
        }

        throw error;
    }

    res.status(200).json(result);
}

module.exports = {
    getExpenses,
    getExpenseById,
    createExpense,
    patchExpense,
    removeExpense,
    exportExpenses,
    importExpenses
};