export interface MenuItem {
  id: string;
  label: string;
  price: number;
  category: string;
}

export const DEFAULT_MENU: MenuItem[] = [
  { id: "veg_momos", label: "Veg Momos", price: 119, category: "Momos" },
  { id: "schezwan_momos", label: "Pan Tossed Schezwan Momos", price: 149, category: "Momos" },
  { id: "french_fries", label: "French Fries", price: 99, category: "Fries" },
  { id: "masala_fries", label: "Masala Fries", price: 119, category: "Fries" },
  { id: "crinkle_fries", label: "Crinkle Cut Fries", price: 129, category: "Fries" },
  { id: "peri_peri_fries", label: "Peri Peri Fries", price: 139, category: "Fries" },
  { id: "loaded_fries", label: "Loaded Fries", price: 169, category: "Fries" },
  { id: "mexican_loaded_fries", label: "Mexican Loaded Fries", price: 189, category: "Fries" },
  { id: "honey_chilli_fries", label: "Honey Chilli Fries", price: 199, category: "Fries" },
  { id: "potato_wedges", label: "Potato Wedges", price: 99, category: "Sides" },
  { id: "peri_peri_wedges", label: "Peri Peri Wedges", price: 129, category: "Sides" },
  { id: "onion_rings", label: "Onion Rings", price: 129, category: "Sides" },
  { id: "punjabi_samosa", label: "Punjabi Samosa", price: 79, category: "Sides" },
  { id: "potato_cheese_shots", label: "Potato Cheese Nugget Shotz", price: 149, category: "Cheese Bites" },
  { id: "jalapeno_cheese_pops", label: "Jalapeno Cheese Pops", price: 169, category: "Cheese Bites" },
  { id: "classic_nachos", label: "Classic Nachos", price: 129, category: "Nachos" },
  { id: "cheesy_nachos_supreme", label: "Cheesy Nachos Supreme", price: 149, category: "Nachos" },
  { id: "loaded_nachos_fiesta", label: "Loaded Nachos Fiesta", price: 189, category: "Nachos" },
  { id: "butter_blast_corn", label: "Butter Blast Corn Cup", price: 89, category: "Quick Bites" },
  { id: "masala_corn_craze", label: "Masala Corn Craze", price: 99, category: "Quick Bites" },
  { id: "cheesy_corn_overload", label: "Cheesy Corn Overload", price: 129, category: "Quick Bites" },
  { id: "classic_popcorn", label: "Classic Movie Night Popcorn", price: 79, category: "Popcorn" },
  { id: "cheese_burst_popcorn", label: "Cheese Burst Popcorn", price: 99, category: "Popcorn" },
  { id: "peri_peri_popcorn", label: "Peri Peri Popcorn", price: 99, category: "Popcorn" },
  { id: "black_current_mojito", label: "Black Current Mojito", price: 119, category: "Mojitos" },
  { id: "blue_lagoon_mojito", label: "Blue Lagoon Mojito", price: 129, category: "Mojitos" },
  { id: "green_apple_mojito", label: "Green Apple Mojito", price: 129, category: "Mojitos" },
  { id: "solo_gamer_combo", label: "Solo Gamer Combo", price: 199, category: "Combos" },
  { id: "momo_combo", label: "Momo Combo", price: 249, category: "Combos" },
  { id: "schezwan_combo", label: "Schezwan Combo", price: 279, category: "Combos" },
  { id: "loaded_fries_combo", label: "Loaded Fries Combo", price: 299, category: "Combos" },
  { id: "cheese_lover_combo", label: "Cheese Lover Combo", price: 299, category: "Combos" },
  { id: "sharing_combo", label: "Sharing Combo", price: 449, category: "Combos" },
];

export const menuApi = {
  get: (): MenuItem[] => {
    try {
      const data = localStorage.getItem("ph_menu_items");
      if (data) return JSON.parse(data);
    } catch (e) {}
    return DEFAULT_MENU;
  },
  save: (items: MenuItem[]) => {
    localStorage.setItem("ph_menu_items", JSON.stringify(items));
    window.dispatchEvent(new Event("ph_menu_changed"));
  }
};
