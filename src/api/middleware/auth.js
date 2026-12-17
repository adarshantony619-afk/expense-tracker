const config = require("../../config");
const ApiError = require("../../utils/ApiError");

// Authenticate requests using an API key
function auth(req, res, next) {
    const apiKey = req.get("x-api-key");

    // Check if the API key is missing
    if (!apiKey) {
        return next(new ApiError(401, "API key is required"));
    }

    // Check if the API key is incorrect
    if (apiKey !== config.apiKey) {
        return next(new ApiError(403, "Invalid API key"));
    }

    // Allow authenticated requests
    next();
}

module.exports = auth;