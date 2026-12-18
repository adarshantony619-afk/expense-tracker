const { exportCSV, importCSV } = require("../../core/csv");
const { pipeline } = require("node:stream/promises");

const {
    readExpenses,
    addExpense,
    updateExpense,
    deleteExpense
} = require("../../core/store");

const ApiError = require("../../utils/ApiError");

const categories = [
    "food",
    "travel",
    "bills",
    "shopping",
    "health",
    "other"
];

// Check whether a date is valid
function isValidDate(value) {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(value + "T00:00:00Z");

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

// Validate query parameters
function validateQuery(query) {
    const errors = [];

    function addError(field, message) {
        errors.push({ field, message });
    }

    const {
        category,
        from,
        to,
        min,
        max,
        q,
        sort,
        page,
        limit
    } = query;

    if (
        category !== undefined &&
        !categories.includes(category)
    ) {
        addError("category", "Invalid category");
    }

    if (from !== undefined && !isValidDate(from)) {
        addError("from", "From must be a valid YYYY-MM-DD date");
    }

    if (to !== undefined && !isValidDate(to)) {
        addError("to", "To must be a valid YYYY-MM-DD date");
    }

    if (
        isValidDate(from) &&
        isValidDate(to) &&
        from > to
    ) {
        addError("from", "From cannot be later than to");
    }

    function isValidAmount(value) {
        return (
            typeof value === "string" &&
            /^\d+(\.\d{1,2})?$/.test(value) &&
            Number.isFinite(Number(value))
        );
    }

    if (min !== undefined && !isValidAmount(min)) {
        addError("min", "Min must be a non-negative number");
    }

    if (max !== undefined && !isValidAmount(max)) {
        addError("max", "Max must be a non-negative number");
    }

    if (
        isValidAmount(min) &&
        isValidAmount(max) &&
        Number(min) > Number(max)
    ) {
        addError("min", "Min cannot be greater than max");
    }

    if (
        q !== undefined &&
        (typeof q !== "string" || !q.trim())
    ) {
        addError("q", "Search must be a non-empty string");
    }

    if (
        sort !== undefined &&
        !["date", "-amount"].includes(sort)
    ) {
        addError("sort", "Sort must be date or -amount");
    }

    function isPositiveInteger(value) {
        return (
            typeof value === "string" &&
            /^\d+$/.test(value) &&
            Number.isSafeInteger(Number(value)) &&
            Number(value) >= 1
        );
    }

    if (page !== undefined && !isPositiveInteger(page)) {
        addError("page", "Page must be a positive integer");
    }

    if (
        limit !== undefined &&
        (!isPositiveInteger(limit) || Number(limit) > 50)
    ) {
        addError("limit", "Limit must be between 1 and 50");
    }

    if (errors.length > 0) {
        throw new ApiError(400, "Invalid query parameters", errors);
    }
}

// Filter and sort expenses
function filterExpenses(expenses, query) {
    let result = [...expenses];

    if (query.category !== undefined) {
        result = result.filter(
            expense => expense.category === query.category
        );
    }

    if (query.from !== undefined) {
        result = result.filter(
            expense => expense.date >= query.from
        );
    }

    if (query.to !== undefined) {
        result = result.filter(
            expense => expense.date <= query.to
        );
    }

    if (query.min !== undefined) {
        result = result.filter(
            expense => expense.amount >= Number(query.min)
        );
    }

    if (query.max !== undefined) {
        result = result.filter(
            expense => expense.amount <= Number(query.max)
        );
    }

    if (query.q !== undefined) {
        const search = query.q.trim().toLowerCase();

        result = result.filter(
            expense => expense.title.toLowerCase().includes(search)
        );
    }

    if (query.sort === "date") {
        result.sort((a, b) => a.date.localeCompare(b.date));
    }

    if (query.sort === "-amount") {
        result.sort((a, b) => b.amount - a.amount);
    }

    return result;
}

// Validate expense ID
function validateId(id) {
    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (typeof id !== "string" || !uuidPattern.test(id)) {
        throw new ApiError(400, "Invalid expense ID", [
            {
                field: "id",
                message: "ID must be a valid UUID"
            }
        ]);
    }
}

// Get all expenses with filtering and pagination
async function getExpenses(req, res) {
    validateQuery(req.query);

    const expenses = await readExpenses();
    const filtered = filterExpenses(expenses, req.query);

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    const data = filtered.slice(start, start + limit);

    res.status(200).json({
        data,
        meta: {
            page,
            limit,
            total,
            totalPages
        }
    });
}

// Get a single expense by ID
async function getExpenseById(req, res) {
    validateId(req.params.id);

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
    validateId(req.params.id);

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
    validateId(req.params.id);

    const deleted = await deleteExpense(req.params.id);

    if (!deleted) {
        throw new ApiError(404, "Expense not found");
    }

    res.status(204).end();
}

// Export filtered expenses as a CSV file
async function exportExpenses(req, res) {
    validateQuery(req.query);

    const expenses = await readExpenses();
    const filtered = filterExpenses(expenses, req.query);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");

    res.setHeader(
        "Content-Disposition",
        'attachment; filename="expenses.csv"'
    );

    await pipeline(exportCSV(filtered), res);
}

// Import expenses directly from a CSV request stream
async function importExpenses(req, res) {
    if (!req.is("text/csv")) {
        throw new ApiError(400, "Content-Type must be text/csv");
    }

    const maxBytes = 1024 * 1024;

    if (Number(req.headers["content-length"]) > maxBytes) {
        throw new ApiError(413, "CSV file exceeds 1 MB");
    }

    let result;

    try {
        result = await importCSV(req, maxBytes);

    } catch (error) {
        if (error.code === "CSV_TOO_LARGE") {
            throw new ApiError(413, error.message);
        }

        if (
            error.message === "Invalid CSV header" ||
            error.message === "CSV file is empty"
        ) {
            throw new ApiError(400, error.message);
        }

        throw error;
    }

    if (result.imported === 0) {
        throw new ApiError(
            400,
            "CSV contains no valid rows",
            result.errors
        );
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