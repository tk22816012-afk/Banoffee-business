const { supabase, send, requireUser, methodNotAllowed } = require("./_lib/common");

module.exports = async (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  try {
    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("banoffee_state").select("payload").eq("id", "main").single();
      if (error) throw error;
      return send(res, 200, { data: data.payload });
    }

    if (req.method === "PUT") {
      if (!user.admin && !user.edit) return send(res, 403, { error: "บัญชีนี้ไม่มีสิทธิ์แก้ไขข้อมูล" });
      const payload = req.body?.data;
      if (!payload || typeof payload !== "object" ||
          !payload.settings || !Array.isArray(payload.tx) || !Array.isArray(payload.sales)) {
        return send(res, 400, { error: "รูปแบบข้อมูลไม่ถูกต้อง" });
      }
      const safePayload = {
        settings: {
          shop: String(payload.settings.shop || "Banoffee").slice(0, 100),
          price: payload.settings.price === null ? null : Number(payload.settings.price) || null,
          cost: payload.settings.cost === null ? null : Number(payload.settings.cost) || null,
          opening: Math.max(0, Number(payload.settings.opening) || 0)
        },
        tx: payload.tx.slice(-5000),
        sales: payload.sales.slice(-5000)
      };
      const { error } = await supabase.from("banoffee_state").upsert({
        id: "main", payload: safePayload, updated_at: new Date().toISOString()
      });
      if (error) throw error;
      return send(res, 200, { ok: true });
    }
    return methodNotAllowed(res);
  } catch (error) {
    console.error(error);
    return send(res, 500, { error: "ไม่สามารถอ่านหรือบันทึกข้อมูลได้" });
  }
};
