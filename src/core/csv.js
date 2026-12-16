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

async function importCSV(inputStream) {
    const rl = readline.createInterface({
        input: inputStream,
        crlfDelay: Infinity
    });

    let lineNumber = 0;
    let imported = 0;
    const errors = [];

    for await (const line of rl) {
        lineNumber++;

        // Validate the header row
        if (lineNumber === 1) {
            const header = line.replace(/^\uFEFF/, "").trim();

            if (header !== "title,amount,category,date,note") {
                throw new Error("Invalid CSV header");
            }

            continue;
        }

        // Skip empty lines
        if (!line.trim()) {
            continue;
        }

        let expense;

        try {
            const values = parseCSVLine(line);

            if (values.length !== 5) {
                throw new Error("Invalid number of columns");
            }

            expense = {
                title: values[0].trim(),
                amount: Number(values[1]),
                category: values[2].trim(),
                date: values[3].trim(),
                note: values[4]
            };

            const validationErrors = validateExpense(expense);

            if (validationErrors.length > 0) {
                errors.push({
                    line: lineNumber,
                    errors: validationErrors
                });

                continue;
            }
        } catch (error) {
            errors.push({
                line: lineNumber,
                message: error.message
            });

            continue;
        }

        await addExpense(expense);
        imported++;
    }

    // Reject empty CSV files
    if (lineNumber === 0) {
        throw new Error("CSV file is empty");
    }

    return {
        imported,
        errors
    };
}

module.exports = {
    exportCSV,
    parseCSVLine,
    importCSV
};