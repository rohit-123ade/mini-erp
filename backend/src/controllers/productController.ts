import { Request, Response } from "express";
import { query } from "../config/db";

export async function listProducts(req: Request, res: Response) {
  const search = `%${String(req.query.search || "").trim()}%`;
  const result = await query(
    `SELECT * FROM products
     WHERE product_name ILIKE $1 OR sku ILIKE $1 OR category ILIKE $1
     ORDER BY id DESC`, [search]
  );
  res.json(result.rows);
}

export async function getProduct(req: Request, res: Response) {
  const result = await query("SELECT * FROM products WHERE id = $1", [req.params.id]);
  if (!result.rows[0]) return res.status(404).json({ message: "Product not found" });
  res.json(result.rows[0]);
}

export async function createProduct(req: Request, res: Response) {
  const { product_name, sku, category, unit_price, current_stock, minimum_stock, warehouse_location } = req.body;
  if (!product_name || !sku || !category || unit_price === undefined) {
    return res.status(400).json({ message: "Product name, SKU, category and price are required" });
  }

  const result = await query(
    `INSERT INTO products(product_name,sku,category,unit_price,current_stock,minimum_stock,warehouse_location)
     VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [product_name,sku,category,unit_price,current_stock || 0,minimum_stock || 0,warehouse_location || null]
  );
  res.status(201).json(result.rows[0]);
}

export async function updateProduct(req: Request, res: Response) {
  const fields = ["product_name","sku","category","unit_price","minimum_stock","warehouse_location"];
  const sets: string[] = [];
  const values: any[] = [];
  let i = 1;

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      sets.push(`${field} = $${i++}`);
      values.push(req.body[field]);
    }
  }
  if (!sets.length) return res.status(400).json({ message: "No fields to update" });

  values.push(req.params.id);
  const result = await query(
    `UPDATE products SET ${sets.join(", ")}, updated_at=NOW()
     WHERE id=$${i} RETURNING *`, values
  );
  if (!result.rows[0]) return res.status(404).json({ message: "Product not found" });
  res.json(result.rows[0]);
}