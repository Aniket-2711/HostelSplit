import { Router, Request, Response } from "express";
import { authenticateUser } from "../middleware/auth";
import { split } from "../lib/split";
import { settle } from "../lib/settle";

const router = Router({ mergeParams: true });
router.use(authenticateUser);

const run = (fn: (db: any, req: Request, res: Response) => Promise<unknown>) =>
  async (req: Request, res: Response) => {
    try {
      res.json({ success: true, data: await fn(res.locals.supabase, req, res) });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message });
    }
  };
const must = async (q: PromiseLike<any>) => {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
};

router.get("/ledger", run(async (db, req, res) => {
  const g = req.params.id;
  const people = await must(db.rpc("hs_people", { g }));
  if (!people.length) throw new Error("Group not found.");
  const expenses = (await must(db.from("expenses").select("*, expense_splits(user_id, share_paise)")
    .eq("group_id", g).order("spent_on", { ascending: false }))).map((e: any) => ({
    ...e, description: e.title, amount: e.amount_paise,
    shares: Object.fromEntries(e.expense_splits.map((x: any) => [x.user_id, x.share_paise])),
  }));
  const settlements = (await must(db.from("settlements").select("*").eq("group_id", g)
    .order("created_at", { ascending: false }))).map((x: any) => ({
    ...x, from_user: x.paid_by, to_user: x.paid_to, amount: x.amount_paise,
  }));
  const balances: Record<string, number> = Object.fromEntries(people.map((p: any) => [p.id, 0]));
  for (const e of expenses) {
    balances[e.paid_by] += e.amount;
    for (const [id, v] of Object.entries(e.shares)) balances[id] -= v as number;
  }
  for (const s of settlements) {
    balances[s.from_user] += s.amount;
    balances[s.to_user] -= s.amount;
  }
  return { me: res.locals.user.id, people, expenses, settlements, balances, suggestions: settle(balances) };
}));

router.post("/members", run((db, req) =>
  must(db.rpc("hs_add_member", { g: req.params.id, member_email: String(req.body.email) }))));

const save = (db: any, req: Request) => {
  const b = req.body;
  const amount = Math.round(Number(b.amount) * 100);
  return must(db.rpc("hs_save_expense", {
    g: req.params.id, eid: req.params.eid ?? null, p_title: String(b.description), p_amount: amount,
    p_paid_by: b.paidBy, p_type: b.splitType, p_notes: b.notes || null, p_date: b.date || null,
    p_shares: split(amount, b.splitType, b.participants ?? [], b.values),
  }));
};
router.post("/expenses", run(save));
router.put("/expenses/:eid", run(save));
router.delete("/expenses/:eid", run(async (db, req) =>
  must(db.from("expenses").delete().eq("id", req.params.eid).eq("group_id", req.params.id).select().single())));
router.post("/settlements", run((db, req) =>
  must(db.rpc("hs_settle", { g: req.params.id, p_from: req.body.from, p_to: req.body.to, p_amount: req.body.paise }))));
router.patch("/", run((db, req) => must(db.from("groups").update({
  name: String(req.body.name).trim() || undefined, description: req.body.description || null,
}).eq("id", req.params.id).select().single())));
router.post("/members/:uid", run((db, req) =>
  must(db.rpc("hs_manage_member", { g: req.params.id, u: req.params.uid, action: req.body.action }))));
router.get("/activity", run((db, req) => must(db.from("activity").select("*")
  .eq("group_id", req.params.id).order("created_at", { ascending: false }).limit(50))));
export default router;
