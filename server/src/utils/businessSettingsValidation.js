function normalizePhone(value) {
  const cleaned = value.trim().replace(/[\s()-]/g, "");

  if (!cleaned) return "";

  if (!/^(?:\+91|91)?[6-9]\d{9}$/.test(cleaned)) {
    throw new Error("Enter a valid Indian mobile number");
  }

  return `+91${cleaned.slice(-10)}`;
}

function validateBusinessContact(input) {
  const fields = ["phone", "email", "whatsapp", "location"];

  if (
    !input ||
    fields.some((field) => typeof input[field] !== "string")
  ) {
    throw new Error("Invalid business contact information");
  }

  const email = input.email.trim().toLowerCase();
  const location = input.location.trim();

  if (
    email &&
    (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  ) {
    throw new Error("Enter a valid business email");
  }

  if (location.length > 160) {
    throw new Error("Location must not exceed 160 characters");
  }

  return {
    phone: normalizePhone(input.phone),
    email,
    whatsapp: normalizePhone(input.whatsapp),
    location,
  };
}

function isSupportedImage(buffer) {
  if (!Buffer.isBuffer(buffer)) return false;

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPng =
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );

  const isWebp =
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";

  return isJpeg || isPng || isWebp;
}

module.exports = {
  validateBusinessContact,
  isSupportedImage,
};
