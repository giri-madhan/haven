"use client";

import { useDroppable } from "@dnd-kit/core";
import { AnimatePresence } from "framer-motion";

export default function DroppableColumn({ 
  id, 
  children,
  className
}: { 
  id: string, 
  children: React.ReactNode,
  className?: string
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: id,
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        p-4 flex-1 flex flex-col overflow-y-auto space-y-3 transition-colors duration-200
        ${isOver ? "bg-white/[0.03] ring-1 ring-inset ring-white/10" : ""}
        ${className || ""}
      `}
    >
      <AnimatePresence mode="popLayout">
        {children}
      </AnimatePresence>
    </div>
  );
}
