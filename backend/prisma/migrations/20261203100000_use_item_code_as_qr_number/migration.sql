-- Use one identifier for labels, searches, and QR scans.
-- Every catalog row already has a unique item code after the catalog backfill.
UPDATE `InventoryItem`
SET `qrCode` = COALESCE(NULLIF(TRIM(`itemCode`), ''), CONCAT('ITM-', LPAD(`id`, 6, '0')));
