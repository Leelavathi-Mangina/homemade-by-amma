const ORDER_STATUS = require("../constants/orderStatus");
const PAYMENT_STATUS = require("../constants/paymentStatus");

function parseAdminOrderQuery(input = {}) {
  const page = input.page ?? "1";
  const limit = input.limit ?? "20";
  const status = input.status ?? "";
  const paymentStatus = input.paymentStatus ?? "";
  const largeOrder = input.largeOrder ?? "";
  const sort = input.sort ?? "newest";

  if (
    typeof page !== "string" ||
    !/^[1-9]\d{0,4}$/.test(page) ||
    Number(page) > 10000
  ) {
    return { error: "Invalid page number" };
  }

  if (!["5", "10", "20", "50"].includes(limit)) {
    return { error: "Invalid page size" };
  }

  if (
    status !== "" &&
    !Object.values(ORDER_STATUS).includes(status)
  ) {
    return { error: "Invalid order status" };
  }

  if (
    paymentStatus !== "" &&
    !Object.values(PAYMENT_STATUS).includes(paymentStatus)
  ) {
    return { error: "Invalid payment status" };
  }

  if (!["", "yes", "no"].includes(largeOrder)) {
    return { error: "Invalid large order filter" };
  }

  if (!["newest", "oldest"].includes(sort)) {
    return { error: "Invalid sorting option" };
  }

  if (
    input.search !== undefined &&
    typeof input.search !== "string"
  ) {
    return { error: "Invalid search value" };
  }

  const search = (input.search || "").trim();

  if (search.length > 80 || search.length === 1) {
    return {
      error: "Search must contain 2 to 80 characters",
    };
  }

  return {
    value: {
      page: Number(page),
      limit: Number(limit),
      status,
      paymentStatus,
      largeOrder,
      sort,
      search,
    },
  };
}

function makeSearchRegex(search) {
  const escaped = search.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  return new RegExp(escaped, "i");
}

function buildAdminOrderFilter(options, customerIds = []) {
  const filter = {};

  if (options.status) {
    filter.status = options.status;
  }

  if (options.paymentStatus) {
    filter.paymentStatus = options.paymentStatus;
  }

  if (options.largeOrder === "yes") {
    filter["items.isLargeOrder"] = true;
  }

  if (options.largeOrder === "no") {
    filter["items.isLargeOrder"] = { $ne: true };
  }

  if (options.search) {
    const regex = makeSearchRegex(options.search);

    filter.$or = [
      { orderId: regex },
      { "deliveryAddress.fullName": regex },
      { phone: regex },
      { user: { $in: customerIds } },
    ];
  }

  return filter;
}

module.exports = {
  parseAdminOrderQuery,
  makeSearchRegex,
  buildAdminOrderFilter,
};
