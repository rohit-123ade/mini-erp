const base = 'http://localhost:5000';
const loginBody = { email: 'admin@gmail.com', password: 'Admin@123' };

async function request(path, options = {}) {
  const headers = { 'Accept': 'application/json', ...(options.headers || {}) };
  if (options.body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${path}`, { method: options.method || 'GET', headers, body: options.body ? JSON.stringify(options.body) : undefined });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (err) { data = text; }
  return { status: res.status, data, ok: res.ok };
}

(async () => {
  console.log('== HEALTH ==');
  const health = await request('/api/health');
  console.log(health);

  console.log('== LOGIN ==');
  const login = await request('/api/auth/login', { method: 'POST', body: loginBody });
  console.log(login);
  if (!login.ok || !login.data?.token) {
    console.error('Login failed');
    process.exit(1);
  }

  const token = login.data.token;
  const auth = { Authorization: `Bearer ${token}` };

  console.log('== CUSTOMERS ==');
  const customers = await request('/api/customers?limit=1', { headers: auth });
  console.log(customers.status, Array.isArray(customers.data?.data) ? customers.data.data.length : customers.data);

  console.log('== PRODUCTS ==');
  const products = await request('/api/products', { headers: auth });
  console.log(products.status, Array.isArray(products.data) ? products.data.length : products.data);

  console.log('== STOCK MOVEMENTS ==');
  const stock = await request('/api/stock/movements', { headers: auth });
  console.log(stock.status, Array.isArray(stock.data) ? stock.data.length : stock.data);

  console.log('== CHALLANS ==');
  const challans = await request('/api/challans', { headers: auth });
  console.log(challans.status, Array.isArray(challans.data) ? challans.data.length : challans.data);

  process.exit(0);
})();
