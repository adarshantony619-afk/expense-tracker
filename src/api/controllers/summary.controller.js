const { readExpenses } = require("../../core/store");
const ApiError = require("../../utils/ApiError");

// Generate monthly expense summary
async function getSummary(req, res) {
    const { month } = req.query;

    // Validate month format
    if (
        typeof month !== "string" ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ) {
        throw new ApiError(400, "Month must be in YYYY-MM format");
    }

    // Read all expenses
    const expenses = await readExpenses();

    // Filter expenses by month
    const monthlyExpenses = expenses.filter(
        expense => expense.date.startsWith(month)
    );

    let total = 0;
    const byCategory = {};

    // Calculate total and category-wise expenses
    for (const expense of monthlyExpenses) {
        const cents = Math.round(expense.amount * 100);

        total += cents;

        byCategory[expense.category] =
            (byCategory[expense.category] || 0) + cents;
    }

    // Convert category totals back to decimal amounts
    for (const category of Object.keys(byCategory)) {
        byCategory[category] /= 100;
    }

    // Return summary response
    res.status(200).json({
        month,
        total: total / 100,
        count: monthlyExpenses.length,
        byCategory
    });
}

module.exports = { getSummary };