import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const isServerless = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DEFAULT_DB_PATH = isServerless
  ? path.join(os.tmpdir(), 'clearalert-data', 'clearalert-db.json')
  : path.resolve(process.cwd(), 'server', '.data', 'clearalert-db.json');
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function generateFamilyCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[crypto.randomInt(0, chars.length)];
  }
  return `CA-${suffix}`;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createAuthTokens(secret) {
  const key = secret || process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');

  function sign(userId, email) {
    const payload = Buffer.from(
      JSON.stringify({ sub: userId, email, exp: Date.now() + TOKEN_TTL_MS })
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', key).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  function verify(token) {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', key).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (!data.sub || !data.exp || Date.now() > data.exp) return null;
      return data;
    } catch {
      return null;
    }
  }

  return { sign, verify };
}

export function createStore(options = {}) {
  const persist = options.persist !== false;
  const dbPath = options.dbPath || DEFAULT_DB_PATH;
  let state = { users: {}, familyRooms: {} };

  if (persist) {
    try {
      if (fs.existsSync(dbPath)) {
        const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
        if (parsed && typeof parsed === 'object') {
          state = {
            users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
            familyRooms: parsed.familyRooms && typeof parsed.familyRooms === 'object' ? parsed.familyRooms : {},
          };
        }
      }
    } catch {
      // start with clean in-memory state if DB file is corrupted
    }
  }

  function save() {
    if (!persist) return;
    try {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      fs.writeFileSync(dbPath, JSON.stringify(state, null, 2), 'utf8');
    } catch {
      // ignore disk write failures gracefully
    }
  }

  function sanitizeUser(u) {
    return {
      id: u.id,
      email: u.email,
      displayName: u.displayName,
      familyCode: u.familyCode,
      language: u.language || 'en',
      profile: u.profile || null,
      supplies: u.supplies || null,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    };
  }

  return {
    findUserByEmail(email) {
      const norm = String(email || '').trim().toLowerCase();
      return Object.values(state.users).find((u) => u.email === norm) || null;
    },
    findUserById(id) {
      return state.users[id] || null;
    },
    createUser({ email, password, displayName }) {
      const norm = String(email).trim().toLowerCase();
      const id = crypto.randomUUID();
      let familyCode = generateFamilyCode();
      while (state.familyRooms[familyCode]) {
        familyCode = generateFamilyCode();
      }
      const now = new Date().toISOString();
      const user = {
        id,
        email: norm,
        displayName: String(displayName).trim().slice(0, 80),
        passwordHash: hashPassword(password),
        familyCode,
        language: 'en',
        profile: null,
        supplies: null,
        createdAt: now,
        updatedAt: now,
      };
      state.users[id] = user;
      state.familyRooms[familyCode] = {
        code: familyCode,
        members: [],
        updatedAt: now,
      };
      save();
      return sanitizeUser(user);
    },
    updateUserSync(id, { profile, supplies, language }) {
      const user = state.users[id];
      if (!user) return null;
      if (profile && typeof profile === 'object') user.profile = profile;
      if (Array.isArray(supplies)) user.supplies = supplies;
      if (['en', 'hi', 'de'].includes(language)) user.language = language;
      user.updatedAt = new Date().toISOString();
      save();
      return sanitizeUser(user);
    },
    sanitizeUser,
    getFamilyRoom(code) {
      const key = String(code || '').trim().toUpperCase();
      return state.familyRooms[key] || { code: key, members: [], updatedAt: null };
    },
    upsertFamilyRoom(code, { members, member }) {
      const key = String(code || '').trim().toUpperCase();
      const now = new Date().toISOString();
      const existing = state.familyRooms[key] || { code: key, members: [], updatedAt: now };
      if (Array.isArray(members)) {
        existing.members = members.slice(0, 25).map((m) => ({
          id: String(m.id || crypto.randomUUID()).slice(0, 64),
          name: String(m.name || 'Member').trim().slice(0, 60),
          role: ['self', 'elderly', 'child', 'adult', 'pet'].includes(m.role) ? m.role : 'adult',
          age: Math.min(125, Math.max(0, Number(m.age) || 30)),
          note: String(m.note || '').trim().slice(0, 160),
          status: ['safe', 'need_help', 'pending'].includes(m.status) ? m.status : 'pending',
          updatedAt: m.updatedAt || now,
        }));
      } else if (member && typeof member === 'object') {
        const mId = String(member.id || crypto.randomUUID()).slice(0, 64);
        const clean = {
          id: mId,
          name: String(member.name || 'Member').trim().slice(0, 60),
          role: ['self', 'elderly', 'child', 'adult', 'pet'].includes(member.role) ? member.role : 'adult',
          age: Math.min(125, Math.max(0, Number(member.age) || 30)),
          note: String(member.note || '').trim().slice(0, 160),
          status: ['safe', 'need_help', 'pending'].includes(member.status) ? member.status : 'pending',
          updatedAt: now,
        };
        const idx = existing.members.findIndex((x) => x.id === mId);
        if (idx >= 0) existing.members[idx] = clean;
        else existing.members.push(clean);
      }
      existing.updatedAt = now;
      state.familyRooms[key] = existing;
      save();
      return existing;
    },
  };
}
