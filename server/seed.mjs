// Data katalog komprehensif suku cadang motor (80 komponen lintas 10 kelompok sistem kendaraan dengan 18 foto komponen spesifik).
const demoParts = [
  // MP-001 s.d. MP-024
  ['MP-001', 'Busi Iridium CPR9EA-9', 'Pengapian & Injeksi', 'NGK', 'Matic 110 cc (Beat, Scoopy, Genio)', 85000, 28, 5, 'busi'],
  ['MP-002', 'Kampas Rem Cakram Depan', 'Pengereman', 'Nissin', 'Matic 125 cc (Vario 125, Freego)', 65000, 4, 5, 'kampas-rem'],
  ['MP-003', 'Filter Udara Viscous Element', 'Filter & Pelumas', 'AHM', 'Matic 150 cc (Vario 150, PCX 150)', 48000, 16, 5, 'filter-udara'],
  ['MP-004', 'Piston Kit Standar 50 mm', 'Mesin & Ruang Bakar', 'FIM Izumi', 'Bebek 110 cc (Revo FI, Blade 110)', 125000, 10, 3, 'piston'],
  ['MP-005', 'Bearing Roda Depan 6201-2RS', 'Kaki-kaki & Roda', 'SKF', 'Bebek 125 cc (Supra X 125, Kharisma)', 35000, 21, 6, 'laher'],
  ['MP-006', 'Gear Belakang 428-42T Baja', 'Transmisi & Rantai', 'SSS Racing', 'Sport 150 cc (CB150R, Vixion)', 96000, 8, 3, 'gear'],
  ['MP-007', 'Busi Standar Nickel U24ESR-N', 'Pengapian & Injeksi', 'Denso', 'Bebek 110 cc (Revo FI, Vega Force)', 25000, 46, 10, 'busi'],
  ['MP-008', 'Kampas Rem Cakram Belakang', 'Pengereman', 'Bendix', 'Sport 150 cc (CBR150R, R15, GSX-R150)', 72000, 0, 4, 'kampas-rem'],
  ['MP-009', 'Filter Udara High-Flow Sport', 'Filter & Pelumas', 'Ferrox', 'Sport 150 cc (CB150R, Vixion, GSX)', 68000, 14, 4, 'filter-udara'],
  ['MP-010', 'Piston Kit Oversize 0.50 (53.9 mm)', 'Mesin & Ruang Bakar', 'NPP', 'Bebek 125 cc (Supra X 125, Jupiter Z1)', 154000, 6, 2, 'piston'],
  ['MP-011', 'Laher Roda Belakang 6301-2RS', 'Kaki-kaki & Roda', 'Koyo', 'Matic 125 cc (Vario 125, Mio M3)', 39500, 3, 4, 'laher'],
  ['MP-012', 'Gear Depan 428-14T Hardened', 'Transmisi & Rantai', 'TK Racing', 'Bebek 125 cc (Supra X 125, Smash FI)', 42000, 18, 5, 'gear'],
  ['MP-013', 'Piston Kit Forged 58 mm', 'Mesin & Ruang Bakar', 'BRT', 'Matic 155 cc (NMAX 155, Aerox 155)', 245000, 7, 2, 'piston'],
  ['MP-014', 'Filter Udara Kertas Lipat OEM', 'Filter & Pelumas', 'YGP', 'Matic 155 cc (NMAX 155, Aerox 155)', 54000, 22, 5, 'filter-udara'],
  ['MP-015', 'Ring Piston Set Standar 52.4 mm', 'Mesin & Ruang Bakar', 'Riken', 'Matic 125 cc (Vario 125, Lexi 125)', 62000, 15, 4, 'piston'],
  ['MP-016', 'Filter Udara Busa Double Layer', 'Filter & Pelumas', 'Aspira', 'Bebek 110 cc (Revo FI, Vega Force)', 38000, 19, 5, 'filter-udara'],
  ['MP-017', 'Busi Laser Iridium CR8EIA-9', 'Pengapian & Injeksi', 'NGK', 'Sport 150 cc (CBR150R, R15, GSX-R150)', 118000, 12, 3, 'busi'],
  ['MP-018', 'Busi Twin-Tip Nickel X24EPR-U9', 'Pengapian & Injeksi', 'Denso', 'Matic 125 cc (Vario 125, Freego)', 36000, 32, 8, 'busi'],
  ['MP-019', 'Kampas Rem Tromol Belakang', 'Pengereman', 'Federal Parts', 'Matic 110 cc (Beat, Scoopy, Genio)', 45000, 24, 6, 'kampas-rem'],
  ['MP-020', 'Kampas Rem Cakram Ceramic Depan', 'Pengereman', 'Elig', 'Matic 155 cc (NMAX 155, Aerox 155)', 95000, 9, 3, 'kampas-rem'],
  ['MP-021', 'Paket Gear Set 428H (14T/43T)', 'Transmisi & Rantai', 'Sinnob', 'Sport 150 cc (CB150R, Vixion)', 215000, 5, 2, 'gear'],
  ['MP-022', 'Gear Belakang 428-36T Baja', 'Transmisi & Rantai', 'Indoparts', 'Bebek 110 cc (Revo FI, Blade 110)', 64000, 11, 3, 'gear'],
  ['MP-023', 'Bearing Kruk As 6305 C3 High-Speed', 'Mesin & Ruang Bakar', 'NTN', 'Matic 150 cc (Vario 150, PCX 150)', 78000, 13, 4, 'laher'],
  ['MP-024', 'Bearing Leher Kemudi (Komstir Set)', 'Suspensi & Kemudi', 'FAG', 'Sport 150 cc (CB150R, Vixion, GSX)', 112000, 2, 3, 'laher'],

  // Mesin & Ruang Bakar (MP-025 s.d. MP-032) -> blok-silinder, noken-as, rantai
  ['MP-025', 'Blok Silinder Assy 57.3 mm', 'Mesin & Ruang Bakar', 'AHM', 'Matic 150 cc (Vario 150, PCX 150)', 385000, 5, 2, 'blok-silinder'],
  ['MP-026', 'Noken As (Camshaft) Standar', 'Mesin & Ruang Bakar', 'YGP', 'Matic 155 cc (NMAX 155, Aerox 155)', 195000, 8, 2, 'noken-as'],
  ['MP-027', 'Klep Set In & Ex (Valve Set)', 'Mesin & Ruang Bakar', 'NPP', 'Matic 110 cc (Beat, Scoopy, Genio)', 74000, 17, 4, 'noken-as'],
  ['MP-028', 'Rantai Keteng (Cam Chain) 90L', 'Mesin & Ruang Bakar', 'DID', 'Bebek 125 cc (Supra X 125, Jupiter Z1)', 68000, 14, 4, 'rantai'],
  ['MP-029', 'Tensioner Lifter Assy Keteng', 'Mesin & Ruang Bakar', 'AHM', 'Sport 150 cc (CB150R, CBR150R)', 86000, 9, 3, 'noken-as'],
  ['MP-030', 'Paking Top Set (Gasket Cylinder)', 'Mesin & Ruang Bakar', 'Fuboru', 'Matic 125 cc (Vario 125, Lexi 125)', 42000, 25, 6, 'blok-silinder'],
  ['MP-031', 'Stang Seher (Connecting Rod Kit)', 'Mesin & Ruang Bakar', 'TKRJ', 'Sport 150 cc (Vixion, R15, MX King)', 175000, 6, 2, 'noken-as'],
  ['MP-032', 'Seal Klep Viton Tahan Panas (Set)', 'Mesin & Ruang Bakar', 'NOK Corteco', 'Semua Tipe Motor 4-Tak', 28000, 40, 10, 'noken-as'],

  // CVT & Penggerak Matic (MP-033 s.d. MP-041) -> vbelt, roller-cvt, kampas-ganda
  ['MP-033', 'V-Belt CVT Kevlar Reinforced', 'CVT & Penggerak Matic', 'Bando', 'Matic 110 cc (Beat FI, Scoopy eSP)', 115000, 20, 5, 'vbelt'],
  ['MP-034', 'V-Belt CVT Double Cogged', 'CVT & Penggerak Matic', 'Gates', 'Matic 155 cc (NMAX 155, Aerox 155)', 148000, 14, 4, 'vbelt'],
  ['MP-035', 'Roller CVT Set 10 Gram (6 Pcs)', 'CVT & Penggerak Matic', 'TDR Racing', 'Matic 125 cc (Vario 125, PCX 150)', 65000, 26, 6, 'roller-cvt'],
  ['MP-036', 'Roller CVT Set 12 Gram OEM (6 Pcs)', 'CVT & Penggerak Matic', 'YGP', 'Matic 155 cc (NMAX 155, Lexi 125)', 58000, 19, 5, 'roller-cvt'],
  ['MP-037', 'Kampas Ganda (Kopling Sentrifugal)', 'CVT & Penggerak Matic', 'Daytona', 'Matic 150 cc (Vario 150, PCX 150, ADV 150)', 185000, 11, 3, 'kampas-ganda'],
  ['MP-038', 'Mangkok Kampas Ganda Anti-Gredek', 'CVT & Penggerak Matic', 'BRT', 'Matic 125 cc (Vario 125, Vario 150)', 210000, 6, 2, 'kampas-ganda'],
  ['MP-039', 'Rumah Roller (Pulley Primary)', 'CVT & Penggerak Matic', 'AHM', 'Matic 110 cc (Beat, Scoopy, Genio)', 112000, 10, 3, 'roller-cvt'],
  ['MP-040', 'Per CVT 1500 RPM Racing', 'CVT & Penggerak Matic', 'CLD Racing', 'Matic 155 cc (NMAX 155, Aerox 155)', 75000, 15, 4, 'kampas-ganda'],
  ['MP-041', 'Slider Piece Rumah Roller (Set 3 Pcs)', 'CVT & Penggerak Matic', 'Dr. Pulley', 'Semua Matic Honda & Yamaha', 45000, 30, 8, 'roller-cvt'],

  // Pengapian & Sistem Injeksi (MP-042 s.d. MP-048) -> injektor, filter-udara, busi
  ['MP-042', 'Koil Pengapian (Ignition Coil)', 'Pengapian & Injeksi', 'Denso', 'Matic 110 cc (Beat FI, Vario 110 FI)', 110000, 9, 3, 'injektor'],
  ['MP-043', 'Injektor Bahan Bakar 6 Holes', 'Pengapian & Injeksi', 'Keihin', 'Matic 125 cc (Vario 125, Supra X 125 FI)', 165000, 7, 2, 'injektor'],
  ['MP-044', 'Injektor Racing 8 Holes 150cc/min', 'Pengapian & Injeksi', 'BRT', 'Sport 150 cc (CB150R, Sonic 150, Vixion)', 225000, 4, 2, 'injektor'],
  ['MP-045', 'Rotak Dinamo Fuel Pump Injeksi', 'Pengapian & Injeksi', 'Mitsuba', 'Matic 110 cc (Beat FI, Scoopy FI, Vario)', 95000, 16, 4, 'injektor'],
  ['MP-046', 'Filter Bensin Pampers Fuel Pump', 'Pengapian & Injeksi', 'Aspira', 'Semua Motor Injeksi Honda & Yamaha', 22000, 50, 12, 'filter-udara'],
  ['MP-047', 'Sensor TPS (Throttle Position)', 'Pengapian & Injeksi', 'Mikuni', 'Matic 155 cc (NMAX 155, Aerox 155, MX King)', 135000, 8, 2, 'injektor'],
  ['MP-048', 'Cop Busi (Spark Plug Cap) Waterproof', 'Pengapian & Injeksi', 'NGK', 'Semua Tipe Motor (Universal)', 38000, 35, 8, 'busi'],

  // Kelistrikan & Aki (MP-049 s.d. MP-055) -> aki, injektor
  ['MP-049', 'Aki Kering Gel GTZ5S (12V 3.5Ah)', 'Kelistrikan & Aki', 'Yuasa', 'Matic 110 cc (Beat, Mio, Supra X 125)', 215000, 14, 4, 'aki'],
  ['MP-050', 'Aki Kering MF GTZ6V (12V 5Ah)', 'Kelistrikan & Aki', 'GS Astra', 'Matic 150 cc (Vario 125/150, NMAX, CB150R)', 265000, 11, 3, 'aki'],
  ['MP-051', 'Kiprok (Regulator Rectifier)', 'Kelistrikan & Aki', 'Fukuyama', 'Bebek 125 cc (Supra X 125, Jupiter Z, Mio)', 78000, 12, 3, 'aki'],
  ['MP-052', 'Spull Assy (Stator Comp)', 'Kelistrikan & Aki', 'AHM', 'Bebek 110 cc (Revo FI, Blade 110)', 190000, 5, 2, 'aki'],
  ['MP-053', 'Dinamo Starter Assy', 'Kelistrikan & Aki', 'Mitsuba', 'Matic 110 cc (Beat Karbu, Vario, Mio)', 145000, 7, 2, 'injektor'],
  ['MP-054', 'Bendik Relay Starter 12V', 'Kelistrikan & Aki', 'Indoparts', 'Semua Tipe Motor Honda & Yamaha', 32000, 28, 6, 'aki'],
  ['MP-055', 'Bohlam Lampu Depan LED H6 AC/DC', 'Kelistrikan & Aki', 'Osram', 'Bebek & Matic Non-LED (Beat, Mio, Supra)', 68000, 22, 5, 'injektor'],

  // Pengereman Tambahan (MP-056 s.d. MP-061) -> cakram, kampas-rem, oli
  ['MP-056', 'Piringan Cakram Depan (Disc Brake) 220mm', 'Pengereman', 'TDR Racing', 'Matic 110 cc (Beat, Vario 125/150, Scoopy)', 175000, 8, 2, 'cakram'],
  ['MP-057', 'Piringan Cakram Depan Floating 230mm', 'Pengereman', 'Brembo OEM', 'Matic 155 cc (NMAX 155, Aerox 155)', 260000, 4, 2, 'cakram'],
  ['MP-058', 'Master Rem Atas Assy (Brake Cylinder)', 'Pengereman', 'Nissin', 'Matic & Bebek Honda (Vario, Beat, Supra)', 135000, 9, 3, 'kampas-rem'],
  ['MP-059', 'Seal Master Rem Kit (Repair Kit)', 'Pengereman', 'Federal Parts', 'Semua Motor Cakram Honda & Yamaha', 26000, 34, 8, 'kampas-rem'],
  ['MP-060', 'Selang Rem Braided Teflon 90 cm', 'Pengereman', 'TDR Racing', 'Universal Depan (Matic, Bebek, Sport)', 110000, 12, 3, 'cakram'],
  ['MP-061', 'Minyak Rem DOT 4 Synthetic 300 ml', 'Pengereman', 'Prestone', 'Semua Sistem Rem Cakram Hidrolik', 42000, 38, 10, 'oli'],

  // Transmisi & Rantai Tambahan (MP-062 s.d. MP-067) -> rantai, kampas-ganda, gear
  ['MP-062', 'Rantai Roda 428H-124L Heavy Duty', 'Transmisi & Rantai', 'DID', 'Sport 150 cc (CB150R, Vixion, Megapro)', 142000, 15, 4, 'rantai'],
  ['MP-063', 'Rantai Roda Gold O-Ring 428-130L', 'Transmisi & Rantai', 'SSS Racing', 'Sport 150 cc (CBR150R, R15, GSX-R150)', 235000, 6, 2, 'rantai'],
  ['MP-064', 'Kampas Kopling Plat Gesek (Set 5 Pcs)', 'Transmisi & Rantai', 'FCC', 'Sport 150 cc (Vixion, R15, MX King)', 128000, 10, 3, 'kampas-ganda'],
  ['MP-065', 'Per Kopling Racing (Set 4 Pcs)', 'Transmisi & Rantai', 'BRT', 'Sport 150 cc (CB150R, Sonic, Vixion)', 85000, 13, 3, 'gear'],
  ['MP-066', 'Kabel Kopling (Clutch Cable) Teflon', 'Transmisi & Rantai', 'Aspira', 'Sport 150 cc (CB150R, Vixion)', 36000, 21, 5, 'rantai'],
  ['MP-067', 'Karet Tromol (Damper Rear Wheel)', 'Transmisi & Rantai', 'Federal Parts', 'Bebek 125 cc (Supra X 125, Revo, Blade)', 24000, 29, 6, 'gear'],

  // Suspensi & Kemudi (MP-068 s.d. MP-072) -> shockbreaker, laher
  ['MP-068', 'Shockbreaker Belakang Tabung 330mm', 'Suspensi & Kemudi', 'KYB Zeto', 'Matic 125 cc (Vario 125, Vario 150, Beat)', 340000, 5, 2, 'shockbreaker'],
  ['MP-069', 'Shockbreaker Belakang Dual Twin 310mm', 'Suspensi & Kemudi', 'YSS', 'Matic 155 cc (NMAX 155, Aerox 155, PCX)', 520000, 3, 2, 'shockbreaker'],
  ['MP-070', 'As Shock Depan (Front Fork Pipe) Sepasang', 'Suspensi & Kemudi', 'Kayaba', 'Matic 110 cc (Beat FI, Vario 125, Scoopy)', 185000, 7, 2, 'shockbreaker'],
  ['MP-071', 'Seal Shock Depan + Tutup Debu (Set)', 'Suspensi & Kemudi', 'NOK Corteco', 'Semua Matic & Bebek Honda/Yamaha', 34000, 42, 10, 'laher'],
  ['MP-072', 'Komstir Bambu (Tapered Roller Bearing)', 'Suspensi & Kemudi', 'Daytona', 'Matic & Bebek Honda (Beat, Vario, Supra)', 115000, 12, 3, 'laher'],

  // Kaki-kaki & Roda Tambahan (MP-073 s.d. MP-076) -> ban, laher
  ['MP-073', 'Ban Tubeless Depan 80/90-14', 'Kaki-kaki & Roda', 'IRC Tire', 'Matic 110 cc (Beat, Vario, Mio)', 198000, 14, 4, 'ban'],
  ['MP-074', 'Ban Tubeless Belakang 90/90-14', 'Kaki-kaki & Roda', 'FDR', 'Matic 125 cc (Vario 125/150, Beat, Scoopy)', 235000, 12, 3, 'ban'],
  ['MP-075', 'Bosh Arm Swingarm (Relay Arm Bush)', 'Kaki-kaki & Roda', 'YGP', 'Sport 150 cc (Vixion, R15, Scorpio)', 64000, 10, 3, 'laher'],
  ['MP-076', 'Pentil Ban Tubeless Besi L-Valve', 'Kaki-kaki & Roda', 'TDR Racing', 'Semua Velg Tubeless Ring 12/14/17', 20000, 60, 15, 'ban'],

  // Filter, Pelumas & Pendingin (MP-077 s.d. MP-080) -> filter-udara, oli
  ['MP-077', 'Filter Oli Mesin (Oil Filter Element)', 'Filter & Pelumas', 'YGP', 'Sport & Matic Yamaha (Vixion, R15, MX King)', 28000, 48, 12, 'filter-udara'],
  ['MP-078', 'Oli Mesin Full Synthetic 10W-40 (1 Liter)', 'Filter & Pelumas', 'Shell Advance', 'Sport & Matic 150 cc (NMAX, PCX, CB150R)', 82000, 35, 8, 'oli'],
  ['MP-079', 'Oli Gardan Transmisi Matic 120 ml', 'Filter & Pelumas', 'AHM Oil', 'Semua Motor Matic Honda & Yamaha', 18000, 55, 15, 'oli'],
  ['MP-080', 'Radiator Coolant Premix 1 Liter', 'Pendingin & Radiator', 'Yamalube', 'Motor Berpendingin Cairan (Vario, NMAX, Vixion)', 36000, 27, 6, 'oli']
];
const demoSuppliers = ['Sentra Teknik Motor', 'Prima Suku Cadang', 'Mitra Komponen', 'Nusantara Auto Parts', 'Distribusi Motor Indo'];
const demoMovements = [
  [6, 'in', 0, 0, 15, 63000],
  [4, 'sale', null, 0, 2, 85000],
  [3, 'in', 1, 2, 10, 32000],
  [2, 'sale', null, 1, 2, 65000],
  [1, 'sale', null, 4, 3, 35000],
  [0, 'in', 2, 5, 5, 78000]
];
const marker = 'demo-v4';
const demoCategories = [
  ['cat-mesin', 'Mesin & Ruang Bakar', 'Blok silinder, piston kit, ring, noken as, klep, stang seher, keteng, dan paking mesin.', '/media/blok-silinder.webp'],
  ['cat-cvt', 'CVT & Penggerak Matic', 'V-Belt, roller, rumah roller, kampas ganda, mangkok kopling, dan per CVT matic.', '/media/vbelt.webp'],
  ['cat-pengapian', 'Pengapian & Injeksi', 'Busi iridium/nickel, koil, injektor bahan bakar, fuel pump rotak, dan sensor TPS.', '/media/injektor.webp'],
  ['cat-kelistrikan', 'Kelistrikan & Aki', 'Aki kering MF/Gel, kiprok regulator, spull stator, dinamo starter, bendik, dan lampu LED.', '/media/aki.webp'],
  ['cat-pengereman', 'Pengereman', 'Kampas rem cakram/tromol, piringan disc brake, master rem, selang rem, dan minyak DOT 4.', '/media/cakram.webp'],
  ['cat-transmisi', 'Transmisi & Rantai', 'Gear depan, gear belakang, paket gear set, rantai roda heavy duty, dan kampas kopling.', '/media/rantai.webp'],
  ['cat-suspensi', 'Suspensi & Kemudi', 'Shockbreaker belakang tabung, as shock depan, seal shock, dan komstir kemudi.', '/media/shockbreaker.webp'],
  ['cat-kaki-kaki', 'Kaki-kaki & Roda', 'Bearing laher roda, ban tubeless depan/belakang, bosh swingarm, dan pentil tubeless.', '/media/ban.webp'],
  ['cat-filter', 'Filter & Pelumas', 'Filter udara viscous/busa/stainless, filter oli, oli mesin full synthetic, dan oli gardan.', '/media/ filter-udara.webp'.replace(' ', '')],
  ['cat-pendingin', 'Pendingin & Radiator', 'Cairan radiator coolant premix dan komponen sirkulasi pendingin mesin cairan.', '/media/oli.webp']
];

export async function seedDemo(db) {
  if (await db.prepare('SELECT value FROM app_meta WHERE key = ?').bind(marker).first()) return;
  const hasGallery = Boolean(await db.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'product_images'"
  ).first());
  const statements = [];
  if (hasGallery) {
    demoCategories.forEach(([id, name, description, image], index) => {
      statements.push(db.prepare(
        'INSERT INTO categories(id,name,description,image,sortOrder) VALUES(?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET description = excluded.description, image = excluded.image, sortOrder = excluded.sortOrder'
      ).bind(id, name, description, image, index));
    });
  }
  for (const [code, name, category, brand, compatibility, price, stock, minStock, asset] of demoParts) {
    const id = code.toLowerCase();
    const imgUrl = '/media/' + asset + '.webp';
    statements.push(db.prepare(
      `INSERT INTO parts(id,code,name,category,brand,compatibility,price,stock,minStock,image)
       VALUES(?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         category = excluded.category,
         brand = excluded.brand,
         compatibility = excluded.compatibility,
         price = excluded.price,
         image = excluded.image`
    ).bind(id, code, name, category, brand, compatibility, price, stock, minStock, imgUrl));
    if (hasGallery) {
      statements.push(db.prepare(
        'DELETE FROM product_images WHERE partId = ? AND source = ?'
      ).bind(id, 'static'));
      statements.push(db.prepare(
        `INSERT INTO product_images(id,partId,url,source,isPrimary,sortOrder)
         SELECT ?, ?, ?, 'static', 1, 0
         WHERE NOT EXISTS (SELECT 1 FROM product_images WHERE partId = ?)`
      ).bind('img-seed-' + id, id, imgUrl, id));
    }
  }
  if (hasGallery) {
    statements.push(db.prepare(
      'DELETE FROM categories WHERE name NOT IN (SELECT DISTINCT category FROM parts)'
    ));
  }
  demoSuppliers.forEach((name, index) => statements.push(db.prepare(
    'INSERT OR IGNORE INTO suppliers(id,name) VALUES(?,?)'
  ).bind('pemasok-demo-' + index, name.trim())));
  const todayJakarta = new Date(Date.now() + 7 * 3600000);
  demoMovements.forEach(([daysAgo, type, supplier, partIndex, quantity, unitPrice], index) => {
    const [code, name] = demoParts[partIndex];
    const date = new Date(todayJakarta.getTime() - daysAgo * 86400000).toISOString().slice(0, 10);
    const id = 'DEMO-' + String(index + 1).padStart(3, '0');
    const party = supplier === null ? 'Pelanggan umum' : demoSuppliers[supplier].trim();
    statements.push(db.prepare(
      'INSERT OR IGNORE INTO transactions(id,type,date,party,signature) VALUES(?,?,?,?,?)'
    ).bind(id, type, date, party, 'demo'));
    statements.push(db.prepare(
      'INSERT OR IGNORE INTO transaction_items(transactionId,partId,code,name,quantity,unitPrice) VALUES(?,?,?,?,?,?)'
    ).bind(id, code.toLowerCase(), code, name, quantity, unitPrice));
  });
  statements.push(db.prepare('INSERT OR IGNORE INTO app_meta(key,value) VALUES(?,?)').bind('demo-v1', '1'));
  statements.push(db.prepare('INSERT OR REPLACE INTO app_meta(key,value) VALUES(?,?)').bind(marker, '1'));
  await db.batch(statements);
}
