"use client";
import type { BlockedEdge, Bot, Node, Restaurant } from "@/lib/types";

export type GridProps = {
  nodes: Node[];
  restaurants: Restaurant[];
  blockedEdges: BlockedEdge[];
  bots: Bot[];
};

const CELL_SIZE = 44;

const RESTAURANT_EMOJI: Record<string, string> = {
  RAMEN: "🍜",
  CURRY: "🍛",
  PIZZA: "🍕",
  SUSHI: "🍣",
};

const BOT_COLORS = [
  "from-indigo-500 to-blue-500",
  "from-violet-500 to-purple-500",
  "from-fuchsia-500 to-pink-500",
  "from-cyan-500 to-teal-500",
  "from-amber-500 to-orange-500",
];

export default function Grid({ nodes, restaurants, blockedEdges, bots }: GridProps) {
  void blockedEdges;

  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const minX = xs.length ? Math.min(...xs) : 0;
  const maxX = xs.length ? Math.max(...xs) : 0;
  const minY = ys.length ? Math.min(...ys) : 0;
  const maxY = ys.length ? Math.max(...ys) : 0;

  const nodeByXY = new Map<string, Node>();
  for (const n of nodes) nodeByXY.set(`${n.x},${n.y}`, n);

  const restaurantByNodeId = new Map<number, Restaurant>();
  for (const r of restaurants) restaurantByNodeId.set(r.node_id, r);

  const botByNodeId = new Map<number, Bot>();
  for (const b of bots) botByNodeId.set(b.current_node_id, b);

  const rows: Array<Array<Node | null>> = [];
  for (let y = minY; y <= maxY; y++) {
    const row: Array<Node | null> = [];
    for (let x = minX; x <= maxX; x++) row.push(nodeByXY.get(`${x},${y}`) ?? null);
    rows.push(row);
  }

  return (
    <div className="inline-block rounded-2xl bg-gradient-to-br from-[#0d0d14] to-[#12121a] border border-[#1e1e2e] p-5 shadow-2xl">
      <div className="grid gap-1.5"
        style={{
          gridTemplateColumns: `auto repeat(${maxX - minX + 1}, ${CELL_SIZE}px) auto`
        }}>
        {/* Top-left corner (empty) */}
        <div className="w-[20px] h-[20px]" />
        {/* X-axis (column numbers) */}
        {Array.from({ length: maxX - minX + 1 }).map((_, i) => (
          <div key={`col-num-${i}`} className="text-gray-500 text-xs text-center pb-2">
            {minX + i}
          </div>
        ))}
        {/* Top-right corner (empty) */}
        <div className="w-[20px] h-[20px]" />

        {rows.flatMap((row, rowIdx) => [
          // Y-axis (row number) - Left
          <div key={`row-num-left-${rowIdx}`} className="text-gray-500 text-xs text-right pr-2 self-center">
            {minY + rowIdx}
          </div>,
          ...row.map((node, colIdx) => {
            if (!node) {
              return (
                <div
                  key={`empty-${rowIdx}-${colIdx}`}
                  className="rounded-lg bg-[#0a0a10] border border-[#15151f]"
                  style={{ width: CELL_SIZE, height: CELL_SIZE }}
                />
              );
            }

            const isDelivery = node.is_delivery_point;
            const restaurant = restaurantByNodeId.get(node.id);
            const bot = botByNodeId.get(node.id);

            return (
              <div
                key={node.id}
                className={`
                  relative rounded-lg border flex items-center justify-center
                  transition-all duration-300 ease-out
                  ${bot
                    ? "border-white/30 shadow-lg scale-105 z-10"
                    : restaurant
                      ? "bg-orange-500/10 border-orange-500/30"
                      : isDelivery
                        ? "bg-emerald-500/10 border-emerald-500/20"
                        : "bg-[#111118] border-[#1a1a24] hover:border-[#2a2a3a]"
                  }
                `}
                style={{ width: CELL_SIZE, height: CELL_SIZE }}
                title={`${node.address} (${node.x},${node.y})${restaurant ? ` • ${restaurant.name}` : ""}${isDelivery ? " • House" : ""}${bot ? ` • Bot ${bot.id}` : ""}`}
              >
                {bot ? (
                  <div className={`
                    w-8 h-8 rounded-full bg-gradient-to-br ${BOT_COLORS[(bot.id - 1) % BOT_COLORS.length]}
                    flex items-center justify-center text-white font-bold text-sm
                    shadow-lg animate-pulse
                  `}>
                    {bot.id}
                  </div>
                ) : restaurant ? (
                  <span className="text-xl">{RESTAURANT_EMOJI[restaurant.name] || "🍴"}</span>
                ) : isDelivery ? (
                  <span className="text-lg opacity-80">🏠</span>
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2a2a3a]" />
                )}
              </div>
            );
          }),
          // Y-axis (row number) - Right
          <div key={`row-num-right-${rowIdx}`} className="text-gray-500 text-xs text-left pl-2 self-center">
            {minY + rowIdx}
          </div>,
        ])}
      </div>

      {/* Legend */}
      <div className="flex gap-5 mt-4 justify-center text-xs text-gray-400">
        <span className="flex items-center gap-1.5">🏠 House</span>
        <span className="flex items-center gap-1.5">🍜 Restaurant</span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-full bg-gradient-to-br from-indigo-500 to-blue-500 text-[10px] flex items-center justify-center text-white">1</span>
          Bot
        </span>
      </div>
    </div>
  );
}