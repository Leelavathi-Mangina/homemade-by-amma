const mongoose = require("mongoose");

const ORDER_STATUS = require("../constants/orderStatus");
const PAYMENT_STATUS = require("../constants/paymentStatus");
const REFUND_STATUS = require("../constants/refundStatus");
const PAYMENT_CREATION_STATUS = require("../constants/paymentCreationStatus");

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },

        productName: {
          type: String,
          required: true,
          trim: true,
        },

        unit: {
          type: String,
          required: true,
          trim: true,
        },

        quantity: {
          type: Number,
          required: true,
          min: 0.25,
        },

        price: {
          type: Number,
          required: true,
          min: 1,
        },

        isLargeOrder: {
          type: Boolean,
          default: false,
        },
      },
    ],

    totalAmount: {
      type: Number,
      required: true,
      min: 1,
    },

    deliveryAddress: {
      fullName: {
        type: String,
        required: true,
        trim: true,
      },

      houseNo: {
        type: String,
        required: true,
        trim: true,
      },

      street: {
        type: String,
        required: true,
        trim: true,
      },

      villageOrCity: {
        type: String,
        required: true,
        trim: true,
      },

      district: {
        type: String,
        required: true,
        trim: true,
      },

      state: {
        type: String,
        required: true,
        trim: true,
      },

      pincode: {
        type: String,
        required: true,
        trim: true,
        match: [/^[1-9][0-9]{5}$/, "Please enter a valid 6-digit pincode"],
      },

      landmark: {
        type: String,
        default: "",
        trim: true,
      },
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit phone number"],
    },

    orderNotes: {
      type: String,
      trim: true,
      default: "",
    },

    preferredDeliveryDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PENDING,
    },

    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.PENDING,
    },

    paymentVerifiedAt: {
      type: Date,
      default: null,
    },

    paymentCreationStatus: {
      type: String,
      enum: Object.values(PAYMENT_CREATION_STATUS),
      default: PAYMENT_CREATION_STATUS.IDLE,
    },

    paymentCreationOperationId: {
      type: String,
      default: "",
    },

    paymentCreationStartedAt: {
      type: Date,
      default: null,
    },

    razorpayOrderId: {
      type: String,
      default: "",
    },

    razorpayOrderCreatedAt: {
      type: Date,
    },

    razorpayPaymentId: {
      type: String,
      default: "",
    },

    refundStatus: {
      type: String,
      enum: Object.values(REFUND_STATUS),
      default: REFUND_STATUS.IDLE,
    },

    refundOperationId: {
      type: String,
      default: "",
    },

    razorpayRefundId: {
      type: String,
      default: "",
    },

    refundAmountInPaise: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundReason: {
      type: String,
      default: "",
    },

    refundPreviousOrderStatus: {
      type: String,
      default: "",
    },

    refundRequestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    refundRequestedAt: {
      type: Date,
      default: null,
    },

    refundProcessedAt: {
      type: Date,
      default: null,
    },

    razorpaySignature: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

orderSchema.index(
  { razorpayOrderId: 1 },
  {
    name: "unique_razorpay_order_id",
    unique: true,
    partialFilterExpression: {
      razorpayOrderId: {
        $type: "string",
        $gt: "",
      },
    },
  }
);

orderSchema.index(
  { razorpayPaymentId: 1 },
  {
    name: "unique_razorpay_payment_id",
    unique: true,
    partialFilterExpression: {
      razorpayPaymentId: {
        $type: "string",
        $gt: "",
      },
    },
  }
);

orderSchema.index(
  { razorpayRefundId: 1 },
  {
    name: "unique_razorpay_refund_id",
    unique: true,
    partialFilterExpression: {
      razorpayRefundId: {
        $type: "string",
        $gt: "",
      },
    },
  }
);

module.exports = mongoose.model("Order", orderSchema);

