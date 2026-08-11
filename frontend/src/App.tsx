import React, { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { api } from "./api";

function Login() {
  const [email,setEmail] = useState("admin@gmail.com");
  const [password,setPassword] = useState("Admin@123");
  const [error,setError] = useState("");
  const navigate = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await api.post("/auth/login",{email,password});
      localStorage.setItem("token",r.data.token);
      localStorage.setItem("user",JSON.stringify(r.data.user));
      navigate("/");
    } catch (err:any) {
      setError(err.response?.data?.message || "Login failed");
    }
  }

  return <div className="login-page">
    <form className="card login-card" onSubmit={submit}>
      <h1>Mini ERP + CRM</h1>
      <p>Operations Portal</p>
      <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" />
      <input value={password} onChange={e=>setPassword(e.target.value)} type="password" placeholder="Password" />
      {error && <div className="error">{error}</div>}
      <button>Login</button>
      <small>Demo: admin@gmail.com / Admin@123</small>
    </form>
  </div>;
}

function Layout({children}:{children:React.ReactNode}) {
  const navigate=useNavigate();
  const user=JSON.parse(localStorage.getItem("user") || "{}");
  function logout(){localStorage.clear();navigate("/login");}
  return <div className="app">
    <aside>
      <h2>Mini ERP</h2>
      <nav>
        <Link to="/">Dashboard</Link>
        <Link to="/customers">Customers</Link>
        <Link to="/products">Products</Link>
        <Link to="/stock">Stock</Link>
        <Link to="/challans">Challans</Link>
      </nav>
      <div className="sidebar-bottom">
        <b>{user.name}</b><span>{user.role}</span>
        <button onClick={logout}>Logout</button>
      </div>
    </aside>
    <main>{children}</main>
  </div>;
}

function Dashboard(){
  const [stats,setStats]=useState({customers:0,products:0,challans:0,lowStock:0});
  useEffect(()=>{(async()=>{
    try{
      const [c,p,ch]=await Promise.all([api.get("/customers?limit=1"),api.get("/products"),api.get("/challans")]);
      setStats({
        customers:c.data.pagination.total,
        products:p.data.length,
        challans:ch.data.length,
        lowStock:p.data.filter((x:any)=>Number(x.current_stock)<=Number(x.minimum_stock)).length
      });
    }catch{}
  })()},[]);
  return <><h1>Dashboard</h1><div className="grid">
    <Stat title="Customers" value={stats.customers}/>
    <Stat title="Products" value={stats.products}/>
    <Stat title="Low Stock" value={stats.lowStock}/>
    <Stat title="Challans" value={stats.challans}/>
  </div>
  <div className="card"><h2>Business Flow</h2><p>Customer → Product → Draft Challan → Confirm → Stock OUT</p></div>
  </>;
}
function Stat({title,value}:{title:string,value:number}){return <div className="card stat"><span>{title}</span><strong>{value}</strong></div>}

function Customers(){
  const [data,setData]=useState<any[]>([]);
  const [search,setSearch]=useState("");
  const [form,setForm]=useState({customer_name:"",mobile:"",business_name:"",customer_type:"Retail",address:"",status:"Lead"});
  async function load(){const r=await api.get(`/customers?search=${encodeURIComponent(search)}`);setData(r.data.data);}
  useEffect(()=>{load()},[]);
  async function add(e:React.FormEvent){e.preventDefault();await api.post("/customers",form);setForm({...form,customer_name:"",mobile:"",business_name:"",address:""});load();}
  return <><div className="header-row"><h1>Customers</h1><input placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&load()}/></div>
    <form className="card form-grid" onSubmit={add}>
      <input placeholder="Customer name" value={form.customer_name} onChange={e=>setForm({...form,customer_name:e.target.value})}/>
      <input placeholder="Mobile" value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})}/>
      <input placeholder="Business name" value={form.business_name} onChange={e=>setForm({...form,business_name:e.target.value})}/>
      <select value={form.customer_type} onChange={e=>setForm({...form,customer_type:e.target.value})}><option>Retail</option><option>Wholesale</option><option>Distributor</option></select>
      <input placeholder="Address" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/>
      <button>Add Customer</button>
    </form>
    <Table headers={["Name","Mobile","Business","Type","Status"]} rows={data.map(x=>[x.customer_name,x.mobile,x.business_name,x.customer_type,x.status])}/>
  </>;
}

function Products(){
  const [data,setData]=useState<any[]>([]);
  const [form,setForm]=useState({product_name:"",sku:"",category:"",unit_price:0,current_stock:0,minimum_stock:5,warehouse_location:""});
  async function load(){const r=await api.get("/products");setData(r.data);}
  useEffect(()=>{load()},[]);
  async function add(e:React.FormEvent){e.preventDefault();await api.post("/products",form);setForm({...form,product_name:"",sku:"",category:"",unit_price:0});load();}
  return <><h1>Products & Inventory</h1>
    <form className="card form-grid" onSubmit={add}>
      <input placeholder="Product name" value={form.product_name} onChange={e=>setForm({...form,product_name:e.target.value})}/>
      <input placeholder="SKU" value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})}/>
      <input placeholder="Category" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/>
      <input type="number" placeholder="Unit price" value={form.unit_price} onChange={e=>setForm({...form,unit_price:Number(e.target.value)})}/>
      <input type="number" placeholder="Opening stock" value={form.current_stock} onChange={e=>setForm({...form,current_stock:Number(e.target.value)})}/>
      <input type="number" placeholder="Minimum stock" value={form.minimum_stock} onChange={e=>setForm({...form,minimum_stock:Number(e.target.value)})}/>
      <input placeholder="Warehouse location" value={form.warehouse_location} onChange={e=>setForm({...form,warehouse_location:e.target.value})}/>
      <button>Add Product</button>
    </form>
    <Table headers={["Product","SKU","Category","Price","Stock","Alert"]} rows={data.map(x=>[x.product_name,x.sku,x.category,`₹${x.unit_price}`,x.current_stock,Number(x.current_stock)<=Number(x.minimum_stock)?"LOW":"OK"])}/>
  </>;
}

function Stock(){
  const [products,setProducts]=useState<any[]>([]);
  const [movements,setMovements]=useState<any[]>([]);
  const [form,setForm]=useState({product_id:"",quantity:1,reason:""});
  async function load(){const [p,m]=await Promise.all([api.get("/products"),api.get("/stock/movements")]);setProducts(p.data);setMovements(m.data);}
  useEffect(()=>{load()},[]);
  async function submit(type:"in"|"out"){try{await api.post(`/stock/${type}`,form);alert("Stock updated");load();}catch(e:any){alert(e.response?.data?.message||"Error")}}
  return <><h1>Stock Management</h1><div className="card form-grid">
    <select value={form.product_id} onChange={e=>setForm({...form,product_id:e.target.value})}><option value="">Select product</option>{products.map(p=><option key={p.id} value={p.id}>{p.product_name} (Stock: {p.current_stock})</option>)}</select>
    <input type="number" min="1" value={form.quantity} onChange={e=>setForm({...form,quantity:Number(e.target.value)})}/>
    <input placeholder="Reason" value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})}/>
    <button onClick={()=>submit("in")}>Stock IN</button><button onClick={()=>submit("out")}>Stock OUT</button>
  </div>
  <Table headers={["Product","SKU","Qty","Type","Reason","Created"]} rows={movements.map(x=>[x.product_name,x.sku,x.quantity,x.movement_type,x.reason,new Date(x.created_at).toLocaleString()])}/></>;
}

function Challans(){
  const [data,setData]=useState<any[]>([]);
  const [customers,setCustomers]=useState<any[]>([]);
  const [products,setProducts]=useState<any[]>([]);
  const [customer,setCustomer]=useState("");
  const [product,setProduct]=useState("");
  const [qty,setQty]=useState(1);
  const [items,setItems]=useState<any[]>([]);
  async function load(){const [c,p,ch]=await Promise.all([api.get("/customers?limit=100"),api.get("/products"),api.get("/challans")]);setCustomers(c.data.data);setProducts(p.data);setData(ch.data);}
  useEffect(()=>{load()},[]);
  function addItem(){const p=products.find(x=>String(x.id)===String(product));if(!p)return;setItems([...items,{product_id:p.id,product_name:p.product_name,quantity:qty,unit_price:p.unit_price}]);}
  async function create(status:"Draft"|"Confirmed"){try{await api.post("/challans",{customer_id:Number(customer),items:items.map(x=>({product_id:x.product_id,quantity:x.quantity})),status});alert(`Challan ${status}`);setItems([]);load();}catch(e:any){alert(e.response?.data?.message||"Error")}}
  return <><h1>Sales Challans</h1>
    <div className="card">
      <select value={customer} onChange={e=>setCustomer(e.target.value)}><option value="">Select customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.customer_name}</option>)}</select>
      <div className="form-grid">
        <select value={product} onChange={e=>setProduct(e.target.value)}><option value="">Select product</option>{products.map(p=><option key={p.id} value={p.id}>{p.product_name} (Stock: {p.current_stock})</option>)}</select>
        <input type="number" min="1" value={qty} onChange={e=>setQty(Number(e.target.value))}/>
        <button onClick={addItem}>Add Item</button>
      </div>
      {items.map((x,i)=><p key={i}>{x.product_name} × {x.quantity} — ₹{Number(x.unit_price)*x.quantity}</p>)}
      <button onClick={()=>create("Draft")} disabled={!customer||!items.length}>Save Draft</button>{" "}
      <button onClick={()=>create("Confirmed")} disabled={!customer||!items.length}>Confirm Challan</button>
    </div>
    <Table headers={["Challan","Customer","Qty","Status","Date"]} rows={data.map(x=>[x.challan_number,x.customer_name,x.total_quantity,x.status,new Date(x.created_at).toLocaleString()])}/>
  </>;
}

function Table({headers,rows}:{headers:string[],rows:any[][]}){return <div className="card table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j}>{String(c)}</td>)}</tr>)}</tbody></table></div>}

function StockRoute(){return <Stock/>}
function Protected(){return localStorage.getItem("token")?<Layout><Routes>
  <Route path="/" element={<Dashboard/>}/><Route path="/customers" element={<Customers/>}/><Route path="/products" element={<Products/>}/><Route path="/stock" element={<StockRoute/>}/><Route path="/challans" element={<Challans/>}/>
</Routes></Layout>:<Navigate to="/login"/>}

export default function App(){return <Routes><Route path="/login" element={<Login/>}/><Route path="/*" element={<Protected/>}/></Routes>}