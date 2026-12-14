const { supabase, send, requireUser, methodNotAllowed } = require("./_lib/common");

const DEFAULT_DATA = {
  settings: {
    shop: "Banoffee",
    price: null,
    cost: null,
    opening: 0
  },
  tx: [],
  sales: []
};

function getItemName(item, type) {
  if (type === "tx") {
    return [
      item.category || "รายการทั่วไป",
      item.note || ""
    ].filter(Boolean).join(" - ");
  }

  return `ขาย Banoffee จำนวน ${Number(item.qty || 0)} ชิ้น`;
}

function getItemDetails(item, type) {
  if (type === "tx") {
    return {
      category: item.category,
      kind: item.kind,
      amount: item.amount,
      method: item.method,
      note: item.note,
      date: item.date
    };
  }

  return {
    qty: item.qty,
    total: item.total,
    cost: item.cost,
    method: item.method,
    note: item.note,
    date: item.date
  };
}

async function writeLog(user, action, type, item, oldItem = null) {
  const { error } = await supabase
    .from("banoffee_activity_logs")
    .insert({
      actor_id: String(user.id || user.sub || ""),
      actor_name: user.name || "Unknown",
      action,
      item_type: type,
      item_id: String(item.id || ""),
      item_name: getItemName(item, type),
      details: {
        before: oldItem ? getItemDetails(oldItem, type) : null,
        after: action === "delete" ? null : getItemDetails(item, type)
      }
    });

  if (error) {
    console.error("Activity log error:", error);
  }
}

async function compareItems(user, oldItems, newItems, type) {
  const oldMap = new Map(
    oldItems.map(item => [String(item.id), item])
  );

  const newMap = new Map(
    newItems.map(item => [String(item.id), item])
  );

  for (const [id, item] of newMap) {
    const oldItem = oldMap.get(id);

    if (!oldItem) {
      await writeLog(user, "create", type, item);
    } else if (
      JSON.stringify(oldItem) !== JSON.stringify(item)
    ) {
      await writeLog(user, "update", type, item, oldItem);
    }
  }

  for (const [id, item] of oldMap) {
    if (!newMap.has(id)) {
      await writeLog(user, "delete", type, item);
    }
  }
}

module.exports = async (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;

  try {
    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("banoffee_state")
        .select("payload")
        .eq("id", "main")
        .maybeSingle();

      if (error) throw error;

      return send(res, 200, {
        data: data?.payload || DEFAULT_DATA
      });
    }

    if (req.method === "PUT") {
      if (!user.admin && !user.edit) {
        return send(res, 403, {
          error: "บัญชีนี้ไม่มีสิทธิ์แก้ไขข้อมูล"
        });
      }

      const payload = req.body?.data;

      if (
        !payload ||
        typeof payload !== "object" ||
        !payload.settings ||
        !Array.isArray(payload.tx) ||
        !Array.isArray(payload.sales)
      ) {
        return send(res, 400, {
          error: "รูปแบบข้อมูลไม่ถูกต้อง"
        });
      }

      const { data: existing, error: readError } = await supabase
        .from("banoffee_state")
        .select("payload")
        .eq("id", "main")
        .maybeSingle();

      if (readError) throw readError;

      const oldData = existing?.payload || DEFAULT_DATA;

      const safePayload = {
        settings: {
          shop: String(payload.settings.shop || "Banoffee").slice(0, 100),
          price: payload.settings.price === null
            ? null
            : Number(payload.settings.price) || null,
          cost: payload.settings.cost === null
            ? null
            : Number(payload.settings.cost) || null,
          opening: Number(payload.settings.opening) || 0
        },
        tx: payload.tx.slice(-5000),
        sales: payload.sales.slice(-5000)
      };

      await compareItems(
        user,
        oldData.tx || [],
        safePayload.tx,
        "transaction"
      );

      await compareItems(
        user,
        oldData.sales || [],
        safePayload.sales,
        "sale"
      );

      const { error: saveError } = await supabase
        .from("banoffee_state")
        .upsert({
          id: "main",
          payload: safePayload,
          updated_at: new Date().toISOString()
        });

      if (saveError) throw saveError;

      return send(res, 200, { ok: true });
    }

    return methodNotAllowed(res);

  } catch (error) {
    console.error(error);

    return send(res, 500, {
      error: "ไม่สามารถอ่านหรือบันทึกข้อมูลได้"
    });
  }
};
