const bcrypt = require("bcryptjs");
const { supabase, send, setSession, clearSession, getSession, methodNotAllowed } = require("./_lib/common");

async function ensureAdmin() {
  const { data, error } = await supabase.from("banoffee_users").select("id").limit(1);
  if (error) throw error;
  if (data && data.length) return;
  const pin = process.env.ADMIN_PIN;
  if (!pin || !/^\d{4,6}$/.test(pin)) {
    throw new Error("ตั้งค่า ADMIN_PIN ใน Vercel ให้เป็นตัวเลข 4–6 หลักก่อน");
  }
  const name = process.env.ADMIN_NAME || "Admin";
  const pin_hash = await bcrypt.hash(pin, 12);
  const result = await supabase.from("banoffee_users").insert({
    name, pin_hash, is_admin: true, can_edit: true
  });
  if (result.error) throw result.error;
}

module.exports = async (req, res) => {
  try {
    if (req.method === "GET") {
      const user = getSession(req);
      if (!user) return send(res, 401, { user: null });
      return send(res, 200, { user });
    }
    if (req.method === "DELETE") {
      clearSession(res);
      return send(res, 200, { ok: true });
    }
    if (req.method !== "POST") return methodNotAllowed(res);

    await ensureAdmin();
    const name = String(req.body?.name || "").trim();
    const pin = String(req.body?.pin || "");
    if (!name || !/^\d{4,6}$/.test(pin)) {
      return send(res, 400, { error: "กรอกชื่อและ PIN 4–6 หลัก" });
    }

    const { data: user, error } = await supabase
      .from("banoffee_users")
      .select("id,name,pin_hash,is_admin,can_edit")
      .ilike("name", name)
      .maybeSingle();

    if (error) throw error;
    if (!user || !(await bcrypt.compare(pin, user.pin_hash))) {
      return send(res, 401, { error: "ชื่อผู้ใช้หรือ PIN ไม่ถูกต้อง" });
    }

    setSession(res, user);
    return send(res, 200, {
      user: { id: user.id, name: user.name, admin: user.is_admin, edit: user.can_edit }
    });
  } catch (error) {
    console.error(error);
    return send(res, 500, { error: error.message || "เกิดข้อผิดพลาดที่เซิร์ฟเวอร์" });
  }
};
