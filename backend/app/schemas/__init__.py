from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum


class OrderStatusEnum(str, Enum):
    PENDING = "PENDING"
    ASSIGNED = "ASSIGNED"
    PICKED_UP = "PICKED_UP"
    DELIVERED = "DELIVERED"
    CANCELLED = "CANCELLED"


class BotStatusEnum(str, Enum):
    IDLE = "IDLE"
    MOVING = "MOVING"
    PICKING_UP = "PICKING_UP"
    DELIVERING = "DELIVERING"


class NodeBase(BaseModel):
    x: int
    y: int
    is_delivery_point: bool = False


class NodeResponse(NodeBase):
    id: int
    address: str = ""

    class Config:
        from_attributes = True


class RestaurantResponse(BaseModel):
    id: int
    name: str
    node_id: int
    x: Optional[int] = None
    y: Optional[int] = None
    address: str = ""

    class Config:
        from_attributes = True


class BotResponse(BaseModel):
    id: int
    name: str
    status: BotStatusEnum
    current_node_id: Optional[int]
    x: Optional[int] = None
    y: Optional[int] = None
    max_capacity: int
    current_order_count: int = 0
    available_capacity: int = 3

    class Config:
        from_attributes = True


class BlockedEdgeResponse(BaseModel):
    id: int
    from_node_id: int
    to_node_id: int

    class Config:
        from_attributes = True


class OrderCreate(BaseModel):
    restaurant_id: int
    delivery_node_id: int


class OrderUpdate(BaseModel):
    delivery_node_id: Optional[int] = None
    status: Optional[OrderStatusEnum] = None


class OrderResponse(BaseModel):
    id: int
    restaurant_id: int
    restaurant_name: Optional[str] = None
    pickup_node_id: int
    pickup_address: str = ""
    delivery_node_id: int
    delivery_address: str = ""
    bot_id: Optional[int] = None
    bot_name: Optional[str] = None
    status: OrderStatusEnum
    created_at: Optional[datetime] = None
    assigned_at: Optional[datetime] = None
    picked_up_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class OrderStatusHistory(BaseModel):
    id: int
    order_id: int
    old_status: Optional[str]
    new_status: str
    changed_at: datetime

    class Config:
        from_attributes = True


class GridResponse(BaseModel):
    nodes: List[NodeResponse]
    restaurants: List[RestaurantResponse]
    blocked_edges: List[BlockedEdgeResponse]
    delivery_points: List[NodeResponse]


class SimulationStatus(BaseModel):
    is_running: bool
    tick_count: int
    total_orders: int
    pending_orders: int
    delivered_orders: int
    active_bots: int
