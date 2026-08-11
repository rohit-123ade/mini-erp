import { Response } from "express";
import { pool, query } from "../config/db";
import { AuthRequest } from "../middleware/auth";

export async function listChallans(_req: AuthRequest, res: Response) {
  const result = await query(
    `SELECT c.*, cu.customer_name, cu.business_name
     FROM challans c JOIN customers cu ON cu.id=c.customer_id
     ORDER BY c.id DESC`
  );
  res.json(result.rows);
}

export async function getChallan(req: AuthRequest, res: Response) {
  const c = await query(
    `SELECT c.*, cu.customer_name, cu.business_name
     FROM challans c JOIN customers cu ON cu.id=c.customer_id WHERE c.id=$1`,
    [req.params.id]
  );
  if (!c.rows[0]) return res.status(404).json({ message: "Challan not found" });

  const items = await query("SELECT * FROM challan_items WHERE challan_id=$1 ORDER BY id", [req.params.id]);
  res.json({ ...c.rows[0], items: items.rows });
}

export async function createChallan(req: AuthRequest, res: Response) {
  const { customer_id, items, status = "Draft" } = req.body;
  if (!customer_id || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ message: "Customer and at least one item are required" });
  }
  if (!["Draft","Confirmed"].includes(status)) {
    return res.status(400).json({ message: "Invalid challan status" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const customer = await client.query("SELECT id FROM customers WHERE id=$1", [customer_id]);
    if (!customer.rows[0]) throw Object.assign(new Error("Customer not found"), { status: 404 });

    const numberResult = await client.query(
      `SELECT 'CH-' || TO_CHAR(CURRENT_DATE,'YYYY') || '-' ||
       LPAD((COUNT(*)+1)::text,4,'0') AS number FROM challans`
    );
    const challanNumber = numberResult.rows[0].number;

    const productRows: any[] = [];
    let totalQuantity = 0;

    for (const item of items) {
      if (!item.product_id || !item.quantity || item.quantity <= 0) {
        throw Object.assign(new Error("Each item needs a valid product_id and positive quantity"), { status: 400 });
      }
      const p = await client.query(
        "SELECT id,product_name,sku,unit_price,current_stock FROM products WHERE id=$1 FOR UPDATE",
        [item.product_id]
      );
      if (!p.rows[0]) throw Object.assign(new Error(`Product ${item.product_id} not found`), { status: 404 });
      if (status === "Confirmed" && Number(p.rows[0].current_stock) < Number(item.quantity)) {
        throw Object.assign(new Error(`Insufficient stock for ${p.rows[0].product_name}`), { status: 400 });
      }
      productRows.push({ ...p.rows[0], quantity: Number(item.quantity) });
      totalQuantity += Number(item.quantity);
    }

    const challan = await client.query(
      `INSERT INTO challans(challan_number,customer_id,total_quantity,status,created_by)
       VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [challanNumber,customer_id,totalQuantity,status,req.user!.id]
    );

    for (const p of productRows) {
      await client.query(
        `INSERT INTO challan_items(challan_id,product_id,product_name,sku,unit_price,quantity,total_price)
         VALUES($1,$2,$3,$4,$5,$6,$7)`,
        [challan.rows[0].id,p.id,p.product_name,p.sku,p.unit_price,p.quantity,
         Number(p.unit_price) * p.quantity]
      );

      if (status === "Confirmed") {
        await client.query(
          "UPDATE products SET current_stock=current_stock-$1,updated_at=NOW() WHERE id=$2",
          [p.quantity,p.id]
        );
        await client.query(
          `INSERT INTO stock_movements(product_id,quantity,movement_type,reason,created_by)
           VALUES($1,$2,'OUT',$3,$4)`,
          [p.id,p.quantity,`Sales challan ${challanNumber}`,req.user!.id]
        );
      }
    }

    await client.query("COMMIT");
    res.status(201).json({ ...challan.rows[0], items: productRows });
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function confirmChallan(req: AuthRequest, res: Response) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const c = await client.query("SELECT * FROM challans WHERE id=$1 FOR UPDATE", [req.params.id]);
    if (!c.rows[0]) throw Object.assign(new Error("Challan not found"), { status: 404 });
    if (c.rows[0].status !== "Draft") {
      throw Object.assign(new Error("Only Draft challans can be confirmed"), { status: 400 });
    }

    const items = await client.query("SELECT * FROM challan_items WHERE challan_id=$1", [req.params.id]);
    for (const item of items.rows) {
      const p = await client.query("SELECT current_stock FROM products WHERE id=$1 FOR UPDATE", [item.product_id]);
      if (Number(p.rows[0].current_stock) < Number(item.quantity)) {
        throw Object.assign(new Error(`Insufficient stock for ${item.product_name}`), { status: 400 });
      }
    }

    for (const item of items.rows) {
      await client.query("UPDATE products SET current_stock=current_stock-$1 WHERE id=$2",
        [item.quantity,item.product_id]);
      await client.query(
        `INSERT INTO stock_movements(product_id,quantity,movement_type,reason,created_by)
         VALUES($1,$2,'OUT',$3,$4)`,
        [item.product_id,item.quantity,`Sales challan ${c.rows[0].challan_number}`,req.user!.id]
      );
    }

    const updated = await client.query(
      "UPDATE challans SET status='Confirmed' WHERE id=$1 RETURNING *", [req.params.id]
    );
    await client.query("COMMIT");
    res.json(updated.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}