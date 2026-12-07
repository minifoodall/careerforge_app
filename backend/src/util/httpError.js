"use strict";
/** Error with an HTTP status; the server's error handler sends err.message for status < 500. */
module.exports = (status, message) => Object.assign(new Error(message), { status });
