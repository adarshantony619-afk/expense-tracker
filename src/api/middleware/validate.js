const { validateExpense } = require("../../core/validators");
const ApiError = require("../../utils/ApiError");

// Validate incoming expense data
function validate(req, res, next) {
    // PATCH allows partial updates
    const partial = req.method === "PATCH";

    const errors = validateExpense(req.body, partial);

    // Reject invalid expense data
    if (errors.length > 0) {
        return next(new ApiError(
            400,
            "Validation failed",
            errors
        ));
    }

    // Continue to the controller
    next();
}

module.exports = validate;