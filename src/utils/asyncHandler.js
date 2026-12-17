// Catch asynchronous errors and forward them to Express
function asyncHandler(fn) {
    return function (req, res, next) {
        return Promise.resolve()
            .then(() => fn(req, res, next))
            .catch(next);
    };
}

module.exports = asyncHandler;