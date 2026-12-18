const ApiError = require("../../utils/ApiError");

function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    let status = 500;
    let message = "Internal server error";
    let details = [];

    // Handle custom API errors
    if (err instanceof ApiError) {
        status = err.statusCode;
        message = err.message;
        details = Array.isArray(err.details) ? err.details : [];
    }

    // Handle invalid JSON
    else if (err.type === "entity.parse.failed") {
        status = 400;
        message = "Invalid JSON body";
        details = [
            {
                field: "body",
                message: "Request body must contain valid JSON"
            }
        ];
    }

    // Handle oversized request bodies
    else if (err.type === "entity.too.large") {
        status = 413;
        message = "Request body too large";
    }

    // Log unexpected errors without exposing stack traces
    else {
        console.error(err);
    }

    // Return a consistent error response
    return res.status(status).json({
        error: {
            status,
            message,
            details
        }
    });
}

module.exports = errorHandler;