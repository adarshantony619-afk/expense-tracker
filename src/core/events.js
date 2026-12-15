
const EventEmitter = require("node:events");

const eventBus = new EventEmitter();

const EVENTS = {
    EXPENSE_CREATED: "expense:created",
    EXPENSE_UPDATED: "expense:updated",
    EXPENSE_DELETED: "expense:deleted"
};

module.exports = {
    eventBus,
    EVENTS
};
