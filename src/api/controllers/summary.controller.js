const { readExpenses } = require("../../core/store");
const ApiError = require("../../utils/ApiError");

async function getSummary(req, res) {
    const { month } = req.query;

    // Validate month
    if (
        typeof month !== "string" ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ) {
        throw new ApiError(400, "Invalid month", [
            {
                field: "month",
                message: "Month must be in YYYY-MM format"
            }
        ]);
    }

    const expenses = await readExpenses();

    // Filter expenses for the requested month
    const monthlyExpenses = expenses.filter(
        expense => expense.date.startsWith(month + "-")
    );

    let totalCents = 0;
    const byCategory = {};

    // Calculate totals using cents to avoid floating-point errors
    for (const expense of monthlyExpenses) {
        const cents = Math.round(expense.amount * 100);

        totalCents += cents;

        byCategory[expense.category] =
            (byCategory[expense.category] || 0) + cents;
    }

    // Convert category totals back to rupees
    for (const category of Object.keys(byCategory)) {
        byCategory[category] /= 100;
    }

    // Calculate the number of calendar days in the month
    const [year, monthNumber] = month.split("-").map(Number);

    const daysInMonth = new Date(
        Date.UTC(year, monthNumber, 0)
    ).getUTCDate();

    const total = totalCents / 100;

    // Calculate daily average rounded to two decimal places
    const dailyAverage =
        Math.round(totalCents / daysInMonth) / 100;

    res.status(200).json({
        month,
        total,
        count: monthlyExpenses.length,
        byCategory,
        dailyAverage
    });
}

module.exports = { getSummary };