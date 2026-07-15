import userModel from "../../database/model/user.model.js";
import { generateHash, compareHash } from "../../common/utils/generateHash.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../../common/utils/token.js";
import { sendOtpEmail, sendWelcomeEmail } from "../../common/utils/mailer.js";
import { verifyGoogleToken } from "../../common/utils/googleAuth.js";
import {
  setOtp,
  getOtp,
  deleteOtp,
  getCachedProfile,
  setCachedProfile,
  invalidateProfileCache,
} from "../../common/utils/redis.cache.js";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from "../../common/utils/apiError.js";

const OTP_EXPIRY_MINUTES = 10;
const normalizeEmail = (email) => email?.trim().toLowerCase();

const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const saveOtp = async (user) => {
  const otp = generateOtp();
  const hashedOtp = await generateHash(otp);
  const otpRedisKey = `otp:${user.email}`;
  await setOtp(user.email, hashedOtp, OTP_EXPIRY_MINUTES * 60);
  await sendOtpEmail(user.email, otp);
  console.log(`[REDIS][OTP] Key: ${otpRedisKey}`);
};

const formatUser = (user) => ({
  id: user._id,
  fullName: user.name,
  email: user.email,
  isActive: user.isActive,
  profileImage: user.profileImage,
});
const issueTokens = async (user) => {
  const payload = { id: user._id, email: user.email };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  user.refreshToken = refreshToken;
  await user.save();

  return { accessToken, refreshToken, payload };
};

export const signup = async ({ fullName, email, password, profileImage }) => {
  const normalizedEmail = normalizeEmail(email);

  const existingUser = await userModel.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new BadRequestException("email already exists");
  }
  const hashedPassword = await generateHash(password);

  const user = await userModel.create({
    name: fullName,
    email: normalizedEmail,
    password: hashedPassword,
    provider: "local",
    isActive: false,
    profileImage: profileImage || null,
  });
  await saveOtp(user);
  return {
    user: formatUser(user),
    message: "Account created. Please verify your email with the OTP sent.",
  };
};

export const login = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);
  const user = await userModel.findOne({ email: normalizedEmail });
  if (!user) {
    throw new NotFoundException("email not found");
  }
  if (user.provider === "google" || !user.password) {
    throw new BadRequestException("Please login with Google");
  }
  const isPasswordValid = await compareHash(password, user.password);
  if (!isPasswordValid) {
    throw new BadRequestException("Invalid email or password");
  }

  if (!user.isActive) {
    throw new ForbiddenException(
      "Account is inactive. Please verify your email with the OTP.",
    );
  }

  const { accessToken, refreshToken, payload } = await issueTokens(user);

  return {
    user: formatUser(user),
    accessToken,
    refreshToken,
    payload,
  };
};

export const verifyOtp = async ({ email, otp }) => {
  const normalizedEmail = normalizeEmail(email);
  const user = await userModel.findOne({ email: normalizedEmail });
  if (!user) {
    throw new NotFoundException("email not found");
  }
  if (user.isActive) {
    throw new BadRequestException("Account is already verified");
  }
  const storedOtpHashed = await getOtp(normalizedEmail);
  if (!storedOtpHashed) {
    throw new BadRequestException("no otp found");
  }
  const isOtpValid = await compareHash(otp, storedOtpHashed);
  if (!isOtpValid) {
    throw new BadRequestException("Invalid OTP");
  }

  user.isActive = true;
  await deleteOtp(normalizedEmail);
  await user.save();
  await sendWelcomeEmail(user.email);
  await invalidateProfileCache(user._id.toString());

  const { accessToken, refreshToken, payload } = await issueTokens(user);
  return {
    user: formatUser(user),
    accessToken,
    refreshToken,
    payload,
    message: "Account is activated",
  };
};

export const resendOtp = async ({ email }) => {
  const normalizedEmail = normalizeEmail(email);
  const user = await userModel.findOne({ email: normalizedEmail });
  if (!user) {
    throw new NotFoundException("email not found");
  }
  if (user.isActive) {
    throw new BadRequestException("Account is already verified");
  }
  await saveOtp(user);
  return {
    message: "OTP resent to your email",
  };
};
export const refreshToken = async ({ refreshToken: token }) => {
  let decoded;

  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new UnauthorizedException("Invalid or expired refresh token");
  }

  const user = await userModel.findById(decoded.id);

  if (!user || user.refreshToken !== token) {
    throw new UnauthorizedException("Invalid refresh token");
  }

  if (!user.isActive) {
    throw new ForbiddenException("Account is inactive");
  }

  const { accessToken, refreshToken, payload } = await issueTokens(user);

  return {
    user: formatUser(user),
    accessToken,
    refreshToken,
    payload,
  };
};

export const googleLogin = async ({ idToken }) => {
  const googlePayload = await verifyGoogleToken(idToken);
  const { sub: googleId, email, name, picture } = googlePayload;

  if (!email) {
    throw new BadRequestException("Google account email is required");
  }

  let user = await userModel.findOne({ googleId });

  if (!user) {
    user = await userModel.findOne({ email });

    if (user) {
      if (user.provider === "local" && !user.googleId) {
        user.googleId = googleId;
        user.provider = "google";

        if (!user.profileImage && picture) {
          user.profileImage = picture;
        }

        await user.save();
      }
    } else {
      user = await userModel.create({
        fullName: name || email.split("@")[0],
        email,
        googleId,
        provider: "google",
        isActive: true,
        profileImage: picture || null,
      });
    }
  }

  if (!user.isActive) {
    throw new ForbiddenException("Account is inactive");
  }

  const { accessToken, refreshToken, payload } = await issueTokens(user);

  return {
    user: formatUser(user),
    accessToken,
    refreshToken,
    payload,
  };
};

export const getProfile = async (userId) => {
  const cachedProfile = await getCachedProfile(userId);

  if (cachedProfile) {
    return { user: cachedProfile, cached: true };
  }

  const user = await userModel.findById(userId);

  if (!user) {
    throw new NotFoundException("User not found");
  }

  const formattedUser = formatUser(user);
  await setCachedProfile(userId, formattedUser);

  return { user: formattedUser };
};

export const uploadImage = async (userId, imageUrl) => {
  const user = await userModel.findById(userId);

  if (!user) {
    throw new NotFoundException("User not found");
  }

  user.profileImage = imageUrl;
  await user.save();
  await invalidateProfileCache(userId);

  return { imageUrl, user: formatUser(user) };
};
