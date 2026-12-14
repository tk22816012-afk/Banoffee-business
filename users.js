const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { supabase, send, requireUser, methodNotAllowed } = require("./_lib/common");

module.exports = async (req, res) => {
  const current = requireUser(req, res);
  if (!current) return;
  if (!current.admin) return send(res, 403, { error: "เฉพาะ Admin เท่านั้น" });

  try {
    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("banoffee_users")
        .select("id,name,is_admin,can_edit,created_at")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return send(res, 200, { users: data.map(u => ({
        id: u.id, name: u.name, admin: u.is_admin, edit: u.can_edit
      })) });
    }

    if (req.method === "POST") {
      const name = String(req.body?.name || "").trim();
      const pin = String(req.body?.pin || "");
      const edit = req.body?.edit === true;
      if (!name || name.length > 60 || !/^\d{4,6}$/.test(pin)) {
        return send(res, 400, { error: "กรอกชื่อไม่เกิน 60 ตัวอักษร และ PIN 4–6 หลัก" });
      }
      const pin_hash = await bcrypt.hash(pin, 12);
      const { data, error } = await supabase.from("banoffee_users").insert({
        id: crypto.randomUUID(), name, pin_hash, is_admin: false, can_edit: edit
      }).select("id,name,is_admin,can_edit").single();
      if (error) {
        if (error.code === "23505") return send(res, 409, { error: "มีชื่อนี้แล้ว" });
        throw error;
      }
      return send(res, 201, { user: {
        id: data.id, name: data.name, admin: data.is_admin, edit: data.can_edit
      }});
    }

    if (req.method === "DELETE") {
      const id = String(req.query.id || "");
      if (!id || id === current.id) return send(res, 400, { error: "ไม่สามารถลบบัญชีนี้ได้" });
      const { data: target, error: findError } = await supabase
        .from("banoffee_users").select("id,is_admin").eq("id", id).maybeSingle();
      if (findError) throw findError;
      if (!target || target.is_admin) return send(res, 404, { error: "ไม่พบสมาชิกที่ลบได้" });
      const { error } = await supabase.from("banoffee_users").delete().eq("id", id);
      if (error) throw error;
      return send(res, 200, { ok: true });
    }
    return methodNotAllowed(res);
  } catch (error) {
    console.error(error);
    return send(res, 500, { error: "จัดการสมาชิกไม่สำเร็จ" });
  }
};
