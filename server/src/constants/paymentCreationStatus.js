
const PAYMENT_CREATION_STATUS = Object.freeze({
  IDLE: "idle",
  CREATING: "creating",
  CREATED: "created",
  RECONCILIATION_REQUIRED: "reconciliation_required",
});

module.exports = PAYMENT_CREATION_STATUS;
