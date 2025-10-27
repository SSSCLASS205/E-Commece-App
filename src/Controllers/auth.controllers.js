import User from '../Model/users.js'
import { sendOTP, sendResetPassword, SetCookie } from '../utlis/helper.js'
import redis from '../libs/redis.js'
import jwt from "jsonwebtoken";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SignUp = async (req, res, next) => {
  try {
    const { username, password, email, birthDate } = req.body;

    if (!username || !password || !email || !birthDate || !emailRegex.test(email)) {
      return res.status(400).json({ error: "Validation Error" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "Email already in use" });
    }

    const user = await User.create({ username, password, email, birthDate });

    await sendOTP(user._id.toString(), "Verify_Email", user.email);

    return res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { otpCode } = req.body;

    const realOtpCode = await redis.get(`OtpCode:${id}`);
    if (!realOtpCode) {
      return res.status(400).json({ error: "OTP expired or not found" });
    }

    if (realOtpCode !== otpCode) {
      const cntOfWrong = Number((await redis.get(`NumberOfWrong:${id}`)) || 0) + 1;
      await redis.set(`NumberOfWrong:${id}`, cntOfWrong, { EX: 60 * 30 });
      return res.status(400).json({ error: "Invalid OTP" });
    }

    const user = await User.findByIdAndUpdate(id, { isEmailVerified: true }, { new: true });

    await redis.del(`OtpCode:${id}`);

    return res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
};

export const logIn = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "Email does not exist" });
    }

    const result = await user.comparePassword(password);
    if (!result) {
      return res.status(400).json({ error: "Wrong email or password" });
    }

    const accessToken = jwt.sign(
      { id: user._id, name: user.username, role: user.role },
      process.env.ACCESS_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      { id: user._id, name: user.username, role: user.role },
      process.env.REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    SetCookie(res, "accessToken", accessToken);
    SetCookie(res, "refreshToken", refreshToken);

    return res.status(200).json({ message: "Logged in successfully" });
  } catch (err) {
    next(err);
  }
};

export const ResetPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "Email not found" });
    }

    await sendResetPassword(user._id.toString(), "Reset_Password_Email", email);
    return res.status(200).json({ message: "Verify your email" });
  } catch (err) {
    next(err);
  }
};

export const passwordChange = async (req, res, next) => {
  try {
    const { id, sessionId, newPassword, confirmNewPassword } = req.body;

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ error: "Mismatch in password confirmation" });
    }

    const RealSessionId = await redis.get(`resetPassword:${id}`);
    if (!RealSessionId) {
      return res.status(400).json({ error: "Session expired or not found" });
    }

    if (RealSessionId !== sessionId) {
      return res.status(400).json({ error: "Wrong session Id" });
    }

    await redis.del(`resetPassword:${id}`);

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.password = newPassword;
    await user.save();

    return res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
};

export const refreshAccessToken = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ error: "No refresh token" });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({ error: "Invalid or expired refresh token" });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: "User does not exist" });
    }

    const accessToken = jwt.sign(
      { id: user._id, name: user.username, role: user.role },
      process.env.ACCESS_SECRET,
      { expiresIn: "15m" }
    );

    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    return res.status(200).json({ accessToken });
  } catch (err) {
    next(err);
  }
};

export const logOut = async (req, res, next) => {
  try {
    res.clearCookie("accessToken");
    res.clearCookie("refreshToken");
    return res.status(200).json({ message: "Logged out" });
  } catch (err) {
    next(err);
  }
};

export const resendOtp = async (req, res, next) => {
  try {
    const { id: UserId, typeOfEmail } = req.params;
    if (!UserId || !typeOfEmail) {
      return res.status(400).json({ error: "Missing parameters" });
    }

    const user = await User.findById(UserId);
    if (!user) {
      return res.status(404).json({ error: "User does not exist" });
    }

    await sendOTP(user._id.toString(), typeOfEmail, user.email);

    return res.status(200).json({ message: "Check your email" });
  } catch (err) {
    next(err);
  }
};
