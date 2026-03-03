"use client";

import { useEffect } from "react";
import { io } from "socket.io-client";
import { useQueueStore } from "../store/queue";

export default function SocketProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { setQueue, handleSocketEvent } = useQueueStore();

  useEffect(() => {
    // Connect to the backend
    const socket = io("http://localhost:4000", {
      reconnectionDelayMax: 10000,
    });

    socket.on("connect", () => {
      console.log("Connected to HMS Realtime Server");
      
      // On connect/reconnect, fail-safe fetch the entire queue via REST
      fetch("http://localhost:4000/api/patients/queue")
        .then(res => res.json())
        .then(data => setQueue(data))
        .catch(err => console.error("Failed to fetch initial queue", err));
    });

    // Listen for live delta updates
    socket.on("queue_update", (event) => {
      console.log("Live Update:", event);
      handleSocketEvent(event);
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
    };
  }, [setQueue, handleSocketEvent]);

  return <>{children}</>;
}
