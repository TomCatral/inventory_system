-- Add a permanent, searchable QR identifier and an optional catalog photo.
ALTER TABLE `InventoryItem`
  ADD COLUMN `qrCode` VARCHAR(64) NULL,
  ADD COLUMN `photoData` LONGTEXT NULL;

-- Existing items receive deterministic QR values. New items are assigned by the API.
UPDATE `InventoryItem`
SET `qrCode` = CONCAT('PGC-INV-', LPAD(`id`, 8, '0'))
WHERE `qrCode` IS NULL;

ALTER TABLE `InventoryItem`
  MODIFY `qrCode` VARCHAR(64) NOT NULL,
  ADD UNIQUE INDEX `InventoryItem_qrCode_key` (`qrCode`);
