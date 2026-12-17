const express = require("express");

const {
    getExpenses,
    getExpenseById,
    createExpense,
    patchExpense,
    removeExpense,
    exportExpenses,
    importExpenses
} = require("../controllers/expenses.controller");

const auth = require("../middleware/auth");
const validate = require("../middleware/validate");
const asyncHandler = require("../../utils/asyncHandler");

const router = express.Router();

// Protect all expense routes
router.use(auth);

// Export expenses as CSV
router.get("/export.csv", asyncHandler(exportExpenses));

// Import expenses from CSV
router.post(
    "/import",
    express.text({ type: "text/csv", limit: "1mb" }),
    asyncHandler(importExpenses)
);

// Get all expenses
router.get("/", asyncHandler(getExpenses));

// Get a single expense
router.get("/:id", asyncHandler(getExpenseById));

// Create a new expense
router.post("/", validate, asyncHandler(createExpense));

// Update an expense
router.patch("/:id", validate, asyncHandler(patchExpense));

// Delete an expense
router.delete("/:id", asyncHandler(removeExpense));

module.exports = router;