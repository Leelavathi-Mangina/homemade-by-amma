function validateAuthInput(input, registration = false) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Invalid request" };
  }

  const { password } = input;

  if (
    typeof input.email !== "string" ||
    typeof password !== "string"
  ) {
    return { error: "Email and password are required" };
  }

  const email = input.email.trim().toLowerCase();

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return { error: "Please enter a valid email address" };
  }

  if (
    !password.length ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return { error: "Invalid password length" };
  }

  if (!registration) {
    return { value: { email, password } };
  }

  if (password.length < 15) {
    return {
      error: "Password must contain at least 15 characters",
    };
  }

  const name =
    typeof input.name === "string" ? input.name.trim() : "";

  const phone =
    typeof input.phone === "string" ? input.phone.trim() : "";

  if (name.length < 2 || name.length > 100) {
    return { error: "Please enter a valid name" };
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    return { error: "Please enter a valid 10-digit mobile number" };
  }

  return {
    value: {
      name,
      email,
      phone,
      password,
    },
  };
}

module.exports = validateAuthInput;
