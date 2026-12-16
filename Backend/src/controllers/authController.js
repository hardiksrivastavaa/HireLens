import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';
import { registerSchema, loginSchema, firstZodMessage } from '../utils/validators.js';
import { COOKIE_NAME, signToken, cookieOptions } from '../middleware/authMiddleware.js';

function sendUserWithCookie(res, user, statusCode) {
  res.cookie(COOKIE_NAME, signToken(user._id), cookieOptions());
  res.status(statusCode).json({ success: true, user: user.toJSON() });
}

export const register = asyncHandler(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(firstZodMessage(parsed.error), 400);

  const { name, email, password } = parsed.data;
  const exists = await User.exists({ email });
  if (exists) throw new AppError('An account with this email already exists', 409);

  const user = await User.create({ name, email, password });
  sendUserWithCookie(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(firstZodMessage(parsed.error), 400);

  const { email, password } = parsed.data;
  const user = await User.findOne({ email }).select('+password');
  const passwordOk = user && (await user.comparePassword(password));
  if (!passwordOk) throw new AppError('Invalid email or password', 401);

  sendUserWithCookie(res, user, 200);
});

export const logout = asyncHandler(async (req, res) => {
  const { maxAge: _maxAge, ...options } = cookieOptions();
  res.clearCookie(COOKIE_NAME, options);
  res.json({ success: true, message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toJSON() });
});
