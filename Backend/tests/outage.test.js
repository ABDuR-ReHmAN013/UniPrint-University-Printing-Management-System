import test from "node:test";
import assert from "node:assert/strict";
import { errorHandler } from "../src/utils/errors.js";
test("database failure returns an actionable error without exposing connection details", () => {
  const response = {
    status(status) {
      this.code = status;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
  errorHandler(
    Object.assign(
      new Error("Connection failed with private connection details"),
      { code: "ECONNREFUSED" },
    ),
    { method: "GET", path: "/api/health" },
    response,
  );
  assert.equal(response.code, 500);
  assert.deepEqual(response.body, {
    error: "Service temporarily unavailable. Please try again.",
  });
});
test("upload size limit maps to HTTP 413", () => {
  const response = {
    status(code) {
      this.code = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
  errorHandler(
    Object.assign(Error(), { code: "LIMIT_FILE_SIZE" }),
    {},
    response,
  );
  assert.equal(response.code, 413);
  assert.match(response.body.error, /20 MB/);
});
