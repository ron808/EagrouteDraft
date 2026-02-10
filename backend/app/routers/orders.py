from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models import Order, Restaurant, Node, Bot
from app.models.order import OrderStatus
from app.models.bot import BotStatus
from app.schemas import OrderCreate, OrderUpdate, OrderResponse, OrderStatusHistory
from app.routers.grid import to_address

router = APIRouter()


def _order_response(o: Order) -> OrderResponse:
    # builds response with LR address format included
    return OrderResponse(
        id=o.id,
        restaurant_id=o.restaurant_id,
        restaurant_name=o.restaurant.name if o.restaurant else None,
        pickup_node_id=o.pickup_node_id,
        pickup_address=to_address(o.pickup_node.x, o.pickup_node.y) if o.pickup_node else "",
        delivery_node_id=o.delivery_node_id,
        delivery_address=to_address(o.delivery_node.x, o.delivery_node.y) if o.delivery_node else "",
        bot_id=o.bot_id,
        bot_name=o.bot.name if o.bot else None,
        status=o.status,
        created_at=o.created_at,
        assigned_at=o.assigned_at,
        picked_up_at=o.picked_up_at,
        delivered_at=o.delivered_at,
    )


@router.get("", response_model=List[OrderResponse])
def get_orders(
    status: Optional[str] = None,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    query = db.query(Order)

    if status:
        try:
            status_enum = OrderStatus(status.upper())
            query = query.filter(Order.status == status_enum)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status: {status}")

    orders = query.order_by(Order.created_at.desc()).limit(limit).all()
    return [_order_response(o) for o in orders]


@router.post("", response_model=OrderResponse, status_code=201)
def create_order(order_data: OrderCreate, db: Session = Depends(get_db)):
    restaurant = db.query(Restaurant).filter(Restaurant.id == order_data.restaurant_id).first()
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    delivery_node = db.query(Node).filter(Node.id == order_data.delivery_node_id).first()
    if not delivery_node:
        raise HTTPException(status_code=404, detail="Delivery node not found")
    if not delivery_node.is_delivery_point:
        raise HTTPException(status_code=400, detail="Selected node is not a valid delivery point")

    order = Order(
        restaurant_id=restaurant.id,
        pickup_node_id=restaurant.node_id,
        delivery_node_id=delivery_node.id,
        status=OrderStatus.PENDING,
    )

    db.add(order)
    db.commit()
    db.refresh(order)

    try_assign_order(order, db)

    return _order_response(order)


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return _order_response(order)


@router.put("/{order_id}", response_model=OrderResponse)
def update_order(order_id: int, update_data: OrderUpdate, db: Session = Depends(get_db)):
    # only pending orders can change delivery location,
    # and delivered/cancelled orders can't be touched at all
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if update_data.delivery_node_id is not None:
        if order.status != OrderStatus.PENDING:
            raise HTTPException(
                status_code=400,
                detail="Can only change delivery location for PENDING orders",
            )
        delivery_node = db.query(Node).filter(Node.id == update_data.delivery_node_id).first()
        if not delivery_node:
            raise HTTPException(status_code=404, detail="Delivery node not found")
        if not delivery_node.is_delivery_point:
            raise HTTPException(status_code=400, detail="Selected node is not a valid delivery point")
        order.delivery_node_id = delivery_node.id

    if update_data.status is not None:
        if order.status in (OrderStatus.DELIVERED, OrderStatus.CANCELLED):
            raise HTTPException(
                status_code=400,
                detail=f"Cannot update order with status {order.status.value}",
            )
        order.status = OrderStatus(update_data.status.value)

    db.commit()
    db.refresh(order)
    return _order_response(order)


@router.delete("/{order_id}", status_code=204)
def cancel_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if order.status not in [OrderStatus.PENDING, OrderStatus.ASSIGNED]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot cancel order with status {order.status.value}",
        )

    # if this was the bot's only active order, set it back to idle
    if order.bot_id:
        other_orders = db.query(Order).filter(
            Order.bot_id == order.bot_id,
            Order.id != order.id,
            Order.status.in_([OrderStatus.ASSIGNED, OrderStatus.PICKED_UP]),
        ).count()

        if other_orders == 0:
            bot = db.query(Bot).filter(Bot.id == order.bot_id).first()
            if bot:
                bot.status = BotStatus.IDLE

    order.status = OrderStatus.CANCELLED
    db.commit()
    return None


@router.get("/{order_id}/history", response_model=List[OrderStatusHistory])
def get_order_history(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    from app.models import OrderStatusHistory as HistoryModel

    history = db.query(HistoryModel).filter(
        HistoryModel.order_id == order_id
    ).order_by(HistoryModel.changed_at.asc()).all()

    return [
        OrderStatusHistory(
            id=h.id,
            order_id=h.order_id,
            old_status=h.old_status,
            new_status=h.new_status,
            changed_at=h.changed_at,
        )
        for h in history
    ]


def try_assign_order(order: Order, db: Session) -> bool:
    # greedy approach, good enough for now
    bots = db.query(Bot).filter(
        Bot.status.in_([BotStatus.IDLE, BotStatus.MOVING])
    ).all()

    for bot in bots:
        current_orders = db.query(Order).filter(
            Order.bot_id == bot.id,
            Order.status.in_([OrderStatus.ASSIGNED, OrderStatus.PICKED_UP]),
        ).count()

        if current_orders < bot.max_capacity:
            order.bot_id = bot.id
            order.status = OrderStatus.ASSIGNED
            order.assigned_at = datetime.utcnow()

            if bot.status == BotStatus.IDLE:
                bot.status = BotStatus.MOVING

            db.commit()
            return True

    return False
