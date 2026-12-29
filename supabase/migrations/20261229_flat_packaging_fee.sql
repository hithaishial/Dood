-- Standardize takeaway packaging fee to flat ₹5 per item
update menu_items set packaging_charge = 5 where packaging_charge is distinct from 5;
