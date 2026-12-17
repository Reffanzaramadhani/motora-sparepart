-- ============================================================================
-- DUMP DATABASE UAS PEMROGRAMAN WEB 2: MOTORA SPAREPART
-- Penulis       : Reffanza Ramadhani (07TPLK004 / 231011400189)
-- Mata Kuliah   : Pemrograman Web 2
-- Hosting Live  : https://motora-sparepart.pages.dev/
-- Mesin DB      : Cloudflare D1 / SQLite 3
-- ============================================================================

PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

-- Struktur Tabel: `app_meta`
DROP TABLE IF EXISTS app_meta;
CREATE TABLE app_meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

-- Data Awal Tabel: `app_meta` (4 baris)
INSERT INTO app_meta (key, value) VALUES ('demo-v1', '1');
INSERT INTO app_meta (key, value) VALUES ('demo-v2', '1');
INSERT INTO app_meta (key, value) VALUES ('demo-v3', '1');
INSERT INTO app_meta (key, value) VALUES ('demo-v4', '1');

-- Struktur Tabel: `categories`
DROP TABLE IF EXISTS categories;
CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  sortOrder INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Data Awal Tabel: `categories` (10 baris)
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-531e64459f4af6c0ce8b5436', 'Pengereman', 'Kampas rem cakram/tromol, piringan disc brake, master rem, selang rem, dan minyak DOT 4.', '/media/cakram.webp', 4, '2026-11-27 17:38:41');
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-mesin', 'Mesin & Ruang Bakar', 'Blok silinder, piston kit, ring, noken as, klep, stang seher, keteng, dan paking mesin.', '/media/blok-silinder.webp', 0, '2026-11-30 12:22:17');
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-cvt', 'CVT & Penggerak Matic', 'V-Belt, roller, rumah roller, kampas ganda, mangkok kopling, dan per CVT matic.', '/media/vbelt.webp', 1, '2026-11-30 12:22:17');
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-pengapian', 'Pengapian & Injeksi', 'Busi iridium/nickel, koil, injektor bahan bakar, fuel pump rotak, dan sensor TPS.', '/media/injektor.webp', 2, '2026-11-30 12:22:17');
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-kelistrikan', 'Kelistrikan & Aki', 'Aki kering MF/Gel, kiprok regulator, spull stator, dinamo starter, bendik, dan lampu LED.', '/media/aki.webp', 3, '2026-11-30 12:22:17');
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-transmisi', 'Transmisi & Rantai', 'Gear depan, gear belakang, paket gear set, rantai roda heavy duty, dan kampas kopling.', '/media/rantai.webp', 5, '2026-11-30 12:22:17');
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-suspensi', 'Suspensi & Kemudi', 'Shockbreaker belakang tabung, as shock depan, seal shock, dan komstir kemudi.', '/media/shockbreaker.webp', 6, '2026-11-30 12:22:17');
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-kaki-kaki', 'Kaki-kaki & Roda', 'Bearing laher roda, ban tubeless depan/belakang, bosh swingarm, dan pentil tubeless.', '/media/ban.webp', 7, '2026-11-30 12:22:17');
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-filter', 'Filter & Pelumas', 'Filter udara viscous/busa/stainless, filter oli, oli mesin full synthetic, dan oli gardan.', '/media/filter-udara.webp', 8, '2026-11-30 12:22:17');
INSERT INTO categories (id, name, description, image, sortOrder, createdAt) VALUES ('cat-pendingin', 'Pendingin & Radiator', 'Cairan radiator coolant premix dan komponen sirkulasi pendingin mesin cairan.', '/media/oli.webp', 9, '2026-11-30 12:22:17');

-- Struktur Tabel: `parts`
DROP TABLE IF EXISTS parts;
CREATE TABLE parts (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL COLLATE NOCASE UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  compatibility TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK(price BETWEEN 0 AND 100000000),
  stock INTEGER NOT NULL CONSTRAINT stock_available CHECK(stock >= 0),
  minStock INTEGER NOT NULL CHECK(minStock >= 0),
  image TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
);

-- Data Awal Tabel: `parts` (80 baris)
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-001', 'MP-001', 'Busi Iridium CPR9EA-9', 'Pengapian & Injeksi', 'NGK', 'Matic 110 cc (Beat, Scoopy, Genio)', 85000, 28, 5, '/media/busi.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-002', 'MP-002', 'Kampas Rem Cakram Depan', 'Pengereman', 'Nissin', 'Matic 125 cc (Vario 125, Freego)', 65000, 4, 5, '/media/kampas-rem.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-003', 'MP-003', 'Filter Udara Viscous Element', 'Filter & Pelumas', 'AHM', 'Matic 150 cc (Vario 150, PCX 150)', 48000, 16, 5, '/media/filter-udara.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-004', 'MP-004', 'Piston Kit Standar 50 mm', 'Mesin & Ruang Bakar', 'FIM Izumi', 'Bebek 110 cc (Revo FI, Blade 110)', 125000, 10, 3, '/media/piston.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-005', 'MP-005', 'Bearing Roda Depan 6201-2RS', 'Kaki-kaki & Roda', 'SKF', 'Bebek 125 cc (Supra X 125, Kharisma)', 35000, 21, 6, '/media/laher.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-006', 'MP-006', 'Gear Belakang 428-42T Baja', 'Transmisi & Rantai', 'SSS Racing', 'Sport 150 cc (CB150R, Vixion)', 96000, 8, 3, '/media/gear.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-007', 'MP-007', 'Busi Standar Nickel U24ESR-N', 'Pengapian & Injeksi', 'Denso', 'Bebek 110 cc (Revo FI, Vega Force)', 25000, 46, 10, '/media/busi.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-009', 'MP-009', 'Filter Udara High-Flow Sport', 'Filter & Pelumas', 'Ferrox', 'Sport 150 cc (CB150R, Vixion, GSX)', 68000, 14, 4, '/media/filter-udara.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-010', 'MP-010', 'Piston Kit Oversize 0.50 (53.9 mm)', 'Mesin & Ruang Bakar', 'NPP', 'Bebek 125 cc (Supra X 125, Jupiter Z1)', 154000, 6, 2, '/media/piston.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-011', 'MP-011', 'Laher Roda Belakang 6301-2RS', 'Kaki-kaki & Roda', 'Koyo', 'Matic 125 cc (Vario 125, Mio M3)', 39500, 3, 4, '/media/laher.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-012', 'MP-012', 'Gear Depan 428-14T Hardened', 'Transmisi & Rantai', 'TK Racing', 'Bebek 125 cc (Supra X 125, Smash FI)', 42000, 18, 5, '/media/gear.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-008', 'MP-008', 'Kampas Rem Cakram Belakang', 'Pengereman', 'Bendix', 'Sport 150 cc (CBR150R, R15, GSX-R150)', 72000, 0, 4, '/media/kampas-rem.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-013', 'MP-013', 'Piston Kit Forged 58 mm', 'Mesin & Ruang Bakar', 'BRT', 'Matic 155 cc (NMAX 155, Aerox 155)', 245000, 7, 2, '/media/piston.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-014', 'MP-014', 'Filter Udara Kertas Lipat OEM', 'Filter & Pelumas', 'YGP', 'Matic 155 cc (NMAX 155, Aerox 155)', 54000, 22, 5, '/media/filter-udara.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-015', 'MP-015', 'Ring Piston Set Standar 52.4 mm', 'Mesin & Ruang Bakar', 'Riken', 'Matic 125 cc (Vario 125, Lexi 125)', 62000, 15, 4, '/media/piston.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-016', 'MP-016', 'Filter Udara Busa Double Layer', 'Filter & Pelumas', 'Aspira', 'Bebek 110 cc (Revo FI, Vega Force)', 38000, 19, 5, '/media/filter-udara.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-017', 'MP-017', 'Busi Laser Iridium CR8EIA-9', 'Pengapian & Injeksi', 'NGK', 'Sport 150 cc (CBR150R, R15, GSX-R150)', 118000, 12, 3, '/media/busi.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-018', 'MP-018', 'Busi Twin-Tip Nickel X24EPR-U9', 'Pengapian & Injeksi', 'Denso', 'Matic 125 cc (Vario 125, Freego)', 36000, 32, 8, '/media/busi.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-019', 'MP-019', 'Kampas Rem Tromol Belakang', 'Pengereman', 'Federal Parts', 'Matic 110 cc (Beat, Scoopy, Genio)', 45000, 24, 6, '/media/kampas-rem.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-020', 'MP-020', 'Kampas Rem Cakram Ceramic Depan', 'Pengereman', 'Elig', 'Matic 155 cc (NMAX 155, Aerox 155)', 95000, 9, 3, '/media/kampas-rem.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-021', 'MP-021', 'Paket Gear Set 428H (14T/43T)', 'Transmisi & Rantai', 'Sinnob', 'Sport 150 cc (CB150R, Vixion)', 215000, 5, 2, '/media/gear.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-022', 'MP-022', 'Gear Belakang 428-36T Baja', 'Transmisi & Rantai', 'Indoparts', 'Bebek 110 cc (Revo FI, Blade 110)', 64000, 11, 3, '/media/gear.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-023', 'MP-023', 'Bearing Kruk As 6305 C3 High-Speed', 'Mesin & Ruang Bakar', 'NTN', 'Matic 150 cc (Vario 150, PCX 150)', 78000, 13, 4, '/media/laher.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-024', 'MP-024', 'Bearing Leher Kemudi (Komstir Set)', 'Suspensi & Kemudi', 'FAG', 'Sport 150 cc (CB150R, Vixion, GSX)', 112000, 2, 3, '/media/laher.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-025', 'MP-025', 'Blok Silinder Assy 57.3 mm', 'Mesin & Ruang Bakar', 'AHM', 'Matic 150 cc (Vario 150, PCX 150)', 385000, 5, 2, '/media/blok-silinder.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-026', 'MP-026', 'Noken As (Camshaft) Standar', 'Mesin & Ruang Bakar', 'YGP', 'Matic 155 cc (NMAX 155, Aerox 155)', 195000, 8, 2, '/media/noken-as.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-027', 'MP-027', 'Klep Set In & Ex (Valve Set)', 'Mesin & Ruang Bakar', 'NPP', 'Matic 110 cc (Beat, Scoopy, Genio)', 74000, 17, 4, '/media/noken-as.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-028', 'MP-028', 'Rantai Keteng (Cam Chain) 90L', 'Mesin & Ruang Bakar', 'DID', 'Bebek 125 cc (Supra X 125, Jupiter Z1)', 68000, 14, 4, '/media/rantai.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-029', 'MP-029', 'Tensioner Lifter Assy Keteng', 'Mesin & Ruang Bakar', 'AHM', 'Sport 150 cc (CB150R, CBR150R)', 86000, 9, 3, '/media/noken-as.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-030', 'MP-030', 'Paking Top Set (Gasket Cylinder)', 'Mesin & Ruang Bakar', 'Fuboru', 'Matic 125 cc (Vario 125, Lexi 125)', 42000, 25, 6, '/media/blok-silinder.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-031', 'MP-031', 'Stang Seher (Connecting Rod Kit)', 'Mesin & Ruang Bakar', 'TKRJ', 'Sport 150 cc (Vixion, R15, MX King)', 175000, 6, 2, '/media/noken-as.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-032', 'MP-032', 'Seal Klep Viton Tahan Panas (Set)', 'Mesin & Ruang Bakar', 'NOK Corteco', 'Semua Tipe Motor 4-Tak', 28000, 40, 10, '/media/noken-as.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-033', 'MP-033', 'V-Belt CVT Kevlar Reinforced', 'CVT & Penggerak Matic', 'Bando', 'Matic 110 cc (Beat FI, Scoopy eSP)', 115000, 20, 5, '/media/vbelt.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-034', 'MP-034', 'V-Belt CVT Double Cogged', 'CVT & Penggerak Matic', 'Gates', 'Matic 155 cc (NMAX 155, Aerox 155)', 148000, 14, 4, '/media/vbelt.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-035', 'MP-035', 'Roller CVT Set 10 Gram (6 Pcs)', 'CVT & Penggerak Matic', 'TDR Racing', 'Matic 125 cc (Vario 125, PCX 150)', 65000, 26, 6, '/media/roller-cvt.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-036', 'MP-036', 'Roller CVT Set 12 Gram OEM (6 Pcs)', 'CVT & Penggerak Matic', 'YGP', 'Matic 155 cc (NMAX 155, Lexi 125)', 58000, 19, 5, '/media/roller-cvt.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-037', 'MP-037', 'Kampas Ganda (Kopling Sentrifugal)', 'CVT & Penggerak Matic', 'Daytona', 'Matic 150 cc (Vario 150, PCX 150, ADV 150)', 185000, 11, 3, '/media/kampas-ganda.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-038', 'MP-038', 'Mangkok Kampas Ganda Anti-Gredek', 'CVT & Penggerak Matic', 'BRT', 'Matic 125 cc (Vario 125, Vario 150)', 210000, 6, 2, '/media/kampas-ganda.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-039', 'MP-039', 'Rumah Roller (Pulley Primary)', 'CVT & Penggerak Matic', 'AHM', 'Matic 110 cc (Beat, Scoopy, Genio)', 112000, 10, 3, '/media/roller-cvt.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-040', 'MP-040', 'Per CVT 1500 RPM Racing', 'CVT & Penggerak Matic', 'CLD Racing', 'Matic 155 cc (NMAX 155, Aerox 155)', 75000, 15, 4, '/media/kampas-ganda.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-041', 'MP-041', 'Slider Piece Rumah Roller (Set 3 Pcs)', 'CVT & Penggerak Matic', 'Dr. Pulley', 'Semua Matic Honda & Yamaha', 45000, 30, 8, '/media/roller-cvt.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-042', 'MP-042', 'Koil Pengapian (Ignition Coil)', 'Pengapian & Injeksi', 'Denso', 'Matic 110 cc (Beat FI, Vario 110 FI)', 110000, 9, 3, '/media/injektor.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-043', 'MP-043', 'Injektor Bahan Bakar 6 Holes', 'Pengapian & Injeksi', 'Keihin', 'Matic 125 cc (Vario 125, Supra X 125 FI)', 165000, 7, 2, '/media/injektor.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-044', 'MP-044', 'Injektor Racing 8 Holes 150cc/min', 'Pengapian & Injeksi', 'BRT', 'Sport 150 cc (CB150R, Sonic 150, Vixion)', 225000, 4, 2, '/media/injektor.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-045', 'MP-045', 'Rotak Dinamo Fuel Pump Injeksi', 'Pengapian & Injeksi', 'Mitsuba', 'Matic 110 cc (Beat FI, Scoopy FI, Vario)', 95000, 16, 4, '/media/injektor.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-046', 'MP-046', 'Filter Bensin Pampers Fuel Pump', 'Pengapian & Injeksi', 'Aspira', 'Semua Motor Injeksi Honda & Yamaha', 22000, 50, 12, '/media/filter-udara.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-047', 'MP-047', 'Sensor TPS (Throttle Position)', 'Pengapian & Injeksi', 'Mikuni', 'Matic 155 cc (NMAX 155, Aerox 155, MX King)', 135000, 8, 2, '/media/injektor.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-048', 'MP-048', 'Cop Busi (Spark Plug Cap) Waterproof', 'Pengapian & Injeksi', 'NGK', 'Semua Tipe Motor (Universal)', 38000, 35, 8, '/media/busi.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-049', 'MP-049', 'Aki Kering Gel GTZ5S (12V 3.5Ah)', 'Kelistrikan & Aki', 'Yuasa', 'Matic 110 cc (Beat, Mio, Supra X 125)', 215000, 14, 4, '/media/aki.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-050', 'MP-050', 'Aki Kering MF GTZ6V (12V 5Ah)', 'Kelistrikan & Aki', 'GS Astra', 'Matic 150 cc (Vario 125/150, NMAX, CB150R)', 265000, 11, 3, '/media/aki.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-051', 'MP-051', 'Kiprok (Regulator Rectifier)', 'Kelistrikan & Aki', 'Fukuyama', 'Bebek 125 cc (Supra X 125, Jupiter Z, Mio)', 78000, 12, 3, '/media/aki.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-052', 'MP-052', 'Spull Assy (Stator Comp)', 'Kelistrikan & Aki', 'AHM', 'Bebek 110 cc (Revo FI, Blade 110)', 190000, 5, 2, '/media/aki.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-053', 'MP-053', 'Dinamo Starter Assy', 'Kelistrikan & Aki', 'Mitsuba', 'Matic 110 cc (Beat Karbu, Vario, Mio)', 145000, 7, 2, '/media/injektor.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-054', 'MP-054', 'Bendik Relay Starter 12V', 'Kelistrikan & Aki', 'Indoparts', 'Semua Tipe Motor Honda & Yamaha', 32000, 28, 6, '/media/aki.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-055', 'MP-055', 'Bohlam Lampu Depan LED H6 AC/DC', 'Kelistrikan & Aki', 'Osram', 'Bebek & Matic Non-LED (Beat, Mio, Supra)', 68000, 22, 5, '/media/injektor.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-056', 'MP-056', 'Piringan Cakram Depan (Disc Brake) 220mm', 'Pengereman', 'TDR Racing', 'Matic 110 cc (Beat, Vario 125/150, Scoopy)', 175000, 8, 2, '/media/cakram.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-057', 'MP-057', 'Piringan Cakram Depan Floating 230mm', 'Pengereman', 'Brembo OEM', 'Matic 155 cc (NMAX 155, Aerox 155)', 260000, 4, 2, '/media/cakram.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-058', 'MP-058', 'Master Rem Atas Assy (Brake Cylinder)', 'Pengereman', 'Nissin', 'Matic & Bebek Honda (Vario, Beat, Supra)', 135000, 9, 3, '/media/kampas-rem.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-059', 'MP-059', 'Seal Master Rem Kit (Repair Kit)', 'Pengereman', 'Federal Parts', 'Semua Motor Cakram Honda & Yamaha', 26000, 34, 8, '/media/kampas-rem.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-060', 'MP-060', 'Selang Rem Braided Teflon 90 cm', 'Pengereman', 'TDR Racing', 'Universal Depan (Matic, Bebek, Sport)', 110000, 12, 3, '/media/cakram.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-061', 'MP-061', 'Minyak Rem DOT 4 Synthetic 300 ml', 'Pengereman', 'Prestone', 'Semua Sistem Rem Cakram Hidrolik', 42000, 38, 10, '/media/oli.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-062', 'MP-062', 'Rantai Roda 428H-124L Heavy Duty', 'Transmisi & Rantai', 'DID', 'Sport 150 cc (CB150R, Vixion, Megapro)', 142000, 15, 4, '/media/rantai.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-063', 'MP-063', 'Rantai Roda Gold O-Ring 428-130L', 'Transmisi & Rantai', 'SSS Racing', 'Sport 150 cc (CBR150R, R15, GSX-R150)', 235000, 6, 2, '/media/rantai.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-064', 'MP-064', 'Kampas Kopling Plat Gesek (Set 5 Pcs)', 'Transmisi & Rantai', 'FCC', 'Sport 150 cc (Vixion, R15, MX King)', 128000, 10, 3, '/media/kampas-ganda.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-065', 'MP-065', 'Per Kopling Racing (Set 4 Pcs)', 'Transmisi & Rantai', 'BRT', 'Sport 150 cc (CB150R, Sonic, Vixion)', 85000, 13, 3, '/media/gear.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-066', 'MP-066', 'Kabel Kopling (Clutch Cable) Teflon', 'Transmisi & Rantai', 'Aspira', 'Sport 150 cc (CB150R, Vixion)', 36000, 21, 5, '/media/rantai.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-067', 'MP-067', 'Karet Tromol (Damper Rear Wheel)', 'Transmisi & Rantai', 'Federal Parts', 'Bebek 125 cc (Supra X 125, Revo, Blade)', 24000, 29, 6, '/media/gear.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-068', 'MP-068', 'Shockbreaker Belakang Tabung 330mm', 'Suspensi & Kemudi', 'KYB Zeto', 'Matic 125 cc (Vario 125, Vario 150, Beat)', 340000, 5, 2, '/media/shockbreaker.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-069', 'MP-069', 'Shockbreaker Belakang Dual Twin 310mm', 'Suspensi & Kemudi', 'YSS', 'Matic 155 cc (NMAX 155, Aerox 155, PCX)', 520000, 3, 2, '/media/shockbreaker.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-070', 'MP-070', 'As Shock Depan (Front Fork Pipe) Sepasang', 'Suspensi & Kemudi', 'Kayaba', 'Matic 110 cc (Beat FI, Vario 125, Scoopy)', 185000, 7, 2, '/media/shockbreaker.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-071', 'MP-071', 'Seal Shock Depan + Tutup Debu (Set)', 'Suspensi & Kemudi', 'NOK Corteco', 'Semua Matic & Bebek Honda/Yamaha', 34000, 42, 10, '/media/laher.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-072', 'MP-072', 'Komstir Bambu (Tapered Roller Bearing)', 'Suspensi & Kemudi', 'Daytona', 'Matic & Bebek Honda (Beat, Vario, Supra)', 115000, 12, 3, '/media/laher.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-073', 'MP-073', 'Ban Tubeless Depan 80/90-14', 'Kaki-kaki & Roda', 'IRC Tire', 'Matic 110 cc (Beat, Vario, Mio)', 198000, 14, 4, '/media/ban.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-074', 'MP-074', 'Ban Tubeless Belakang 90/90-14', 'Kaki-kaki & Roda', 'FDR', 'Matic 125 cc (Vario 125/150, Beat, Scoopy)', 235000, 12, 3, '/media/ban.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-075', 'MP-075', 'Bosh Arm Swingarm (Relay Arm Bush)', 'Kaki-kaki & Roda', 'YGP', 'Sport 150 cc (Vixion, R15, Scorpio)', 64000, 10, 3, '/media/laher.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-076', 'MP-076', 'Pentil Ban Tubeless Besi L-Valve', 'Kaki-kaki & Roda', 'TDR Racing', 'Semua Velg Tubeless Ring 12/14/17', 20000, 60, 15, '/media/ban.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-077', 'MP-077', 'Filter Oli Mesin (Oil Filter Element)', 'Filter & Pelumas', 'YGP', 'Sport & Matic Yamaha (Vixion, R15, MX King)', 28000, 48, 12, '/media/filter-udara.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-078', 'MP-078', 'Oli Mesin Full Synthetic 10W-40 (1 Liter)', 'Filter & Pelumas', 'Shell Advance', 'Sport & Matic 150 cc (NMAX, PCX, CB150R)', 82000, 35, 8, '/media/oli.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-079', 'MP-079', 'Oli Gardan Transmisi Matic 120 ml', 'Filter & Pelumas', 'AHM Oil', 'Semua Motor Matic Honda & Yamaha', 18000, 55, 15, '/media/oli.webp', 1);
INSERT INTO parts (id, code, name, category, brand, compatibility, price, stock, minStock, image, active) VALUES ('mp-080', 'MP-080', 'Radiator Coolant Premix 1 Liter', 'Pendingin & Radiator', 'Yamalube', 'Motor Berpendingin Cairan (Vario, NMAX, Vixion)', 36000, 27, 6, '/media/oli.webp', 1);

-- Struktur Tabel: `product_images`
DROP TABLE IF EXISTS product_images;
CREATE TABLE product_images (
  id TEXT PRIMARY KEY NOT NULL,
  partId TEXT NOT NULL REFERENCES parts(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'static' CHECK(source IN ('static','r2')),
  isPrimary INTEGER NOT NULL DEFAULT 0 CHECK(isPrimary IN (0,1)),
  sortOrder INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Data Awal Tabel: `product_images` (80 baris)
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-001', 'mp-001', '/media/busi.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-002', 'mp-002', '/media/kampas-rem.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-003', 'mp-003', '/media/filter-udara.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-004', 'mp-004', '/media/piston.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-005', 'mp-005', '/media/laher.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-006', 'mp-006', '/media/gear.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-007', 'mp-007', '/media/busi.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-008', 'mp-008', '/media/kampas-rem.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-009', 'mp-009', '/media/filter-udara.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-010', 'mp-010', '/media/piston.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-011', 'mp-011', '/media/laher.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-012', 'mp-012', '/media/gear.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-013', 'mp-013', '/media/piston.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-014', 'mp-014', '/media/filter-udara.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-015', 'mp-015', '/media/piston.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-016', 'mp-016', '/media/filter-udara.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-017', 'mp-017', '/media/busi.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-018', 'mp-018', '/media/busi.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-019', 'mp-019', '/media/kampas-rem.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-020', 'mp-020', '/media/kampas-rem.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-021', 'mp-021', '/media/gear.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-022', 'mp-022', '/media/gear.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-023', 'mp-023', '/media/laher.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-024', 'mp-024', '/media/laher.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-025', 'mp-025', '/media/blok-silinder.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-026', 'mp-026', '/media/noken-as.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-027', 'mp-027', '/media/noken-as.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-028', 'mp-028', '/media/rantai.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-029', 'mp-029', '/media/noken-as.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-030', 'mp-030', '/media/blok-silinder.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-031', 'mp-031', '/media/noken-as.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-032', 'mp-032', '/media/noken-as.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-033', 'mp-033', '/media/vbelt.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-034', 'mp-034', '/media/vbelt.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-035', 'mp-035', '/media/roller-cvt.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-036', 'mp-036', '/media/roller-cvt.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-037', 'mp-037', '/media/kampas-ganda.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-038', 'mp-038', '/media/kampas-ganda.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-039', 'mp-039', '/media/roller-cvt.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-040', 'mp-040', '/media/kampas-ganda.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-041', 'mp-041', '/media/roller-cvt.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-042', 'mp-042', '/media/injektor.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-043', 'mp-043', '/media/injektor.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-044', 'mp-044', '/media/injektor.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-045', 'mp-045', '/media/injektor.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-046', 'mp-046', '/media/filter-udara.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-047', 'mp-047', '/media/injektor.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-048', 'mp-048', '/media/busi.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-049', 'mp-049', '/media/aki.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-050', 'mp-050', '/media/aki.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-051', 'mp-051', '/media/aki.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-052', 'mp-052', '/media/aki.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-053', 'mp-053', '/media/injektor.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-054', 'mp-054', '/media/aki.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-055', 'mp-055', '/media/injektor.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-056', 'mp-056', '/media/cakram.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-057', 'mp-057', '/media/cakram.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-058', 'mp-058', '/media/kampas-rem.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-059', 'mp-059', '/media/kampas-rem.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-060', 'mp-060', '/media/cakram.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-061', 'mp-061', '/media/oli.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-062', 'mp-062', '/media/rantai.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-063', 'mp-063', '/media/rantai.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-064', 'mp-064', '/media/kampas-ganda.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-065', 'mp-065', '/media/gear.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-066', 'mp-066', '/media/rantai.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-067', 'mp-067', '/media/gear.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-068', 'mp-068', '/media/shockbreaker.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-069', 'mp-069', '/media/shockbreaker.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-070', 'mp-070', '/media/shockbreaker.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-071', 'mp-071', '/media/laher.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-072', 'mp-072', '/media/laher.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-073', 'mp-073', '/media/ban.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-074', 'mp-074', '/media/ban.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-075', 'mp-075', '/media/laher.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-076', 'mp-076', '/media/ban.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-077', 'mp-077', '/media/filter-udara.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-078', 'mp-078', '/media/oli.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-079', 'mp-079', '/media/oli.webp', 'static', 1, 0, '2026-11-30 12:34:10');
INSERT INTO product_images (id, partId, url, source, isPrimary, sortOrder, createdAt) VALUES ('img-seed-mp-080', 'mp-080', '/media/oli.webp', 'static', 1, 0, '2026-11-30 12:34:10');

-- Struktur Tabel: `suppliers`
DROP TABLE IF EXISTS suppliers;
CREATE TABLE suppliers (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  contact TEXT NOT NULL DEFAULT ''
);

-- Data Awal Tabel: `suppliers` (5 baris)
INSERT INTO suppliers (id, name, contact) VALUES ('pemasok-demo-0', 'Sentra Teknik Motor', '');
INSERT INTO suppliers (id, name, contact) VALUES ('pemasok-demo-1', 'Prima Suku Cadang', '');
INSERT INTO suppliers (id, name, contact) VALUES ('pemasok-demo-2', 'Mitra Komponen', '');
INSERT INTO suppliers (id, name, contact) VALUES ('pemasok-demo-3', 'Nusantara Auto Parts', '');
INSERT INTO suppliers (id, name, contact) VALUES ('pemasok-demo-4', 'Distribusi Motor Indo', '');

-- Struktur Tabel: `transactions`
DROP TABLE IF EXISTS transactions;
CREATE TABLE transactions (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('in','sale')),
  date TEXT NOT NULL,
  party TEXT NOT NULL,
  signature TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Data Awal Tabel: `transactions` (6 baris)
INSERT INTO transactions (id, type, date, party, signature, createdAt) VALUES ('DEMO-001', 'in', '2026-11-19', 'Sentra Teknik Motor', 'demo', '2026-11-25 08:09:36');
INSERT INTO transactions (id, type, date, party, signature, createdAt) VALUES ('DEMO-002', 'sale', '2026-11-21', 'Pelanggan umum', 'demo', '2026-11-25 08:09:36');
INSERT INTO transactions (id, type, date, party, signature, createdAt) VALUES ('DEMO-003', 'in', '2026-11-22', 'Prima Suku Cadang', 'demo', '2026-11-25 08:09:36');
INSERT INTO transactions (id, type, date, party, signature, createdAt) VALUES ('DEMO-004', 'sale', '2026-11-23', 'Pelanggan umum', 'demo', '2026-11-25 08:09:36');
INSERT INTO transactions (id, type, date, party, signature, createdAt) VALUES ('DEMO-005', 'sale', '2026-11-24', 'Pelanggan umum', 'demo', '2026-11-25 08:09:36');
INSERT INTO transactions (id, type, date, party, signature, createdAt) VALUES ('DEMO-006', 'in', '2026-11-25', 'Mitra Komponen', 'demo', '2026-11-25 08:09:36');

-- Struktur Tabel: `transaction_items`
DROP TABLE IF EXISTS transaction_items;
CREATE TABLE transaction_items (
  transactionId TEXT NOT NULL REFERENCES transactions(id),
  partId TEXT NOT NULL REFERENCES parts(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unitPrice INTEGER NOT NULL CHECK(unitPrice BETWEEN 0 AND 100000000),
  PRIMARY KEY(transactionId, partId)
);

-- Data Awal Tabel: `transaction_items` (6 baris)
INSERT INTO transaction_items (transactionId, partId, code, name, quantity, unitPrice) VALUES ('DEMO-001', 'mp-001', 'MP-001', 'Busi Iridium', 15, 63000);
INSERT INTO transaction_items (transactionId, partId, code, name, quantity, unitPrice) VALUES ('DEMO-002', 'mp-001', 'MP-001', 'Busi Iridium', 2, 85000);
INSERT INTO transaction_items (transactionId, partId, code, name, quantity, unitPrice) VALUES ('DEMO-003', 'mp-003', 'MP-003', 'Filter Udara Matic', 10, 32000);
INSERT INTO transaction_items (transactionId, partId, code, name, quantity, unitPrice) VALUES ('DEMO-004', 'mp-002', 'MP-002', 'Kampas Rem Cakram', 2, 65000);
INSERT INTO transaction_items (transactionId, partId, code, name, quantity, unitPrice) VALUES ('DEMO-005', 'mp-005', 'MP-005', 'Bearing Roda Depan', 3, 35000);
INSERT INTO transaction_items (transactionId, partId, code, name, quantity, unitPrice) VALUES ('DEMO-006', 'mp-006', 'MP-006', 'Gear Belakang', 5, 78000);

-- Struktur Tabel: `roles`
DROP TABLE IF EXISTS roles;
CREATE TABLE roles (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL COLLATE NOCASE UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  isSystem INTEGER NOT NULL DEFAULT 0 CHECK(isSystem IN (0,1)),
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Data Awal Tabel: `roles` (3 baris)
INSERT INTO roles (id, code, name, description, isSystem, createdAt) VALUES ('role-admin', 'admin', 'Administrator', 'Pengelola penuh katalog sparepart, kategori, pemasok, transaksi, dan konfigurasi RBAC.', 1, '2026-12-08 13:50:57');
INSERT INTO roles (id, code, name, description, isSystem, createdAt) VALUES ('role-manager', 'manager', 'Manajer / Owner', 'Pengelola laporan penjualan, persetujuan pesanan pelanggan, manajemen akun pengguna, dan pengawasan RBAC.', 1, '2026-12-08 13:50:57');
INSERT INTO roles (id, code, name, description, isSystem, createdAt) VALUES ('role-member', 'member', 'Pelanggan / Member', 'Pelanggan terdaftar di storefront yang dapat menyimpan wishlist dan mengajukan pesanan suku cadang.', 1, '2026-12-08 13:50:57');

-- Struktur Tabel: `role_permissions`
DROP TABLE IF EXISTS role_permissions;
CREATE TABLE role_permissions (
  roleId TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  module TEXT NOT NULL,
  canCreate INTEGER NOT NULL DEFAULT 0 CHECK(canCreate IN (0,1)),
  canRead INTEGER NOT NULL DEFAULT 0 CHECK(canRead IN (0,1)),
  canUpdate INTEGER NOT NULL DEFAULT 0 CHECK(canUpdate IN (0,1)),
  canDelete INTEGER NOT NULL DEFAULT 0 CHECK(canDelete IN (0,1)),
  PRIMARY KEY(roleId, module)
);

-- Data Awal Tabel: `role_permissions` (27 baris)
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-admin', 'parts', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-admin', 'categories', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-admin', 'suppliers', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-admin', 'transactions', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-admin', 'orders', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-admin', 'wishlists', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-admin', 'reports', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-admin', 'users', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-admin', 'rbac', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-manager', 'parts', 0, 1, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-manager', 'categories', 0, 1, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-manager', 'suppliers', 0, 1, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-manager', 'transactions', 1, 1, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-manager', 'orders', 0, 1, 1, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-manager', 'wishlists', 0, 1, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-manager', 'reports', 0, 1, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-manager', 'users', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-manager', 'rbac', 0, 1, 1, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-member', 'parts', 0, 1, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-member', 'categories', 0, 1, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-member', 'suppliers', 0, 0, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-member', 'transactions', 0, 0, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-member', 'orders', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-member', 'wishlists', 1, 1, 1, 1);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-member', 'reports', 0, 0, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-member', 'users', 0, 0, 0, 0);
INSERT INTO role_permissions (roleId, module, canCreate, canRead, canUpdate, canDelete) VALUES ('role-member', 'rbac', 0, 0, 0, 0);

-- Struktur Tabel: `users`
DROP TABLE IF EXISTS users;
CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  fullName TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  passwordSalt TEXT NOT NULL,
  passwordHash TEXT NOT NULL,
  roleId TEXT NOT NULL REFERENCES roles(id),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Data Awal Tabel: `users` (3 baris)
INSERT INTO users (id, username, fullName, email, passwordSalt, passwordHash, roleId, active, createdAt) VALUES ('user-admin', 'admin', 'Admin Operasional Motora', 'admin@motora.id', 'a1b2c3d4e5f60718293a4b5c6d7e8f90', 'fcec87b4ac27489c3ad87d97c95eba3a623ebe507e280efae3cdaccd44c47e7e', 'role-admin', 1, '2026-12-08 13:50:57');
INSERT INTO users (id, username, fullName, email, passwordSalt, passwordHash, roleId, active, createdAt) VALUES ('user-manager', 'manajer', 'Reffanza Ramadhani (Owner)', 'manajer@motora.id', 'b2c3d4e5f60718293a4b5c6d7e8f90a1', '691011758250f49ebe833968f7c3d910dfa1d35ca94c190199b13a42db8f56c0', 'role-manager', 1, '2026-12-08 13:50:57');
INSERT INTO users (id, username, fullName, email, passwordSalt, passwordHash, roleId, active, createdAt) VALUES ('user-member', 'pelanggan', 'Budi Santoso (Member)', 'pelanggan@motora.id', 'c3d4e5f60718293a4b5c6d7e8f90a1b2', 'ee8bfdcb29c444c1c10846d7acfea90963fa404c95a7e5ba7e03abd24003940a', 'role-member', 1, '2026-12-08 13:50:57');

-- Struktur Tabel: `wishlists`
DROP TABLE IF EXISTS wishlists;
CREATE TABLE wishlists (
  id TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  partId TEXT NOT NULL REFERENCES parts(id) ON DELETE CASCADE,
  note TEXT NOT NULL DEFAULT '',
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(userId, partId)
);

-- Data Awal Tabel: `wishlists` (2 baris)
INSERT INTO wishlists (id, userId, partId, note, createdAt) VALUES ('wl-demo-001', 'user-member', 'mp-001', 'Cadangan servis rutin bulan depan', '2026-12-08 13:50:57');
INSERT INTO wishlists (id, userId, partId, note, createdAt) VALUES ('wl-demo-002', 'user-member', 'mp-002', 'Untuk ganti kampas rem depan Vario 125', '2026-12-08 13:50:57');

-- Struktur Tabel: `member_orders`
DROP TABLE IF EXISTS member_orders;
CREATE TABLE member_orders (
  id TEXT PRIMARY KEY NOT NULL,
  orderCode TEXT NOT NULL COLLATE NOCASE UNIQUE,
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  customerName TEXT NOT NULL,
  motorInfo TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','completed','cancelled')),
  reviewedBy TEXT NOT NULL DEFAULT '',
  reviewNote TEXT NOT NULL DEFAULT '',
  total INTEGER NOT NULL DEFAULT 0 CHECK(total >= 0),
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
, deliveryMethod TEXT NOT NULL DEFAULT 'pickup', shippingAddress TEXT NOT NULL DEFAULT '', shippingFee INTEGER NOT NULL DEFAULT 0, paymentMethod TEXT NOT NULL DEFAULT 'transfer_bca', paymentStatus TEXT NOT NULL DEFAULT 'unpaid', paymentProof TEXT NOT NULL DEFAULT '', paymentAmount INTEGER NOT NULL DEFAULT 0, paidAt TEXT NOT NULL DEFAULT '');

-- Data Awal Tabel: `member_orders` (2 baris)
INSERT INTO member_orders (id, orderCode, userId, customerName, motorInfo, notes, status, reviewedBy, reviewNote, total, createdAt, updatedAt, deliveryMethod, shippingAddress, shippingFee, paymentMethod, paymentStatus, paymentProof, paymentAmount, paidAt) VALUES ('ord-demo-001', 'ORD-2026-001', 'user-member', 'Budi Santoso (Member)', 'Honda Vario 125 eSP 2022', 'Mohon disiapkan untuk pengambilan Sabtu pagi di bengkel.', 'pending', '', '', 130000, '2026-12-08 13:50:57', '2026-12-08 13:50:57', 'pickup', '', 0, 'transfer_bca', 'unpaid', '', 0, '');
INSERT INTO member_orders (id, orderCode, userId, customerName, motorInfo, notes, status, reviewedBy, reviewNote, total, createdAt, updatedAt, deliveryMethod, shippingAddress, shippingFee, paymentMethod, paymentStatus, paymentProof, paymentAmount, paidAt) VALUES ('ord-demo-002', 'ORD-2026-002', 'user-member', 'Budi Santoso (Member)', 'Honda Beat FI 110 2021', 'Paket servis ringan busi iridium.', 'approved', 'Reffanza Ramadhani (Owner)', 'Disetujui, stok sudah disisihkan di rak A2.', 85000, '2026-12-08 13:50:57', '2026-12-08 13:50:57', 'pickup', '', 0, 'transfer_bca', 'paid', '', 85000, '');

-- Struktur Tabel: `member_order_items`
DROP TABLE IF EXISTS member_order_items;
CREATE TABLE member_order_items (
  id TEXT PRIMARY KEY NOT NULL,
  orderId TEXT NOT NULL REFERENCES member_orders(id) ON DELETE CASCADE,
  partId TEXT NOT NULL REFERENCES parts(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unitPrice INTEGER NOT NULL CHECK(unitPrice >= 0)
);

-- Data Awal Tabel: `member_order_items` (2 baris)
INSERT INTO member_order_items (id, orderId, partId, code, name, quantity, unitPrice) VALUES ('ori-demo-001', 'ord-demo-001', 'mp-002', 'MP-002', 'Kampas Rem Cakram Depan', 2, 65000);
INSERT INTO member_order_items (id, orderId, partId, code, name, quantity, unitPrice) VALUES ('ori-demo-002', 'ord-demo-002', 'mp-001', 'MP-001', 'Busi Iridium CPR9EA-9', 1, 85000);

-- Struktur Tabel: `sessions`
DROP TABLE IF EXISTS sessions;
CREATE TABLE sessions (
  tokenHash TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expiresAt TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indeks Tambahan
CREATE INDEX transactions_by_date ON transactions(date DESC);
CREATE INDEX product_images_by_part ON product_images(partId, sortOrder);
CREATE INDEX transactions_by_created ON transactions(createdAt);
CREATE INDEX sessions_by_user ON sessions(userId);
CREATE INDEX wishlists_by_user ON wishlists(userId, createdAt DESC);
CREATE INDEX member_orders_by_user ON member_orders(userId, createdAt DESC);
CREATE INDEX member_order_items_by_order ON member_order_items(orderId);

COMMIT;
PRAGMA foreign_keys = ON;
