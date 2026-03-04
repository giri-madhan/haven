"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Trash2, Pill } from "lucide-react";

export interface PrescriptionItem {
  inventory_id: string;
  item_name: string;
  stock_quantity: number;
  prescribed_qty: number;
  dosage: string;
}

interface InventoryItem {
  medication_id: string;
  brand_name: string;
  generic_name: string;
  current_stock: number;
}

interface RxBuilderProps {
  prescriptions: PrescriptionItem[];
  onChange: (items: PrescriptionItem[]) => void;
}

export default function RxBuilder({ prescriptions, onChange }: RxBuilderProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<InventoryItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const fetchResults = async () => {
      if (searchQuery.length < 2) {
        setSearchResults([]);
        return;
      }
      setIsSearching(true);
      try {
        const res = await fetch(`http://localhost:4000/api/inventory/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } catch (err) {
        console.error("Failed to search inventory", err);
      } finally {
        setIsSearching(false);
      }
    };

    const debounce = setTimeout(fetchResults, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const handleAddItem = (item: InventoryItem) => {
    if (prescriptions.find(p => p.inventory_id === item.medication_id)) return; // Already added

    onChange([
      ...prescriptions,
      {
        inventory_id: item.medication_id,
        item_name: item.brand_name,
        stock_quantity: item.current_stock,
        prescribed_qty: 1,
        dosage: "1-0-1",
      },
    ]);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleRemoveItem = (id: string) => {
    onChange(prescriptions.filter(p => p.inventory_id !== id));
  };

  const handleUpdateItem = (id: string, field: keyof PrescriptionItem, value: string | number) => {
    onChange(
      prescriptions.map(p =>
        p.inventory_id === id ? { ...p, [field]: value } : p
      )
    );
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
          <Search className={`w-4 h-4 ${isSearching ? "text-primary animate-pulse" : "text-secondary"}`} />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search inventory (e.g. Paracetamol)..."
          className="w-full bg-surface border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-secondary/50 focus:outline-none focus:border-primary/50"
        />

        {/* Search Dropdown */}
        {searchResults.length > 0 && searchQuery.length >= 2 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-surface-elevated border border-white/10 rounded-lg shadow-xl overflow-hidden z-10 max-h-60 overflow-y-auto">
            {searchResults.map(item => (
              <button
                key={item.medication_id}
                onClick={() => handleAddItem(item)}
                className="w-full flex items-center justify-between p-3 hover:bg-white/[0.04] border-b border-white/5 last:border-0 text-left transition-colors"
                disabled={item.current_stock <= 0}
              >
                <div>
                  <p className="text-sm font-medium text-white">{item.brand_name}</p>
                  <p className="text-xs text-secondary mt-0.5">
                    Stock: <span className={item.current_stock > 0 ? "text-status-success" : "text-status-critical"}>
                      {item.current_stock}
                    </span>
                  </p>
                </div>
                <Plus className="w-4 h-4 text-primary" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Selected Items */}
      {prescriptions.length > 0 && (
        <div className="space-y-3 mt-4">
          <div className="flex items-center space-x-2 text-white text-sm font-medium mb-2">
            <Pill className="w-4 h-4 text-purple-400" />
            <span>Prescription List</span>
          </div>
          {prescriptions.map(p => (
            <div key={p.inventory_id} className="flex gap-3 bg-surface p-3 rounded-lg border border-white/5 items-center">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{p.item_name}</p>
                <p className="text-xs text-secondary truncate">In Stock: {p.stock_quantity}</p>
              </div>

              {/* Dosage Input */}
              <div className="w-24">
                <label className="text-[10px] uppercase text-secondary font-medium tracking-wider mb-1 block">Dosage</label>
                <input
                  type="text"
                  value={p.dosage}
                  onChange={e => handleUpdateItem(p.inventory_id, 'dosage', e.target.value)}
                  className="w-full bg-background border border-white/10 rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-primary/50 text-center"
                />
              </div>

              {/* Quantity Input */}
              <div className="w-16">
                <label className="text-[10px] uppercase text-secondary font-medium tracking-wider mb-1 block">Qty</label>
                <input
                  type="number"
                  min="1"
                  max={p.stock_quantity}
                  value={p.prescribed_qty}
                  onChange={e => handleUpdateItem(p.inventory_id, 'prescribed_qty', parseInt(e.target.value) || 1)}
                  className="w-full bg-background border border-white/10 rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-primary/50 text-center"
                />
              </div>

              {/* Remove Action */}
              <button
                onClick={() => handleRemoveItem(p.inventory_id)}
                className="p-2 hover:bg-status-critical/10 text-secondary hover:text-status-critical rounded transition-colors ml-1 mt-4"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
