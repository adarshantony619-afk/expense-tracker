const { readExpenses, initializeStore } = require("../src/core/store");

// Get the month from command-line arguments
function getMonth() {
    const args = process.argv.slice(2);
    const monthIndex = args.indexOf("--month");

    if (monthIndex === -1 || !args[monthIndex + 1]) {
        throw new Error("Usage: node scripts/report.js --month YYYY-MM");
    }

    const month = args[monthIndex + 1];

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
        throw new Error("Month must be in YYYY-MM format");
    }

    return month;
}
// Generate monthly expense summary
function generateSummary(expenses, month) {
    const monthlyExpenses = expenses.filter(
        expense => expense.date.startsWith(month + "-")
    );

    let totalCents = 0;
    const categoryTotals = {};

    for (const expense of monthlyExpenses) {
        const amountCents = Math.round(expense.amount * 100);

        totalCents += amountCents;

        if (!categoryTotals[expense.category]) {
            categoryTotals[expense.category] = 0;
        }

        categoryTotals[expense.category] += amountCents;
    }

    for (const category of Object.keys(categoryTotals)) {
        categoryTotals[category] /= 100;
    }

    return {
        month,
        count: monthlyExpenses.length,
        total: totalCents / 100,
        categoryTotals
    };
}
// Display the monthly expense report
function displayReport(summary) {
    console.log("\n===== MONTHLY EXPENSE REPORT =====");
    console.log(`Month: ${summary.month}`);
    console.log(`Total Expenses: ${summary.count}`);
    console.log(`Total Amount: ${summary.total.toFixed(2)}`);

    console.log("\nCategory Breakdown:");

    if (summary.count === 0) {
        console.log("No expenses found for this month.");
    } else {
        for (const [category, amount] of Object.entries(
            summary.categoryTotals
        )) {
            console.log(`${category}: ${amount.toFixed(2)}`);
        }
    }

    console.log("==================================\n");
}
// Main function to execute the report
async function main() {
    try {
        const month = getMonth();

        await initializeStore();

        const expenses = await readExpenses();

        const summary = generateSummary(expenses, month);

        displayReport(summary);
    } catch (error) {
        console.error("Error:", error.message);
        process.exitCode = 1;
    }
}

main();