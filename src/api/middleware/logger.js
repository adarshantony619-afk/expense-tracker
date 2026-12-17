// Log incoming HTTP requests and response times
function logger(req, res, next) {
    const start = process.hrtime.bigint();

    res.on("finish", () => {
        const end = process.hrtime.bigint();

        const duration = Number(end - start) / 1000000;

        console.log(
            `${req.method} ${req.originalUrl} ${res.statusCode} ${duration.toFixed(2)}ms`
        );
    });

    next();
}

module.exports = logger;