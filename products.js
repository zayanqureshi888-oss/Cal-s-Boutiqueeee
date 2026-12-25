/* ==========================================================================
   CALS BOUTIQUE — EDITABLE DATA
   Edit the arrays below to change products, prices, and category tiles.

   PRODUCTS fields
     id           unique slug. Keep it stable after launch (saved carts use it)
     name         product name
     price        number in USD (e.g. 18 or 22.5)
     category     "Mugs & Tumblers" | "Keychains & Magnets" | "Ornaments" | "Apparel & Totes"
     image        photo path. Missing files show an elegant placeholder with the name
     alt          short photo description for screen readers
     description  shown on the card and in the Details popup

   Photos expected in ./images (rename your files to match, or change the path):
     mug-11oz.jpg, tumbler-20oz.jpg, keychain-acrylic-glitter.jpg,
     magnet-set.jpg, ornament-2027.jpg, hoodie-dtf.jpg,
     keychain-faux-leather.jpg, tote-gift.jpg,
     hero.jpg, studio-detail.jpg, our-story.jpg
   ========================================================================== */

window.SITE = {
  email: "hello@calsboutique.com",
  phone: "860-997-7464",
  phoneTel: "+18609977464",
  freeShippingOver: 65
};

window.PRODUCTS = [
  {
    id: "mug-11oz",
    name: "Personalized 11oz Coffee Mug",
    price: 18,
    category: "Mugs & Tumblers",
    image: "images/mug-11oz.jpg",
    alt: "Cream ceramic coffee mug with a custom floral quote",
    description: "Classic ceramic mug with vibrant UV-printed name or custom floral quote."
  },
  {
    id: "tumbler-20oz",
    name: "Engraved Stainless Tumbler",
    price: 34,
    category: "Mugs & Tumblers",
    image: "images/tumbler-20oz.jpg",
    alt: "Matte stainless steel tumbler with laser-engraved lettering",
    description: "20oz insulated tumbler precision laser-engraved for a timeless matte finish."
  },
  {
    id: "keychain-acrylic-glitter",
    name: "Acrylic Glitter Keychain",
    price: 12,
    category: "Keychains & Magnets",
    image: "images/keychain-acrylic-glitter.jpg",
    alt: "Resin keychain with glitter and a colored tassel",
    description: "Hand-poured resin and acrylic glitter keychain with your choice of tassel color and custom lettering. Durable, lightweight, and crafted to order."
  },
  {
    id: "magnet-set",
    name: "Custom Fridge Magnet Set",
    price: 16,
    category: "Keychains & Magnets",
    image: "images/magnet-set.jpg",
    alt: "Set of four square photo magnets on a fridge",
    description: "Set of 4 UV-printed square keepsake magnets perfect for family photos or quotes."
  },
  {
    id: "ornament-2027",
    name: "2027 Holiday Circle Ornament",
    price: 15,
    category: "Ornaments",
    image: "images/ornament-2027.jpg",
    alt: "Round ceramic ornament with satin ribbon on a tree",
    description: "Ceramic keepsake ornament with satin ribbon, custom family name, and 2027 date."
  },
  {
    id: "hoodie-dtf",
    name: "Custom DTF Graphic Hoodie",
    price: 46,
    category: "Apparel & Totes",
    image: "images/hoodie-dtf.jpg",
    alt: "Cozy cream pullover hoodie with custom artwork",
    description: "Cozy cotton-blend pullover featuring crisp, soft-touch direct-to-film custom artwork."
  },
  {
    id: "keychain-faux-leather",
    name: "Engraved Faux Leather Keychain",
    price: 14,
    category: "Keychains & Magnets",
    image: "images/keychain-faux-leather.jpg",
    alt: "Stitched brown vegan leather keychain with etched initials",
    description: "Warm stitched vegan leather strap etched with initials, dates, or short coordinates."
  },
  {
    id: "tote-gift",
    name: "Personalized Gift Tote",
    price: 22,
    category: "Apparel & Totes",
    image: "images/tote-gift.jpg",
    alt: "Natural canvas tote bag with a floral monogram",
    description: "Heavyweight canvas tote bag customized with name or floral monogram for everyday errands."
  }
];

/* Category strip tiles on the homepage. "category" must match a PRODUCTS category. */
window.CATEGORY_TILES = [
  { label: "Custom Mugs", category: "Mugs & Tumblers", image: "images/mug-11oz.jpg", alt: "Custom ceramic mugs" },
  { label: "2027 Ornaments", category: "Ornaments", image: "images/ornament-2027.jpg", alt: "Holiday 2027 circle ornaments" },
  { label: "Keychains", category: "Keychains & Magnets", image: "images/keychain-acrylic-glitter.jpg", alt: "Personalized keychains" },
  { label: "Totes & Apparel", category: "Apparel & Totes", image: "images/tote-gift.jpg", alt: "Personalized tote bags and hoodies" }
];
