const {
    readExpenses,
    initializeStore
} = require("../src/core/store");

// Read and validate command-line arguments
function getMonth() {
    const args = process.argv.slice(2);

    if (
        args.length !== 2 ||
        args[0] !== "--month" ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(args[1])
    ) {
        throw new Error(
            "Usage: node scripts/report.js --month YYYY-MM"
        );
    }

    return args[1];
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

        categoryTotals[expense.category] =
            (categoryTotals[expense.category] || 0) + amountCents;
    }

    for (const category of Object.keys(categoryTotals)) {
        categoryTotals[category] /= 100;
    }

    // Find the three highest expenses
    const topExpenses = [...monthlyExpenses]
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 3);

    return {
        month,
        count: monthlyExpenses.length,
        total: totalCents / 100,
        categoryTotals,
        topExpenses
    };
}

// Display the monthly report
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

    console.log("\nTop 3 Expenses:");

    if (summary.topExpenses.length === 0) {
        console.log("No expenses found.");
    } else {
        summary.topExpenses.forEach((expense, index) => {
            console.log(
                `${index + 1}. ${expense.title} | ` +
                `${expense.amount.toFixed(2)} | ` +
                `${expense.category} | ${expense.date}`
            );
        });
    }

    console.log("==================================\n");
}

// Run the report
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