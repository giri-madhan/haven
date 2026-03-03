"use client";

import { useEffect, useState } from "react";
import { Search, PackagePlus, AlertCircle } from "lucide-react";

interface InventoryItem {
  medication_id: string;
  brand_name: string;
  generic_name: string;
  current_stock: number;
}

export default function InventoryDashboard() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const fetchInventory = async () => {
    try {
      // Reusing the search endpoint but with an empty query to get all (need a specific GET ALL endpoint ideally, 
      // but for MVP, we'll patch the search to return top sorted if query is empty)
      const res = await fetch(`http://localhost:4000/api/inventory/search?q=${searchQuery}`);
      if (res.ok) {
         setInventory(await res.json());
      }
    } catch (err) {
      console.error("Failed to fetch inventory", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchInventory();
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);


  // Placeholder manual restock
  const handleRestock = (id: string) => {
    alert(`Restock functionality for item ${id} will be implemented with pessimistic locking and vendor integration in V2.`);
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white mb-1">
            Inventory Management
          </h1>
          <p className="text-secondary text-sm">
            Monitor stock levels and manage restocks
          </p>
        </div>
      </header>

      {/* Top Bar Actions */}
      <div className="flex gap-4 items-center">
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-secondary/50" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-elevated border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all placeholder:text-secondary/50"
            placeholder="Search inventory..."
          />
        </div>
        <button className="px-4 py-2.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 transition-all flex items-center space-x-2">
          <PackagePlus className="w-4 h-4" />
          <span>Add New Item</span>
        </button>
      </div>

      {/* Inventory Table */}
      <div className="flex-1 bg-surface-elevated border border-white/5 rounded-xl overflow-hidden flex flex-col">
        <div className="grid grid-cols-12 gap-4 p-4 border-b border-white/5 bg-white/[0.02] text-xs font-semibold text-secondary uppercase tracking-wider">
          <div className="col-span-5">Medication</div>
          <div className="col-span-3 text-center">Generic</div>
          <div className="col-span-2 text-right">Stock Level</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
             <div className="flex justify-center p-10"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>
          ) : inventory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-secondary/50 space-y-4">
              <AlertCircle className="w-12 h-12 opacity-20" />
              <p>No items found in inventory.</p>
            </div>
          ) : (
            inventory.map((item) => {
              const isLowStock = item.current_stock < 500;
              return (
                <div key={item.medication_id} className="grid grid-cols-12 gap-4 p-4 bg-surface border border-white/5 rounded-lg items-center hover:bg-white/[0.02] transition-colors">
                  <div className="col-span-5">
                    <p className="text-sm font-medium text-white">{item.brand_name}</p>
                  </div>
                  <div className="col-span-3 text-center">
                    <p className="text-xs text-secondary">{item.generic_name}</p>
                  </div>
                  <div className="col-span-2 flex justify-end">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${isLowStock ? 'bg-status-critical/10 text-status-critical' : 'bg-status-success/10 text-status-success'}`}>
                      {item.current_stock}
                    </span>
                  </div>
                  <div className="col-span-2 flex justify-end">
                    <button 
                      onClick={() => handleRestock(item.medication_id)}
                      className="text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                    >
                      Restock
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
