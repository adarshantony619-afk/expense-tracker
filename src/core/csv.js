const { Readable } = require("node:stream");
const readline = require("node:readline");
const { validateExpense } = require("./validators");
const { addExpense } = require("./store");

// Escape special characters in CSV values
function escapeCSV(value) {
    const text = String(value ?? "");

    if (/[",\r\n]/.test(text)) {
        return '"' + text.replace(/"/g, '""') + '"';
    }

    return text;
}

// Export expenses using a stream
function exportCSV(expenses) {
    function* generateRows() {
        yield "id,title,amount,category,date,note,createdAt,updatedAt\n";

        for (const expense of expenses) {
            const row = [
                expense.id,
                expense.title,
                expense.amount,
                expense.category,
                expense.date,
                expense.note,
                expense.createdAt,
                expense.updatedAt
            ];

            yield row.map(escapeCSV).join(",") + "\n";
        }
    }

    return Readable.from(generateRows());
}

// Parse a single CSV line
function parseCSVLine(line) {
    const values = [];
    let current = "";
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
            if (insideQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                insideQuotes = !insideQuotes;
            }
        } else if (char === "," && !insideQuotes) {
            values.push(current);
            current = "";
        } else {
            current += char;
        }
    }

    if (insideQuotes) {
        throw new Error("Unclosed quotation mark");
    }

    values.push(current);

    return values;
}

// Import expenses using a stream
async function importCSV(inputStream, maxBytes = 1024 * 1024) {
    let bytes = 0;
    let tooLarge = false;
    let invalidHeader = false;
    let lineNumber = 0;

    const errors = [];
    const validExpenses = [];

    // Measure incoming bytes
    function countBytes(chunk) {
        bytes += Buffer.byteLength(chunk);

        if (bytes > maxBytes) {
            tooLarge = true;
        }
    }

    inputStream.on("data", countBytes);

    const rl = readline.createInterface({
        input: inputStream,
        crlfDelay: Infinity
    });

    try {
        for await (const line of rl) {
            lineNumber++;

            // Skip processing if the upload exceeds the limit
            if (tooLarge) {
                continue;
            }

            // Validate the header row
            if (lineNumber === 1) {
                const header = line.replace(/^\uFEFF/, "").trim();

                if (header !== "title,amount,category,date,note") {
                    invalidHeader = true;
                }

                continue;
            }

            // Skip empty lines or invalid CSV files
            if (invalidHeader || !line.trim()) {
                continue;
            }

            try {
                const values = parseCSVLine(line);

                if (values.length !== 5) {
                    throw new Error("Invalid number of columns");
                }

                const expense = {
                    title: values[0].trim(),
                    amount: Number(values[1]),
                    category: values[2].trim(),
                    date: values[3].trim(),
                    note: values[4]
                };

                // Validate each expense
                const validationErrors = validateExpense(expense);

                if (validationErrors.length > 0) {
                    errors.push({
                        line: lineNumber,
                        message: validationErrors
                            .map(error => `${error.field}: ${error.message}`)
                            .join("; ")
                    });

                    continue;
                }

                // Keep valid expenses for saving
                validExpenses.push(expense);

            } catch (error) {
                errors.push({
                    line: lineNumber,
                    message: error.message
                });
            }
        }
    } finally {
        inputStream.removeListener("data", countBytes);
        rl.close();
    }

    // Reject oversized CSV files
    if (tooLarge) {
        const error = new Error("CSV file exceeds 1 MB");
        error.code = "CSV_TOO_LARGE";
        throw error;
    }

    // Reject empty CSV files
    if (lineNumber === 0) {
        throw new Error("CSV file is empty");
    }

    // Reject incorrect headers
    if (invalidHeader) {
        throw new Error("Invalid CSV header");
    }

    // Save valid expenses after verifying the upload
    let imported = 0;

    for (const expense of validExpenses) {
        await addExpense(expense);
        imported++;
    }

    // Return import results
    return {
        imported,
        failed: errors.length,
        errors
    };
}

module.exports = {
    exportCSV,
    parseCSVLine,
    importCSV
};