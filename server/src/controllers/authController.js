const bcrypt = require("bcryptjs");

const User = require("../models/User");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");
const generateToken = require("../utils/generateToken");
const authCookieOptions = require("../utils/authCookieOptions");
const validateAuthInput = require("../utils/validateAuthInput");

const dummyHash = bcrypt.hashSync("unused-dummy-value", 12);

function setSessionCookie(res, user) {
  const token = generateToken(user._id);

  res.cookie("token", token, {
    ...authCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

const registerUser = asyncHandler(async (req, res) => {
  const validation = validateAuthInput(req.body, true);

  if (validation.error) {
    return res.status(400).json(
      new ApiResponse(false, validation.error)
    );
  }

  const { name, email, phone, password } = validation.value;

  const existingUser = await User.exists({ email });

  if (existingUser) {
    return res.status(409).json(
      new ApiResponse(false, "User already exists")
    );
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  let user;

  try {
    user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "customer",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json(
        new ApiResponse(false, "User already exists")
      );
    }

    throw error;
  }

  setSessionCookie(res, user);

  res.status(201).json(
    new ApiResponse(
      true,
      "User registered successfully",
      publicUser(user)
    )
  );
});

const loginUser = asyncHandler(async (req, res) => {
  const validation = validateAuthInput(req.body);

  if (validation.error) {
    return res.status(400).json(
      new ApiResponse(false, validation.error)
    );
  }

  const { email, password } = validation.value;

  const user = await User.findOne({ email });

  const matches = await bcrypt.compare(
    password,
    user?.password || dummyHash
  );

  if (!user || !matches) {
    return res.status(401).json(
      new ApiResponse(false, "Invalid credentials")
    );
  }

  setSessionCookie(res, user);

  res.status(200).json(
    new ApiResponse(
      true,
      "Login successful",
      publicUser(user)
    )
  );
});

const logoutUser = (req, res) => {
  res.clearCookie("token", authCookieOptions());

  res.status(200).json(
    new ApiResponse(true, "Logout successful")
  );
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
};
