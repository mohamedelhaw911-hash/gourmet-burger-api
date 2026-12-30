const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 4000;
const ORDERS_FILE = path.join(__dirname, "orders.json");

app.use(cors());
app.use(express.json());

const MENU = [
  { id: 1, name: "Classic Smash", category: "Beef", icon: "🍔", price: 8.5, desc: "Crisp-edged seared beef patty with house sauce and pickles.", ingredients: "Brioche bun • Beef patty • Cheddar • House sauce" },
  { id: 2, name: "Truffle Burger", category: "Specialty", icon: "🍄", price: 11.5, desc: "Sautéed mushrooms, melted Swiss, and black truffle mayo.", ingredients: "Brioche bun • Beef patty • Swiss • Truffle mayo" },
  { id: 3, name: "Crispy Chicken", category: "Chicken", icon: "🍗", price: 9.75, desc: "Golden buttermilk fried chicken breast with slaw and pickles.", ingredients: "Potato bun • Crispy chicken • Cheddar • House sauce" },
  { id: 4, name: "Double BBQ Smash", category: "Beef", icon: "🔥", price: 12.25, desc: "Two seared beef patties layered with smoky chipotle BBQ sauce.", ingredients: "Sesame bun • Double beef • Cheddar • Chipotle BBQ" },
  { id: 5, name: "Smoky Chipotle Crunch", category: "Chicken", icon: "🌶️", price: 10.5, desc: "Crunchy chicken fillet with zesty chipotle sauce and cheddar.", ingredients: "Brioche bun • Crispy chicken • Cheddar • Chipotle BBQ" }
];

const PROMO_CODES = {
  STUDENT10: 0.10,
  BURGER15: 0.15
};

const DELIVERY_FEES = {
  delivery: 2.5,
  pickup: 0
};

const TAX_RATE = 0.08;

function readOrders() {
  if (!fs.existsSync(ORDERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "gourmet-burger-api" });
});

app.get("/api/menu", (req, res) => {
  res.json(MENU);
});

app.get("/api/orders", (req, res) => {
  res.json(readOrders());
});

app.post("/api/orders", (req, res) => {
  const { customer, orderType, promoCode, items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Order items are required." });
  }
  if (!customer || !customer.name || !customer.phone) {
    return res.status(400).json({ error: "Customer name and phone are required." });
  }

  const normalizedType = orderType === "pickup" ? "pickup" : "delivery";
  if (normalizedType === "delivery" && (!customer.address || !customer.address.trim())) {
    return res.status(400).json({ error: "Delivery address is required." });
  }

  const subtotal = Number(
    items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1), 0).toFixed(2)
  );

  const cleanCode = (promoCode || "").trim().toUpperCase();
  const discountRate = PROMO_CODES[cleanCode] || 0;
  const discount = Number((subtotal * discountRate).toFixed(2));
  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = Number((taxableAmount * TAX_RATE).toFixed(2));
  const deliveryFee = DELIVERY_FEES[normalizedType];
  const grandTotal = Number((taxableAmount + tax + deliveryFee).toFixed(2));

  const orders = readOrders();
  const newOrder = {
    id: "ORD-" + Date.now(),
    customer: {
      name: customer.name.trim(),
      phone: customer.phone.trim(),
      address: normalizedType === "delivery" ? customer.address.trim() : "Pickup at Branch",
      notes: (customer.notes || "").trim()
    },
    orderType: normalizedType,
    paymentMethod: req.body.paymentMethod || "Cash on Delivery",
    promoCode: discountRate > 0 ? cleanCode : null,
    items,
    pricing: {
      subtotal,
      discount,
      tax,
      deliveryFee,
      grandTotal
    },
    status: "Confirmed",
    createdAt: new Date().toISOString()
  };

  orders.unshift(newOrder);
  writeOrders(orders);

  res.status(201).json(newOrder);
});

app.listen(PORT, () => {
  console.log(⁠ API running on http://localhost:${PORT} ⁠);
});
