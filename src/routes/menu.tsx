import { createFileRoute } from "@tanstack/react-router";
import { AppHeader } from "@/components/AppHeader";
import { RequireAuth } from "@/components/AuthGuard";
import { useState, useEffect } from "react";
import { menuApi, MenuItem } from "@/lib/menu";
import { ArrowLeft, Plus, Trash2, Check, X, Edit2, UtensilsCrossed } from "lucide-react";

export const Route = createFileRoute("/menu")({
  component: () => (<RequireAuth><MenuPage /></RequireAuth>),
});

function MenuPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  
  useEffect(() => {
    const refresh = () => setItems(menuApi.get());
    refresh();
    window.addEventListener("ph_menu_changed", refresh);
    return () => window.removeEventListener("ph_menu_changed", refresh);
  }, []);

  const saveItems = (newItems: MenuItem[]) => {
    setItems(newItems);
    menuApi.save(newItems);
  };

  const categories = Array.from(new Set(items.map(i => i.category)));

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<MenuItem | null>(null);
  const [newCatName, setNewCatName] = useState("");

  const startEdit = (item: MenuItem) => {
    setEditingId(item.id);
    setEditForm({ ...item });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm(null);
  };

  const saveEdit = () => {
    if (!editForm) return;
    const newItems = items.map(i => i.id === editingId ? editForm : i);
    saveItems(newItems);
    setEditingId(null);
    setEditForm(null);
  };

  const removeItem = (id: string) => {
    if (!confirm("Remove this item from menu?")) return;
    saveItems(items.filter(i => i.id !== id));
  };

  const addNewItem = (category: string) => {
    const newItem: MenuItem = {
      id: "item_" + Date.now(),
      label: "New Item",
      price: 99,
      category
    };
    saveItems([...items, newItem]);
    startEdit(newItem);
  };

  const addNewCategory = () => {
    if (!newCatName.trim()) return;
    addNewItem(newCatName.trim());
    setNewCatName("");
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-800">
      <AppHeader />
      <main className="mx-auto max-w-[1000px] px-4 py-8">
        <div className="mb-8 flex items-center gap-4">
          <button onClick={() => window.history.back()} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm transition-colors hover:bg-slate-100 hover:text-indigo-600">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black uppercase text-slate-900 tracking-tight">Menu Manager</h1>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-emerald-700">
                {items.length} Items Total
              </span>
            </div>
            <p className="mt-1 text-sm font-bold text-slate-500">Add, edit, or remove items by category.</p>
          </div>
        </div>

        <div className="space-y-10">
          {categories.map(cat => (
            <div key={cat} className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <UtensilsCrossed className="h-5 w-5 text-indigo-400" />
                  <h2 className="text-xl font-black uppercase text-indigo-600 tracking-tight">{cat}</h2>
                </div>
                <button 
                  onClick={() => addNewItem(cat)}
                  className="flex items-center gap-1.5 rounded-full bg-indigo-50 px-4 py-2 text-xs font-bold uppercase text-indigo-600 transition-colors hover:bg-indigo-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Item
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.filter(i => i.category === cat).map(item => (
                  <div key={item.id} className="relative group flex flex-col justify-center rounded-2xl border border-slate-100 bg-slate-50 p-4 transition-all hover:border-slate-300 hover:shadow-sm">
                    {editingId === item.id && editForm ? (
                      <div className="flex flex-col gap-3">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-slate-400">Item Name</label>
                          <input 
                            type="text" 
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none ring-indigo-100 focus:border-indigo-400 focus:ring-2"
                            value={editForm.label}
                            onChange={(e) => setEditForm({ ...editForm, label: e.target.value })}
                          />
                        </div>
                        <div className="flex gap-3">
                          <div className="flex-1">
                            <label className="text-[10px] font-bold uppercase text-slate-400">Price (₹)</label>
                            <input 
                              type="number" 
                              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none ring-indigo-100 focus:border-indigo-400 focus:ring-2"
                              value={editForm.price}
                              onChange={(e) => setEditForm({ ...editForm, price: parseFloat(e.target.value) || 0 })}
                            />
                          </div>
                          <div className="flex flex-1 items-end gap-2">
                            <button onClick={saveEdit} className="flex h-[38px] flex-1 items-center justify-center rounded-xl bg-emerald-500 text-white hover:bg-emerald-600">
                              <Check className="h-4 w-4" />
                            </button>
                            <button onClick={cancelEdit} className="flex h-[38px] flex-1 items-center justify-center rounded-xl bg-slate-200 text-slate-600 hover:bg-slate-300">
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 pr-8">
                          <div className="font-bold text-slate-800 leading-tight">{item.label}</div>
                          <div className="mt-1 font-black text-emerald-600">₹{item.price.toFixed(2)}</div>
                        </div>
                        
                        <div className="absolute right-3 top-3 flex opacity-0 transition-opacity group-hover:opacity-100 sm:flex-col gap-1">
                          <button onClick={() => startEdit(item)} className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 hover:text-indigo-700">
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => removeItem(item.id)} className="flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-600">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {items.filter(i => i.category === cat).length === 0 && (
                  <div className="col-span-full py-4 text-center text-sm font-bold text-slate-400">
                    No items in this category.
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-3xl bg-white p-6 border border-slate-100 shadow-sm">
          <h3 className="mb-4 text-sm font-black uppercase text-slate-800 tracking-tight">Add New Category</h3>
          <div className="flex flex-wrap gap-3">
            <input 
              type="text" 
              placeholder="E.g., Desserts"
              className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold shadow-sm outline-none ring-indigo-200 focus:border-indigo-400 focus:ring-2"
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addNewCategory()}
            />
            <button onClick={addNewCategory} className="flex items-center gap-2 rounded-xl bg-slate-800 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-slate-900">
              <Plus className="h-4 w-4" /> Add Category
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
