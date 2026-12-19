
import { randomUUID } from "node:crypto";
import { Router, Request, Response } from "express";
import { authenticateUser } from "../middleware/auth";

const router = Router();

// CREATE A NEW GROUP
router.post("/", authenticateUser, async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    const user = res.locals.user;
    const supabase = res.locals.supabase;

    // Validate group name
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Group name is required.",
      });
    }

    // No RETURNING here: the SELECT policy would be checked before the
    // AFTER INSERT trigger has added the creator to group_members.
    const id = randomUUID();
    let { error } = await supabase.from("groups").insert({
      id,
      name: name.trim(),
      description:
        typeof description === "string" ? description.trim() || null : null,
      created_by: user.id,
    });

    // Read it back in a second statement, after the trigger has run
    let data = null;
    if (!error) {
      ({ data, error } = await supabase
        .from("groups")
        .select("id, name, description, created_by, created_at")
        .eq("id", id)
        .single());
    }

    // Handle database error
    if (error) {
      console.error("CREATE GROUP FULL ERROR:", error);

      return res.status(400).json({
        success: false,
        message: "Could not create group.",
        error: error.message,
        code: error.code,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Group created successfully!",
      group: data,
    });

  } catch (error) {
    console.error("Create group error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
});

// GET ALL GROUPS OF LOGGED-IN USER
router.get("/", authenticateUser, async (req: Request, res: Response) => {
  try {
    const user = res.locals.user;
    const supabase = res.locals.supabase;

    const { data, error } = await supabase
      .from("group_members")
      .select(`
        role,
        joined_at,
        group:groups (
          id,
          name,
          description,
          created_by,
          created_at
        )
      `)
      .eq("user_id", user.id);

    if (error) {
      console.error("FETCH GROUPS FULL ERROR:", error);

      return res.status(400).json({
        success: false,
        message: "Could not fetch groups.",
        error: error.message,
      });
    }

    return res.status(200).json({
      success: true,
      count: data.length,
      groups: data,
    });

  } catch (error) {
    console.error("Fetch groups error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
});


// PERMANENTLY DELETE A GROUP (admins only; dependent data is removed by the DB function)
router.delete("/:id", authenticateUser, async (req: Request, res: Response) => {
  try {
    const supabase = res.locals.supabase;
    const { error } = await supabase.rpc("hs_delete_group", {
      g: req.params.id,
    });

    if (error) {
      console.error("DELETE GROUP ERROR:", error);
      const status = /not a group admin|not allowed/i.test(error.message) ? 403
        : /group not found/i.test(error.message) ? 404
        : 400;
      return res.status(status).json({
        success: false,
        message: error.message || "Could not delete group.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Group and its associated records were permanently deleted.",
    });
  } catch (error) {
    console.error("Delete group error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
});

export default router;
