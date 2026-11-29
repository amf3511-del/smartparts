/* =============================================================
   DEMO CATALOG
   Copied from the SmartParts app's demo data
   (supabase/migrations/20261115000003_seed_demo_data.sql).
   The shops are fictional. Prices are sample prices.
   Selling price = cheapest available shop price + default margin.
   ============================================================= */
window.SMARTPARTS_DATA = (() => {
  const MARGIN = 0.20;        // default margin in the demo database
  const DELIVERY_FEE = 1.0;   // default delivery fee in the demo database (BD)

  const shops = {
    s1: { name: "Gulf Line Auto Parts (Demo)", area: "Sitra" },
    s2: { name: "Pearl Road Spare Parts (Demo)", area: "Tubli" },
  };

  const cars = [
    { id: "v1", make: "Toyota", model: "Camry", years: "2012–2017", engine: "2.5L" },
    { id: "v2", make: "Toyota", model: "Camry", years: "2018–2024", engine: "2.5L" },
    { id: "v3", make: "Honda", model: "Accord", years: "2013–2017", engine: "2.4L" },
    { id: "v4", make: "Honda", model: "Accord", years: "2018–2022", engine: "1.5L Turbo" },
  ];

  // [id, name, brand, category, description, fits[], easyToConfuse, offers{shop: [price, available]}]
  const raw = [
    ["p1", "Front Brake Pads", "Akebono", "Brakes", "Ceramic front brake pad set for Toyota Camry 2012–2017. Low dust and quiet braking.", ["v1"], true, { s1: [16.5, true] }],
    ["p2", "Front Brake Pads", "Akebono", "Brakes", "Ceramic front brake pad set for Toyota Camry 2018–2024. Not compatible with older Camry models.", ["v2"], true, { s1: [18.0, true], s2: [17.2, true] }],
    ["p3", "Front Brake Pads", "Honda Genuine", "Brakes", "Original front brake pad set for Honda Accord 2013–2017.", ["v3"], true, { s2: [19.5, true] }],
    ["p4", "Front Brake Pads", "Honda Genuine", "Brakes", "Original front brake pad set for Honda Accord 2018–2022. Not compatible with older Accord models.", ["v4"], true, { s2: [21.0, true] }],
    ["p5", "Rear Brake Pads", "Toyota Genuine", "Brakes", "Original rear brake pad set for Toyota Camry 2018–2024.", ["v2"], true, { s1: [15.0, true] }],
    ["p6", "Front Brake Disc", "Brembo", "Brakes", "Front brake disc (one piece) for Honda Accord 2018–2022.", ["v4"], false, { s2: [24.0, true] }],
    ["p7", "Oil Filter", "Toyota Genuine", "Filters", "Original oil filter for Toyota Camry 2.5L. Replace at every oil change.", ["v1", "v2"], false, { s1: [2.8, true], s2: [3.1, true] }],
    ["p8", "Oil Filter", "Honda Genuine", "Filters", "Original oil filter for Honda Accord. Replace at every oil change.", ["v3", "v4"], false, { s2: [2.9, true] }],
    ["p9", "Engine Air Filter", "Denso", "Filters", "Engine air filter for Toyota Camry 2018–2024.", ["v2"], false, { s1: [6.5, true] }],
    ["p10", "Engine Air Filter", "Bosch", "Filters", "Engine air filter for Honda Accord 2018–2022 (1.5L Turbo).", ["v4"], false, { s2: [7.0, true] }],
    ["p11", "Cabin AC Filter", "Denso", "Filters", "Activated carbon cabin filter for Toyota Camry. Reduces dust and odors.", ["v1", "v2"], false, { s1: [5.2, true] }],
    ["p12", "Cabin AC Filter", "Bosch", "Filters", "Cabin filter for Honda Accord.", ["v3", "v4"], false, { s2: [5.5, true] }],
    ["p13", "Spark Plug (Iridium)", "Denso", "Ignition", "Iridium spark plug for Toyota Camry 2012–2017 2.5L. Price is for one plug; the engine needs 4.", ["v1"], false, { s1: [4.5, true] }],
    ["p14", "Spark Plug (Iridium)", "NGK", "Ignition", "Laser iridium spark plug for Honda Accord 2013–2017 2.4L. Price is for one plug; the engine needs 4.", ["v3"], false, { s2: [4.8, true] }],
    ["p15", "Ignition Coil", "Denso", "Ignition", "Ignition coil for Toyota Camry 2018–2024 2.5L. Price is for one coil.", ["v2"], false, { s1: [22.0, true] }],
    ["p16", "Front Shock Absorber", "KYB", "Suspension", "Front gas shock absorber for Toyota Camry 2012–2017. Price is for one side.", ["v1"], false, { s1: [28.0, true] }],
    ["p17", "Front Stabilizer Link", "Moog", "Suspension", "Front stabilizer (sway bar) link for Honda Accord 2018–2022. Price is for one side.", ["v4"], false, { s2: [8.5, true] }],
    ["p18", "Car Battery 12V 70Ah", "Bosch", "Electrical", "Maintenance-free 12V 70Ah battery. Fits Camry and Accord models listed.", ["v1", "v2", "v3", "v4"], false, { s1: [42.0, true], s2: [39.5, false] }],
    ["p19", "Wiper Blade Set", "Bosch", "Electrical", "Front wiper blade set (driver + passenger) for Toyota Camry.", ["v1", "v2"], false, { s1: [6.0, true] }],
    ["p20", "Headlight Bulb H11", "Philips", "Electrical", "H11 low beam headlight bulb for Honda Accord 2013–2017. Price is for one bulb.", ["v3"], false, { s2: [4.0, false] }],
  ];

  const parts = raw.map(([id, name, brand, category, description, fits, easyToConfuse, offers]) => {
    // Cheapest shop that has the part available (same rule as the app)
    const best = Object.entries(offers)
      .filter(([, [, available]]) => available)
      .sort((a, b) => a[1][0] - b[1][0])[0];
    return {
      id, name, brand, category, description, fits, easyToConfuse,
      inStock: Boolean(best),
      shopId: best ? best[0] : null,
      price: best ? Math.round(best[1][0] * (1 + MARGIN) * 1000) / 1000 : null,
    };
  });

  const formatBD = (n) => `${n.toFixed(3)} BD`;
  const carLabel = (c) => `${c.make} ${c.model} ${c.years} (${c.engine})`;

  return { shops, cars, parts, DELIVERY_FEE, formatBD, carLabel };
})();
