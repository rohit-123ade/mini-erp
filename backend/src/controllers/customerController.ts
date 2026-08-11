import { Request, Response } from "express";
import { query } from "../config/db";

export async function listCustomers(req: Request, res: Response) {
  const search = String(req.query.search || "").trim();
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
  const offset = (page - 1) * limit;
  const pattern = `%${search}%`;

  const data = await query(
    `SELECT * FROM customers
     WHERE customer_name ILIKE $1 OR business_name ILIKE $1 OR mobile ILIKE $1 OR email ILIKE $1
     ORDER BY id DESC LIMIT $2 OFFSET $3`,
    [pattern, limit, offset]
  );
  const count = await query(
    `SELECT COUNT(*) FROM customers
     WHERE customer_name ILIKE $1 OR business_name ILIKE $1 OR mobile ILIKE $1 OR email ILIKE $1`,
    [pattern]
  );

  res.json({
    data: data.rows,
    pagination: { page, limit, total: Number(count.rows[0].count) }
  });
}

export async function getCustomer(req: Request, res: Response) {
  const result = await query("SELECT * FROM customers WHERE id = $1", [req.params.id]);
  if (!result.rows[0]) return res.status(404).json({ message: "Customer not found" });
  res.json(result.rows[0]);
}

export async function createCustomer(req: Request, res: Response) {
  const {
    customer_name, mobile, email, business_name, gst_number,
    customer_type, address, status, follow_up_date, notes
  } = req.body;

  if (!customer_name || !mobile || !business_name || !customer_type || !address) {
    return res.status(400).json({ message: "Required customer fields are missing" });
  }

  const result = await query(
    `INSERT INTO customers
    (customer_name,mobile,email,business_name,gst_number,customer_type,address,status,follow_up_date,notes)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [customer_name,mobile,email || null,business_name,gst_number || null,
     customer_type,address,status || "Lead",follow_up_date || null,notes || null]
  );
  res.status(201).json(result.rows[0]);
}

export async function updateCustomer(req: Request, res: Response) {
  const fields = [
    "customer_name","mobile","email","business_name","gst_number",
    "customer_type","address","status","follow_up_date","notes"
  ];
  const sets: string[] = [];
  const values: any[] = [];
  let index = 1;

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      sets.push(`${field} = $${index++}`);
      values.push(req.body[field]);
    }
  }
  if (!sets.length) return res.status(400).json({ message: "No fields to update" });

  values.push(req.params.id);
  const result = await query(
    `UPDATE customers SET ${sets.join(", ")}, updated_at = NOW()
     WHERE id = $${index} RETURNING *`, values
  );
  if (!result.rows[0]) return res.status(404).json({ message: "Customer not found" });
  res.json(result.rows[0]);
}

export async function deleteCustomer(req: Request, res: Response) {
  const result = await query("DELETE FROM customers WHERE id = $1 RETURNING id", [req.params.id]);
  if (!result.rows[0]) return res.status(404).json({ message: "Customer not found" });
  res.json({ message: "Customer deleted" });
}

export async function addFollowUp(req: Request, res: Response) {
  const { note, follow_up_date } = req.body;
  if (!note) return res.status(400).json({ message: "Follow-up note is required" });

  const customer = await query("SELECT id FROM customers WHERE id = $1", [req.params.id]);
  if (!customer.rows[0]) return res.status(404).json({ message: "Customer not found" });

  const result = await query(
    `INSERT INTO follow_ups(customer_id,note,follow_up_date,created_by)
     VALUES($1,$2,$3,$4) RETURNING *`,
    [req.params.id, note, follow_up_date || null, (req as any).user.id]
  );
  res.status(201).json(result.rows[0]);
}