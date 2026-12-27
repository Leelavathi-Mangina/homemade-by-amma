function validateEnquiry(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Invalid enquiry details" };
  }

  const fields = [
    "fullName",
    "phone",
    "email",
    "occasion",
    "message",
  ];

  for (const field of fields) {
    if (
      input[field] !== undefined &&
      typeof input[field] !== "string"
    ) {
      return { error: `Invalid ${field}` };
    }
  }

  const fullName = input.fullName?.trim() || "";

  const rawPhone = input.phone?.trim() || "";

  const phone = rawPhone.replace(/[\s-]/g, "");

  const email = input.email?.trim().toLowerCase() || "";

  const occasion = input.occasion?.trim() || "";

  const message = input.message?.trim() || "";

  if (fullName.length < 2 || fullName.length > 100) {
    return { error: "Please enter a valid full name" };
  }

  if (
    rawPhone.length > 30 ||
    !/^(?:\+?91)?[6-9]\d{9}$/.test(phone)
  ) {
    return { error: "Please enter a valid Indian mobile number" };
  }

  if (
    email &&
    (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    )
  ) {
    return { error: "Please enter a valid email address" };
  }

  if (occasion.length > 200) {
    return { error: "Product or occasion must not exceed 200 characters" };
  }

  if (message.length < 5 || message.length > 2000) {
    return { error: "Message must contain 5 to 2000 characters" };
  }

  return {
    value: {
      fullName,
      phone: `+91${phone.slice(-10)}`,
      email,
      occasion,
      message,
    },
  };
}

module.exports = validateEnquiry;
