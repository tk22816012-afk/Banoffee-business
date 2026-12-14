const { supabase, send, requireUser, methodNotAllowed } = require("./_lib/common");

module.exports = async (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;

  if (!user.admin) {
    return send(res, 403, {
      error: "เฉพาะ Admin เท่านั้น"
    });
  }

  try {
    if (req.method === "GET") {
      const limit = Math.min(
        Math.max(Number(req.query.limit) || 100, 1),
        500
      );

      const { data, error } = await supabase
        .from("banoffee_activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) throw error;

      return send(res, 200, {
        logs: data || []
      });
    }

    return methodNotAllowed(res);

  } catch (error) {
    console.error(error);

    return send(res, 500, {
      error: "ไม่สามารถโหลดประวัติการทำรายการได้"
    });
  }
};
