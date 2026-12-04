import * as auth from '../services/auth.service.js';
import { COOKIE_NAME } from '../middlewares/auth.js';
import { env } from '../config/env.js';

// httpOnly: JavaScript in the browser can't read the token (protects against XSS)
// sameSite strict: other websites can't send requests with it (protects against CSRF)
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: env.isProduction,
  maxAge: auth.TOKEN_MAX_AGE_MS,
};

const signIn = (res, user, status = 200) => {
  res.cookie(COOKIE_NAME, auth.createToken(user.id), cookieOptions);
  res.status(status).json({ success: true, data: user });
};

export const getStatus = async (req, res) => res.json({ success: true, data: { needsSetup: await auth.needsSetup() } });
export const postSetup = async (req, res) => signIn(res, await auth.setupFirstAdmin(req.body), 201);
export const postLogin = async (req, res) => signIn(res, await auth.login(req.body));
export const postLogout = (req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: undefined });
  res.json({ success: true, data: null });
};
export const getMe = (req, res) => res.json({ success: true, data: req.user });
export const postChangePassword = async (req, res) => {
  await auth.changePassword(req.user.id, req.body);
  res.json({ success: true, data: { ...req.user, mustChangePassword: false } });
};

export const getUsers = async (req, res) => res.json({ success: true, data: await auth.listUsers() });
export const postUser = async (req, res) => res.status(201).json({ success: true, data: await auth.createUser(req.body) });
export const patchUserActive = async (req, res) =>
  res.json({ success: true, data: await auth.setActive(req.user.id, Number(req.params.id), req.body.isActive) });
export const postResetPassword = async (req, res) =>
  res.json({ success: true, data: await auth.resetPassword(Number(req.params.id), req.body.password) });
