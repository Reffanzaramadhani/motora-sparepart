-- Migration 0003: Pembayaran Pelanggan & Opsi Pengiriman pada Pesanan Member

ALTER TABLE member_orders ADD COLUMN deliveryMethod TEXT NOT NULL DEFAULT 'pickup';
--> statement-breakpoint
ALTER TABLE member_orders ADD COLUMN shippingAddress TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE member_orders ADD COLUMN shippingFee INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE member_orders ADD COLUMN paymentMethod TEXT NOT NULL DEFAULT 'transfer_bca';
--> statement-breakpoint
ALTER TABLE member_orders ADD COLUMN paymentStatus TEXT NOT NULL DEFAULT 'unpaid';
--> statement-breakpoint
ALTER TABLE member_orders ADD COLUMN paymentProof TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE member_orders ADD COLUMN paymentAmount INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE member_orders ADD COLUMN paidAt TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
UPDATE member_orders SET paymentStatus = 'paid', paymentMethod = 'transfer_bca', paymentAmount = total WHERE status IN ('approved', 'completed') AND paymentStatus = 'unpaid';
