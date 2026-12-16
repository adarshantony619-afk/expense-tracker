const http = require("node:http");
const config = require("./config");

const {
    initializeStore,
    waitForWrites
} = require("./core/store");

const {
    waitForLogs
} = require("./core/auditLogger");

// Gracefully shut down the server
let isShuttingDown = false;

async function shutdown(server, signal) {
    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;

    console.log(`\n${signal} received. Shutting down...`);

    try {
        await new Promise((resolve, reject) => {
            server.close(error => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });

        await waitForWrites();
        console.log("Pending file writes completed.");

        await waitForLogs();
        console.log("Pending audit logs completed.");

        console.log("Server stopped safely.");
        process.exitCode = 0;

    } catch (error) {
        console.error("Shutdown failed:", error.message);
        process.exitCode = 1;
    }
}

// Initialize and start the server
async function startServer() {
    try {
        await initializeStore();

        const server = http.createServer((req, res) => {
            res.writeHead(200, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                message: "Expense Tracker server is running"
            }));
        });

        server.listen(config.port, () => {
            console.log(`Server running on port ${config.port}`);
        });

        process.on("SIGINT", () => shutdown(server, "SIGINT"));
        process.on("SIGTERM", () => shutdown(server, "SIGTERM"));

    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exitCode = 1;
    }
}

startServer();