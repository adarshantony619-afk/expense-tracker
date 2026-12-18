const express = require("express");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const logger = require("./middleware/logger");
const expensesRoutes = require("./routes/expenses.routes");
const summaryRoutes = require("./routes/summary.routes");

// Create Express application
const app = express();

// Log incoming HTTP requests
app.use(logger);

// Parse incoming JSON requests
app.use(express.json());

// Health check endpoint
app.get("/api/v1/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        uptime: process.uptime(),
        memoryMB: Number(
            (process.memoryUsage().rss / 1024 / 1024).toFixed(2)
        )
    });
});

// Register expense routes
app.use("/api/v1/expenses", expensesRoutes);

// Register summary routes
app.use("/api/v1/summary", summaryRoutes);

// Handle unknown routes
app.use(notFound);

// Centralized error handling
app.use(errorHandler);

// Export the Express application
module.exports = app;