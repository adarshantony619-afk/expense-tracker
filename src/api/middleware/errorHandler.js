const ApiError = require("../../utils/ApiError");

// Centralized error-handling middleware
function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof ApiError) {
        const response = {
            error: err.message
        };

        if (err.details !== null) {
            response.details = err.details;
        }

        return res.status(err.statusCode).json(response);
    }

    // Handle invalid JSON requests
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            error: "Invalid JSON body"
        });
    }

    // Handle oversized request bodies
    if (err.type === "entity.too.large") {
        return res.status(413).json({
            error: "Request body too large"
        });
    }

    // Handle unexpected server errors
    console.error(err);

    return res.status(500).json({
        error: "Internal server error"
    });
}

module.exports = errorHandler;