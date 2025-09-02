type OrderStatus = 'payment_verification_pending' | 'pending' | 'ready' | 'delivered';

export const updateOrderStatus = async (orderId: string, status: OrderStatus): Promise<void> => {
  try {
    const response = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    });

    if (!response.ok) {
      throw new Error('Failed to update order status');
    }
  } catch (error) {
    throw new Error(`Error updating order status: ${error.message}`);
  }
};
