/**
 * useSocket – Global Socket.IO hook for real-time synchronization.
 * 
 * Listens for server events and triggers refetch callbacks.
 * Use this in any tab/module that needs to react to changes made in other tabs.
 */
import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

let globalSocket: Socket | null = null;

function getSocket(): Socket {
  if (!globalSocket) {
    globalSocket = io(window.location.origin, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return globalSocket;
}

interface UseSocketOptions {
  /** Called when any order is created, updated, approved, etc. */
  onOrderUpdate?: (data: any) => void;
  /** Called when inventory/rolls change */
  onInventoryUpdate?: (data: any) => void;
  /** Called when shipping orders change */
  onShippingUpdate?: (data: any) => void;
}

export function useSocket(options: UseSocketOptions) {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const socket = getSocket();

    const handleOrderUpdate = (data: any) => {
      optionsRef.current.onOrderUpdate?.(data);
    };
    const handleInventoryUpdate = (data: any) => {
      optionsRef.current.onInventoryUpdate?.(data);
    };
    const handleShippingUpdate = (data: any) => {
      optionsRef.current.onShippingUpdate?.(data);
    };

    socket.on('order_updated', handleOrderUpdate);
    socket.on('inventory_updated', handleInventoryUpdate);
    socket.on('shipping_updated', handleShippingUpdate);

    return () => {
      socket.off('order_updated', handleOrderUpdate);
      socket.off('inventory_updated', handleInventoryUpdate);
      socket.off('shipping_updated', handleShippingUpdate);
    };
  }, []);
}
