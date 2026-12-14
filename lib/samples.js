const rows = [
  ['Ayurveda','Golden Turmeric Powder','Finely ground turmeric · 100 g',149,199],
  ['Ayurveda','Neem Bath Bars','Herbal soap · 2 × 100 g',179],
  ['Beauty','Rose Satin Lipstick','Rose pink · 4 g',299,399],
  ['Beauty','Petal Powder Blush','Coral pink with mirror · 8 g',349],
  ['Skincare','Aloe Vera Gel','Lightweight gel · 150 ml',199,249],
  ['Skincare','Citrus Face Serum','Dropper bottle · 30 ml',449],
  ['Haircare','Amla Hair Oil','Botanical hair oil · 200 ml',249,299],
  ['Haircare','Wooden Detangling Comb','Wide teeth · 14 cm',159],
  ['Wellness','Sage Yoga Mat','Textured finish · 6 mm thick',799,999],
  ['Wellness','Lavender Sleep Mask','Soft satin · Adjustable strap',229],
  ['Home & Kitchen','Hammered Copper Bottle','Screw cap · 1 litre',599,799],
  ['Home & Kitchen','Speckled Ceramic Mug','Warm ivory · 350 ml',279],
  ['Fashion','Botanical Canvas Tote','Cotton canvas · 38 × 42 cm',399,499],
  ['Fashion','Indigo Block Print Scarf','Cotton with tassels · 180 cm',549],
  ['Grocery','Whole Almonds','Raw and unsalted · 250 g',299,349],
  ['Grocery','Golden Honey','Glass jar · 500 g',349]
];

export const samples = rows.map(([category,name,description,price,originalPrice], tile) => ({
  _id: 'sample-' + tile, category, name, description, price, originalPrice, tile, sample:true
}));

