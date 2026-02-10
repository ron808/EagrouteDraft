const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export const api = {
  getGrid: () => fetch(API_BASE + "/grid").then(r => r.json()),
  getBots: () => fetch(API_BASE + "/bots").then(r => r.json()),
  getBotPositions: () => fetch(API_BASE + "/simulation/bots/positions").then(r => r.json()),
  getOrders: () => fetch(API_BASE + "/orders").then(r => r.json()),
  createOrder: (restaurantId: number, deliveryNodeId: number) => 
    fetch(API_BASE + "/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurant_id: restaurantId, delivery_node_id: deliveryNodeId })
    }).then(r => r.json()),
  getStatus: () => fetch(API_BASE + "/simulation/status").then(r => r.json()),
  start: () => fetch(API_BASE + "/simulation/start", { method: "POST" }).then(r => r.json()),
  stop: () => fetch(API_BASE + "/simulation/stop", { method: "POST" }).then(r => r.json()),
  reset: () => fetch(API_BASE + "/simulation/reset", { method: "POST" }).then(r => r.json()),
  tick: () => fetch(API_BASE + "/simulation/tick", { method: "POST" }).then(r => r.json()),
};