const crypto = require('crypto');

const stateSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const normalizeMode = (mode) => mode === 'register' ? 'register' : 'login';

const createOAuthState = (mode = 'login') => {
  mode = normalizeMode(mode);
  const state = crypto.randomBytes(32).toString('hex');
  const signature = crypto.createHmac('sha256', stateSecret).update(`${state}.${mode}`).digest('hex');
  return { state, cookieValue: `${state}.${signature}.${mode}` };
};

const verifyOAuthState = (cookieValue, returnedState) => {
  if (typeof cookieValue !== 'string' || typeof returnedState !== 'string') return false;
  const [state, signature, mode, extra] = cookieValue.split('.');
  if (!state || !signature || !['login', 'register'].includes(mode) || extra !== undefined || state !== returnedState) return false;

  const expected = crypto.createHmac('sha256', stateSecret).update(`${state}.${mode}`).digest();
  const supplied = Buffer.from(signature, 'hex');
  return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
};

const getOAuthMode = (cookieValue) => {
  if (typeof cookieValue !== 'string') return 'login';
  const [, , mode] = cookieValue.split('.');
  return mode === 'register' ? 'register' : 'login';
};

module.exports = { createOAuthState, verifyOAuthState, getOAuthMode };