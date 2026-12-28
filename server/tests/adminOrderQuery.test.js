const test = require("node:test");
const assert = require("node:assert/strict");

const {
  parseAdminOrderQuery,
  makeSearchRegex,
  buildAdminOrderFilter,
} = require("../src/utils/adminOrderQuery");

test("Defaults to 20 orders and newest-first sorting", () => {
  const result = parseAdminOrderQuery();

  assert.equal(result.value.page, 1);
  assert.equal(result.value.limit, 20);
  assert.equal(result.value.sort, "newest");
});

test("Accepts pagination and combined filters", () => {
  const result = parseAdminOrderQuery({
    page: "2",
    limit: "5",
    status: "Pending",
    paymentStatus: "Paid",
    largeOrder: "yes",
    sort: "oldest",
    search: " ORD-000020 ",
  });

  assert.equal(result.error, undefined);
  assert.equal(result.value.page, 2);
  assert.equal(result.value.search, "ORD-000020");
});

const invalidCases = [
  ["Rejects negative page", { page: "-1" }],
  ["Rejects excessive page size", { limit: "1000" }],
  ["Rejects invalid order status", { status: "Unknown" }],
  ["Rejects invalid payment status", { paymentStatus: "Unknown" }],
  ["Rejects invalid large order filter", { largeOrder: "invalid" }],
  ["Rejects invalid sorting direction", { sort: "invalid" }],
  ["Rejects object search input", { search: { $ne: null } }],
  ["Rejects excessively long search", { search: "a".repeat(81) }],
];

for (const [name, query] of invalidCases) {
  test(name, () => {
    assert.ok(parseAdminOrderQuery(query).error);
  });
}

test("Treats regex metacharacters as literal search characters", () => {
  const regex = makeSearchRegex(".*");

  assert.equal(regex.test("arbitrary text"), false);
  assert.equal(regex.test("literal .* value"), true);
});

test("Combines status, payment and large order filters", () => {
  const options = parseAdminOrderQuery({
    status: "Pending",
    paymentStatus: "Paid",
    largeOrder: "yes",
  }).value;

  const filter = buildAdminOrderFilter(options);

  assert.equal(filter.status, "Pending");
  assert.equal(filter.paymentStatus, "Paid");
  assert.equal(filter["items.isLargeOrder"], true);
});
