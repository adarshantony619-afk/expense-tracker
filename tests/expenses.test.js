const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

// Create an isolated temporary data directory
const tempDir = fs.mkdtempSync(
    path.join(os.tmpdir(), "expense-tracker-test-")
);

// Set test configuration before importing the application
process.env.DATA_FILE = path.join(tempDir, "expenses.json");
process.env.API_KEY = "automated-test-key";

const app = require("../src/api/app");

const {
    initializeStore,
    readExpenses,
    waitForWrites
} = require("../src/core/store");

const api = request(app);
const base = "/api/v1";

const validExpense = {
    title: "Test Lunch",
    amount: 150.50,
    category: "food",
    date: "2025-01-10",
    note: "Automated test"
};

const csvHeader = "title,amount,category,date,note\n";

// Helper for authenticated requests
function authorized(method, route) {
    return api[method](base + route)
        .set("x-api-key", process.env.API_KEY);
}

// Helper for CSV imports
function importCSV(content) {
    return authorized("post", "/expenses/import")
        .set("Content-Type", "text/csv")
        .send(content);
}

// Prepare isolated test data
before(async () => {
    await initializeStore();

    // Add predictable expenses for summary and filter tests
    const fixtures = [
        {
            title: "January Lunch",
            amount: 100.25,
            category: "food",
            date: "2025-01-05"
        },
        {
            title: "January Dinner",
            amount: 200.75,
            category: "food",
            date: "2025-01-15"
        },
        {
            title: "January Bus",
            amount: 319,
            category: "travel",
            date: "2025-01-20"
        }
    ];

    for (const expense of fixtures) {
        await authorized("post", "/expenses")
            .send(expense)
            .expect(201);
    }
});

// Remove temporary data after testing
after(async () => {
    await waitForWrites();

    fs.rmSync(tempDir, {
        recursive: true,
        force: true
    });
});

// 1. Create a valid expense
test("Create a valid expense", async () => {
    const response = await authorized("post", "/expenses")
        .send({
            ...validExpense,
            title: "  Test Lunch  ",
            date: "2025-02-10"
        })
        .expect(201);

    assert.equal(response.body.title, "Test Lunch");
    assert.equal(response.body.amount, 150.50);
    assert.ok(response.body.id);
    assert.ok(response.body.createdAt);
    assert.ok(response.body.updatedAt);
});

// 2. Reject missing required fields
test("Reject missing required fields", async () => {
    const response = await authorized("post", "/expenses")
        .send({})
        .expect(400);

    assert.equal(response.body.error.status, 400);

    assert.ok(
        response.body.error.details.some(
            error => error.field === "title"
        )
    );
});

// 3. Reject negative amounts
test("Reject negative amounts", async () => {
    const response = await authorized("post", "/expenses")
        .send({ ...validExpense, amount: -100 })
        .expect(400);

    assert.ok(
        response.body.error.details.some(
            error => error.field === "amount"
        )
    );
});

// 4. Reject invalid categories
test("Reject invalid categories", async () => {
    const response = await authorized("post", "/expenses")
        .send({ ...validExpense, category: "invalid" })
        .expect(400);

    assert.ok(
        response.body.error.details.some(
            error => error.field === "category"
        )
    );
});

// 5. Reject impossible dates
test("Reject impossible dates", async () => {
    const response = await authorized("post", "/expenses")
        .send({ ...validExpense, date: "2025-02-30" })
        .expect(400);

    assert.ok(
        response.body.error.details.some(
            error => error.field === "date"
        )
    );
});

// 6. Import valid CSV rows
test("Import valid CSV rows", async () => {
    const response = await importCSV(
        csvHeader +
        "CSV Lunch,100,food,2025-03-01,Lunch\n" +
        "CSV Bus,50,travel,2025-03-02,Travel\n"
    ).expect(200);

    assert.equal(response.body.imported, 2);
    assert.equal(response.body.failed, 0);
    assert.deepEqual(response.body.errors, []);
});

// 7. Import mixed valid and invalid CSV rows
test("Import mixed valid and invalid CSV rows", async () => {
    const response = await importCSV(
        csvHeader +
        "Valid Lunch,100,food,2025-03-03,Lunch\n" +
        "Invalid Coffee,-50,food,2025-03-04,Coffee\n" +
        "Valid Bus,75,travel,2025-03-05,Travel\n"
    ).expect(200);

    assert.equal(response.body.imported, 2);
    assert.equal(response.body.failed, 1);
    assert.equal(response.body.errors[0].line, 3);
    assert.equal(
        typeof response.body.errors[0].message,
        "string"
    );
});

// 8. Reject CSV containing only invalid rows
test("Reject CSV containing only invalid rows", async () => {
    const response = await importCSV(
        csvHeader +
        "Invalid Expense,-100,food,2025-03-06,Invalid\n"
    ).expect(400);

    assert.equal(response.body.error.status, 400);
    assert.equal(response.body.error.details[0].line, 2);
});

// 9. Reject incorrect CSV content type
test("Reject incorrect CSV content type", async () => {
    await authorized("post", "/expenses/import")
        .set("Content-Type", "text/plain")
        .send("Invalid content type")
        .expect(400);
});

// 10. Reject invalid CSV headers
test("Reject invalid CSV headers", async () => {
    await importCSV(
        "name,price,type\nLunch,100,food\n"
    ).expect(400);
});

// 11. Reject CSV uploads larger than 1 MB
test("Reject oversized CSV uploads", async () => {
    const beforeCount = (await readExpenses()).length;

    const content =
        csvHeader +
        "Valid Lunch,100,food,2025-03-07,Lunch\n" +
        "x".repeat(1024 * 1024);

    await importCSV(content).expect(413);

    const afterCount = (await readExpenses()).length;

    assert.equal(afterCount, beforeCount);
});

// 12. Verify monthly total and count
test("Calculate correct monthly total and count", async () => {
    const response = await authorized(
        "get",
        "/summary?month=2025-01"
    ).expect(200);

    assert.equal(response.body.total, 620);
    assert.equal(response.body.count, 3);
});

// 13. Verify category totals
test("Calculate correct category totals", async () => {
    const response = await authorized(
        "get",
        "/summary?month=2025-01"
    ).expect(200);

    assert.deepEqual(response.body.byCategory, {
        food: 301,
        travel: 319
    });
});

// 14. Verify daily average
test("Calculate correct daily average", async () => {
    const response = await authorized(
        "get",
        "/summary?month=2025-01"
    ).expect(200);

    assert.equal(response.body.dailyAverage, 20);
});

// 15. Verify empty monthly summary
test("Return zero totals for an empty month", async () => {
    const response = await authorized(
        "get",
        "/summary?month=2020-01"
    ).expect(200);

    assert.equal(response.body.total, 0);
    assert.equal(response.body.count, 0);
    assert.equal(response.body.dailyAverage, 0);
    assert.deepEqual(response.body.byCategory, {});
});

// 16. Filter by category
test("Filter expenses by category", async () => {
    const response = await authorized(
        "get",
        "/expenses?category=food&limit=50"
    ).expect(200);

    assert.ok(response.body.data.length > 0);

    assert.ok(
        response.body.data.every(
            expense => expense.category === "food"
        )
    );
});

// 17. Filter by date range
test("Filter expenses by date range", async () => {
    const response = await authorized(
        "get",
        "/expenses?from=2025-01-01&to=2025-01-31"
    ).expect(200);

    assert.equal(response.body.meta.total, 3);

    assert.ok(
        response.body.data.every(
            expense =>
                expense.date >= "2025-01-01" &&
                expense.date <= "2025-01-31"
        )
    );
});

// 18. Filter by amount range
test("Filter expenses by amount range", async () => {
    const response = await authorized(
        "get",
        "/expenses?min=100&max=300&limit=50"
    ).expect(200);

    assert.ok(response.body.data.length > 0);

    assert.ok(
        response.body.data.every(
            expense =>
                expense.amount >= 100 &&
                expense.amount <= 300
        )
    );
});

// 19. Search titles without case sensitivity
test("Search expense titles", async () => {
    const response = await authorized(
        "get",
        "/expenses?q=JANUARY"
    ).expect(200);

    assert.equal(response.body.meta.total, 3);

    assert.ok(
        response.body.data.every(
            expense =>
                expense.title.toLowerCase().includes("january")
        )
    );
});

// 20. Sort by descending amount
test("Sort expenses by descending amount", async () => {
    const response = await authorized(
        "get",
        "/expenses?sort=-amount&limit=50"
    ).expect(200);

    const amounts = response.body.data.map(
        expense => expense.amount
    );

    assert.deepEqual(
        amounts,
        [...amounts].sort((a, b) => b - a)
    );
});

// 21. Verify pagination
test("Paginate expense results correctly", async () => {
    const response = await authorized(
        "get",
        "/expenses?page=2&limit=2"
    ).expect(200);

    assert.equal(response.body.data.length, 2);
    assert.equal(response.body.meta.page, 2);
    assert.equal(response.body.meta.limit, 2);

    assert.equal(
        response.body.meta.total,
        (await readExpenses()).length
    );

    assert.equal(
        response.body.meta.totalPages,
        Math.ceil(response.body.meta.total / 2)
    );
});

// 22. Reject invalid query parameters
test("Reject invalid query parameters", async () => {
    const queries = [
        "page=0",
        "limit=51",
        "category=invalid",
        "sort=invalid",
        "min=-10",
        "from=2025-02-30",
        "min=500&max=100"
    ];

    for (const query of queries) {
        const response = await authorized(
            "get",
            "/expenses?" + query
        ).expect(400);

        assert.equal(response.body.error.status, 400);
        assert.ok(response.body.error.details.length > 0);
    }
});

// 23. Reject invalid summary month
test("Reject invalid summary month", async () => {
    const response = await authorized(
        "get",
        "/summary?month=2025-13"
    ).expect(400);

    assert.ok(
        response.body.error.details.some(
            error => error.field === "month"
        )
    );
});

// 24. Verify public health endpoint
test("Health endpoint works without authentication", async () => {
    const response = await api
        .get(base + "/health")
        .expect(200);

    assert.equal(response.body.status, "ok");
    assert.equal(typeof response.body.uptime, "number");
    assert.equal(typeof response.body.memoryMB, "number");
    assert.ok(response.body.memoryMB > 0);
});

// 25. Export filtered CSV without pagination
test("Export filtered expenses as CSV", async () => {
    const response = await authorized(
        "get",
        "/expenses/export.csv?category=food&from=2025-01-01&to=2025-01-31&limit=1"
    ).expect(200);

    assert.match(
        response.headers["content-type"],
        /text\/csv/
    );

    assert.match(
        response.headers["content-disposition"],
        /attachment/
    );

    assert.ok(response.text.includes("January Lunch"));
    assert.ok(response.text.includes("January Dinner"));
    assert.ok(!response.text.includes("January Bus"));

    const lines = response.text.trim().split(/\r?\n/);

    assert.equal(lines.length, 3);
});
