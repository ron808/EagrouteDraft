"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Grid as GridType, Bot, Order, SimulationStatus } from "@/lib/types";
import Grid from "@/components/Grid";

const BOT_COLORS = [
  "from-indigo-500 to-blue-500",
  "from-violet-500 to-purple-500", 
  "from-fuchsia-500 to-pink-500",
  "from-cyan-500 to-teal-500",
  "from-amber-500 to-orange-500",
];

export default function Home() {
  const [grid, setGrid] = useState<GridType | null>(null);
  const [bots, setBots] = useState<Bot[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState<SimulationStatus | null>(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState<number>(1);
  const [selectedDelivery, setSelectedDelivery] = useState<number>(1);
  const [autoRun, setAutoRun] = useState(false);

  useEffect(() => {
    api.getGrid().then(setGrid);
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      if (!mounted) return;
      try {
        const [botsData, ordersData, statusData] = await Promise.all([
          api.getBotPositions(),
          api.getOrders(),
          api.getStatus()
        ]);
        if (mounted) {
          setBots(botsData.bots || []);
          setOrders(ordersData);
          setStatus(statusData);
        }
      } catch (e) { console.error(e); }
    };
    fetchData();
    const interval = setInterval(fetchData, 1000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  useEffect(() => {
    if (!autoRun) return;
    const interval = setInterval(() => api.tick(), 1000);
    return () => clearInterval(interval);
  }, [autoRun]);

  const handleCreateOrder = async () => {
    await api.createOrder(selectedRestaurant, selectedDelivery);
  };



  if (!grid) return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
      <div className="text-gray-500 animate-pulse">Loading...</div>
    </div>
  );

  const statusBadge = (s: string) => {
    const styles: Record<string, string> = {
      DELIVERED: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      PICKED_UP: "bg-amber-500/20 text-amber-400 border-amber-500/30",
      ASSIGNED: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      PENDING: "bg-gray-500/20 text-gray-400 border-gray-500/30",
    };
    return styles[s] || styles.PENDING;
  };

  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            EagRoute
          </h1>
          <p className="text-gray-500 text-sm mt-1">Autonomous Delivery Bot Simulation</p>
        </div>

        <div className="flex gap-8">
          {/* Grid */}
          <Grid nodes={grid.nodes} restaurants={grid.restaurants} blockedEdges={grid.blocked_edges} bots={bots} />

          {/* Controls Panel */}
          <div className="flex-1 space-y-5 min-w-[340px]">
            
            {/* Simulation Control */}
            <div className="p-5 rounded-2xl bg-[#12121a] border border-[#1e1e2e]">
              <h2 className="text-sm font-medium text-gray-400 mb-4">Simulation Control</h2>
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => api.start()} className="px-4 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 text-sm transition">
                  ▶ Start
                </button>
                <button onClick={() => api.stop()} className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 text-sm transition">
                  ⏹ Stop
                </button>
                <button onClick={() => api.reset()} className="px-4 py-2 rounded-lg bg-gray-500/20 hover:bg-gray-500/30 text-gray-400 border border-gray-500/30 text-sm transition">
                  ↺ Reset
                </button>
                <button onClick={() => api.tick()} className="px-4 py-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 border border-indigo-500/30 text-sm transition">
                  → Tick
                </button>
                <label className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1a1a24] cursor-pointer">
                  <input type="checkbox" checked={autoRun} onChange={e => setAutoRun(e.target.checked)} className="accent-indigo-500" />
                  <span className="text-sm text-gray-400">Auto</span>
                </label>
              </div>
              {status && (
                <div className="flex gap-3 mt-4">
                  <div className="px-3 py-2 rounded-lg bg-[#1a1a24] text-xs">
                    <span className="text-gray-500">Tick</span>
                    <span className="ml-2 text-white font-mono">{status.tick_count}</span>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#1a1a24] text-xs">
                    <span className="text-gray-500">Orders</span>
                    <span className="ml-2 text-white font-mono">{status.total_orders}</span>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#1a1a24] text-xs">
                    <span className="text-gray-500">Delivered</span>
                    <span className="ml-2 text-emerald-400 font-mono">{status.delivered_orders}</span>
                  </div>
                </div>
              )}
            </div>

            {/* New Order */}
            <div className="p-5 rounded-2xl bg-[#12121a] border border-[#1e1e2e]">
              <h2 className="text-sm font-medium text-gray-400 mb-4">New Order</h2>
              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <label className="text-xs text-gray-500 mb-1 block">Restaurant</label>
                  <select 
                    value={selectedRestaurant} 
                    onChange={e => setSelectedRestaurant(Number(e.target.value))}
                    className="w-full bg-[#1a1a24] border border-[#2a2a3a] rounded-lg p-2.5 text-sm focus:outline-none focus:border-indigo-500/50"
                  >
                    {grid.restaurants.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.name === "RAMEN" ? "🍜" : r.name === "CURRY" ? "🍛" : r.name === "PIZZA" ? "🍕" : "🍣"} {r.name} ({r.address})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-xs text-gray-500 mb-1 block">Deliver to</label>
                  <select 
                    value={selectedDelivery} 
                    onChange={e => setSelectedDelivery(Number(e.target.value))}
                    className="w-full bg-[#1a1a24] border border-[#2a2a3a] rounded-lg p-2.5 text-sm focus:outline-none focus:border-indigo-500/50"
                  >
                    {grid.delivery_points.map(d => (
                      <option key={d.id} value={d.id}>🏠 {d.address}</option>
                    ))}
                  </select>
                </div>
                <button 
                  onClick={handleCreateOrder}
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white text-sm font-medium shadow-lg shadow-indigo-500/25 transition"
                >
                  Order
                </button>
              </div>
            </div>

            {/* Orders */}
            <div className="p-5 rounded-2xl bg-[#12121a] border border-[#1e1e2e]">
              <h2 className="text-sm font-medium text-gray-400 mb-4">Orders</h2>
              <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                {orders.length === 0 ? (
                  <p className="text-gray-600 text-sm text-center py-4">No orders yet</p>
                ) : (
                  orders.slice(0, 15).map(o => (
                    <div key={o.id} className="flex justify-between items-center p-3 rounded-lg bg-[#1a1a24]">
                      <span className="text-sm">
                        <span className="text-gray-500">#{o.id}</span>{" "}
                        <span className="text-gray-300">{o.restaurant_name}</span>
                        <span className="text-gray-600 mx-1">→</span>
                        <span className="text-gray-400 font-mono">{o.delivery_address}</span>
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs border ${statusBadge(o.status)}`}>
                        {o.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Bots */}
            <div className="p-5 rounded-2xl bg-[#12121a] border border-[#1e1e2e]">
              <h2 className="text-sm font-medium text-gray-400 mb-4">Bots</h2>
              <div className="grid grid-cols-5 gap-2">
                {bots.map((b, i) => (
                  <div 
                    key={b.id} 
                    className={`text-center p-3 rounded-xl border transition-all ${
                      b.status === "IDLE" 
                        ? "bg-[#1a1a24] border-[#2a2a3a]" 
                        : "bg-gradient-to-br " + BOT_COLORS[i % BOT_COLORS.length] + " border-white/20"
                    }`}
                  >
                    <div className={`font-bold text-sm ${b.status === "IDLE" ? "text-gray-400" : "text-white"}`}>
                      {b.id}
                    </div>
                    <div className={`text-[10px] mt-1 ${b.status === "IDLE" ? "text-gray-600" : "text-white/70"}`}>
                      {b.status}
                    </div>
                    <div className={`text-xs font-mono mt-0.5 ${b.status === "IDLE" ? "text-gray-500" : "text-white/80"}`}>
                      ({b.x},{b.y})
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </main>
  );
}