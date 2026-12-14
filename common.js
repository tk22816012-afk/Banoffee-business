const { createClient } = require("@supabase/supabase-js");
const jwt = require("jsonwebtoken");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

function send(res, status, body) {
  return res.status(status).json(body);
}

function cookieOptions() {
  const secure = process.env.NODE_ENV === "production";
  return [
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=604800",
    ...(secure ? ["Secure"] : [])
  ].join("; ");
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  return Object.fromEntries(raw.split(";").map(part => {
    const i = part.indexOf("=");
    if (i < 0) return ["", ""];
    return [part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim())];
  }).filter(([k]) => k));
}

function setSession(res, user) {
  const token = jwt.sign(
    { sub: user.id, name: user.name, admin: user.is_admin, edit: user.can_edit },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
  res.setHeader("Set-Cookie", `banoffee_session=${encodeURIComponent(token)}; ${cookieOptions()}`);
}

function clearSession(res) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `banoffee_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

function getSession(req) {
  const token = parseCookies(req).banoffee_session;
  if (!token) return null;
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    return { id: data.sub, name: data.name, admin: !!data.admin, edit: !!data.edit };
  } catch {
    return null;
  }
}

function requireUser(req, res) {
  const user = getSession(req);
  if (!user) {
    send(res, 401, { error: "กรุณาเข้าสู่ระบบใหม่" });
    return null;
  }
  return user;
}

function methodNotAllowed(res) {
  return send(res, 405, { error: "Method not allowed" });
}

module.exports = {
  supabase, send, setSession, clearSession, getSession, requireUser, methodNotAllowed
};
