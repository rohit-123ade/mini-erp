import { Response } from "express";
import { query } from "../config/db";
import { AuthRequest } from "../middleware/auth";

export async function stockIn(req: AuthRequest, res: Response) {
  const { product_id, quantity, reason } = req.body;
  if (!product_id || !quantity || quantity <= 0) {
    return res.status(400).json({ message: "Valid product_id and positive quantity are required" });
  }

  const client = await (await import("../config/db")).pool.connect();
  try {
    await client.query("BEGIN");
    const p = await client.query("SELECT id FROM products WHERE id=$1 FOR UPDATE", [product_id]);
    if (!p.rows[0]) throw Object.assign(new Error("Product not found"), { status: 404 });

    await client.query("UPDATE products SET current_stock=current_stock+$1, updated_at=NOW() WHERE id=$2",
      [quantity, product_id]);
    const movement = await client.query(
      `INSERT INTO stock_movements(product_id,quantity,movement_type,reason,created_by)
       VALUES($1,$2,'IN',$3,$4) RETURNING *`,
      [product_id,quantity,reason || "Stock received",req.user!.id]
    );
    await client.query("COMMIT");
    res.status(201).json(movement.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function stockOut(req: AuthRequest, res: Response) {
  const { product_id, quantity, reason } = req.body;
  if (!product_id || !quantity || quantity <= 0) {
    return res.status(400).json({ message: "Valid product_id and positive quantity are required" });
  }

  const client = await (await import("../config/db")).pool.connect();
  try {
    await client.query("BEGIN");
    const p = await client.query("SELECT current_stock FROM products WHERE id=$1 FOR UPDATE", [product_id]);
    if (!p.rows[0]) throw Object.assign(new Error("Product not found"), { status: 404 });
    if (Number(p.rows[0].current_stock) < Number(quantity)) {
      throw Object.assign(new Error("Insufficient stock"), { status: 400 });
    }

    await client.query("UPDATE products SET current_stock=current_stock-$1, updated_at=NOW() WHERE id=$2",
      [quantity, product_id]);
    const movement = await client.query(
      `INSERT INTO stock_movements(product_id,quantity,movement_type,reason,created_by)
       VALUES($1,$2,'OUT',$3,$4) RETURNING *`,
      [product_id,quantity,reason || "Stock issued",req.user!.id]
    );
    await client.query("COMMIT");
    res.status(201).json(movement.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function listMovements(_req: AuthRequest, res: Response) {
  const result = await query(
    `SELECT sm.*, p.product_name, p.sku, u.name AS created_by_name
     FROM stock_movements sm
     JOIN products p ON p.id=sm.product_id
     LEFT JOIN users u ON u.id=sm.created_by
     ORDER BY sm.created_at DESC`
  );
  res.json(result.rows);
}